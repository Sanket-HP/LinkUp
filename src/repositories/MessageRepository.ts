import { Platform } from 'react-native';
import localDatabaseService from '../services/LocalDatabaseService';
import { Message } from '../models/types';
import { logger } from '../utils/logger';

export class MessageRepository {
  async saveMessage(msg: Message): Promise<void> {
    const sql = `INSERT OR REPLACE INTO messages (id, conversation_id, sender_id, receiver_id, group_id, type, text, status, reply_to_message_id, timestamp, sent_at, received_at, opened_at, failed_at, delivery_error, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      msg.id,
      msg.conversationId,
      msg.senderId,
      msg.receiverId || msg.recipientId || '',
      '',
      msg.type || 'text',
      msg.text || msg.content || '',
      msg.status || 'queued',
      '',
      msg.timestamp || Date.now(),
      msg.sentAt || null,
      msg.receivedAt || msg.deliveredAt || null,
      msg.openedAt || msg.readAt || null,
      msg.failedAt || null,
      msg.deliveryError || null,
      Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);

    // Track in processed_messages table for deduplication
    await localDatabaseService.execute('INSERT OR REPLACE INTO processed_messages (message_id, processed_at) VALUES (?, ?)', [
      msg.id,
      Date.now(),
    ]);

    if (msg.attachment) {
      const attSql = `INSERT OR REPLACE INTO message_attachments (id, message_id, file_name, mime_type, file_size, local_path, content_uri, sha256, transfer_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      const attParams = [
        msg.attachment.id,
        msg.id,
        msg.attachment.fileName,
        msg.attachment.mimeType,
        msg.attachment.sizeBytes,
        msg.attachment.localUri || '',
        '',
        msg.attachment.checksum || '',
        '',
        'completed',
        Date.now(),
        Date.now(),
      ];
      await localDatabaseService.execute(attSql, attParams);
    }

    logger.info('MessageRepository', `Persisted message ${msg.id} in thread ${msg.conversationId}`);
  }

  async getMessagesMap(): Promise<Record<string, Message[]>> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM messages ORDER BY timestamp ASC');
    const map: Record<string, Message[]> = {};

    rows.forEach((row) => {
      const isArr = Array.isArray(row);
      const msgId = isArr ? row[0] : row.id || row[0];
      const convId = isArr ? row[1] : row.conversation_id || row.conversationId || row[1];
      const senderId = isArr ? row[2] : row.sender_id || row.senderId || row[2];
      const receiverId = isArr ? row[3] : row.receiver_id || row.receiverId || row[3];
      const type = isArr ? row[5] : row.type || 'text';
      const text = isArr ? row[6] : row.text || row.content || '';
      let rawStatus = isArr ? row[7] : row.status || 'sent';
      if (rawStatus === 'delivered') rawStatus = 'received';
      if (rawStatus === 'read') rawStatus = 'opened';

      const timestamp = isArr ? row[9] : row.timestamp || Date.now();
      const sentAt = isArr ? row[10] : row.sent_at;
      const receivedAt = isArr ? row[11] : row.received_at;
      const openedAt = isArr ? row[12] : row.opened_at;
      const failedAt = isArr ? row[13] : row.failed_at;
      const deliveryError = isArr ? row[14] : row.delivery_error;

      const msg: Message = {
        id: msgId,
        conversationId: convId,
        senderId,
        receiverId,
        recipientId: receiverId,
        type,
        text,
        content: text,
        status: rawStatus,
        timestamp: Number(timestamp),
        sentAt: sentAt ? Number(sentAt) : undefined,
        receivedAt: receivedAt ? Number(receivedAt) : undefined,
        openedAt: openedAt ? Number(openedAt) : undefined,
        failedAt: failedAt ? Number(failedAt) : undefined,
        deliveryError,
        isOutgoing: Boolean(senderId === 'user_current' || senderId === 'usr_current' || senderId === 'usr_persist_99'),
      };

      if (!map[msg.conversationId]) {
        map[msg.conversationId] = [];
      }
      map[msg.conversationId].push(msg);
    });

    return map;
  }

  async isMessageProcessed(messageId: string): Promise<boolean> {
    const rows = await localDatabaseService.query<any>('SELECT message_id FROM processed_messages WHERE message_id = ? LIMIT 1', [messageId]);
    return rows && rows.length > 0;
  }

  async deleteMessage(msgId: string, convId: string): Promise<void> {
    await localDatabaseService.execute('DELETE FROM messages WHERE id = ?', [msgId]);
    await localDatabaseService.execute('DELETE FROM message_attachments WHERE message_id = ?', [msgId]);
    logger.info('MessageRepository', `Deleted message ${msgId} from database`);
  }

  async deleteConversationMessages(convId: string): Promise<void> {
    await localDatabaseService.execute('DELETE FROM messages WHERE conversation_id = ?', [convId]);
    logger.info('MessageRepository', `Deleted all messages in thread ${convId} from SQLite database`);
  }

  async getMediaCount(convId: string): Promise<number> {
    if (Platform.OS === 'android' && localDatabaseService.getIsInitialized()) {
      try {
        const rows = await localDatabaseService.query<any>(
          `SELECT COUNT(*) as cnt FROM messages WHERE conversation_id = ? AND (type = 'image' OR text LIKE '%.jpg%' OR text LIKE '%.png%' OR text LIKE '%.mp4%')`,
          [convId]
        );
        if (rows && rows.length > 0) {
          const row = rows[0];
          const val = Array.isArray(row) ? row[0] : row.cnt !== undefined ? row.cnt : row['COUNT(*)'] || row[0];
          return parseInt(String(val || 0), 10) || 0;
        }
      } catch (err) {
        // Fallback
      }
    }
    const map = await this.getMessagesMap();
    const list = map[convId] || [];
    return list.filter((m) => m.type === 'image' || (m.text || '').match(/\.(jpg|jpeg|png|mp4)/i)).length;
  }

  async getLinksCount(convId: string): Promise<number> {
    if (Platform.OS === 'android' && localDatabaseService.getIsInitialized()) {
      try {
        const rows = await localDatabaseService.query<any>(
          `SELECT COUNT(*) as cnt FROM messages WHERE conversation_id = ? AND (text LIKE '%http://%' OR text LIKE '%https://%')`,
          [convId]
        );
        if (rows && rows.length > 0) {
          const row = rows[0];
          const val = Array.isArray(row) ? row[0] : row.cnt !== undefined ? row.cnt : row['COUNT(*)'] || row[0];
          return parseInt(String(val || 0), 10) || 0;
        }
      } catch (err) {
        // Fallback
      }
    }
    const map = await this.getMessagesMap();
    const list = map[convId] || [];
    return list.filter((m) => (m.text || m.content || '').match(/https?:\/\/[^\s]+/)).length;
  }

  async getDocsCount(convId: string): Promise<number> {
    if (Platform.OS === 'android' && localDatabaseService.getIsInitialized()) {
      try {
        const rows = await localDatabaseService.query<any>(
          `SELECT COUNT(*) as cnt FROM messages WHERE conversation_id = ? AND (type = 'file' OR text LIKE '%.pdf%' OR text LIKE '%.doc%' OR text LIKE '%.zip%')`,
          [convId]
        );
        if (rows && rows.length > 0) {
          const row = rows[0];
          const val = Array.isArray(row) ? row[0] : row.cnt !== undefined ? row.cnt : row['COUNT(*)'] || row[0];
          return parseInt(String(val || 0), 10) || 0;
        }
      } catch (err) {
        // Fallback
      }
    }
    const map = await this.getMessagesMap();
    const list = map[convId] || [];
    return list.filter((m) => m.type === 'file' || (m.text || '').match(/\.(pdf|doc|docx|zip)/i)).length;
  }

  async clearAllMessages(): Promise<void> {
    await localDatabaseService.execute('DELETE FROM messages');
    await localDatabaseService.execute('DELETE FROM message_attachments');
    await localDatabaseService.execute('DELETE FROM conversations');
    logger.info('MessageRepository', `Cleared all messages & conversations from SQLite database`);
  }
}

export const messageRepository = new MessageRepository();
export default messageRepository;
