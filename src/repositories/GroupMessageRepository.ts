import localDatabaseService from '../services/LocalDatabaseService';
import { GroupMessage } from '../models/groupTypes';
import { logger } from '../utils/logger';

export class GroupMessageRepository {
  async saveGroupMessage(message: GroupMessage): Promise<void> {
    const sql = `INSERT OR REPLACE INTO group_messages (id, group_id, sender_id, receiver_id, type, text, content, status, reply_to_message_id, timestamp, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      message.id,
      message.groupId,
      message.senderId,
      message.isOutgoing ? 'group' : 'me',
      message.type || 'text',
      message.text || message.content || '',
      message.content || message.text || '',
      message.status || 'sent',
      message.replyToMessageId || '',
      message.timestamp || Date.now(),
      Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('GroupMessageRepository', `Persisted group message: ${message.id} for group ${message.groupId}`);
  }

  async getGroupMessages(groupId: string): Promise<GroupMessage[]> {
    const sql = `SELECT * FROM group_messages WHERE group_id = ? ORDER BY timestamp ASC`;
    const rows = await localDatabaseService.query<any>(sql, [groupId]);
    return rows.map((row) => ({
      id: row[0] || row.id,
      groupId: row[1] || row.group_id,
      senderId: row[2] || row.sender_id,
      senderName: `User ${String(row[2] || row.sender_id).slice(-4)}`,
      type: (row[4] || row.type || 'text') as any,
      text: row[5] || row.text || '',
      content: row[6] || row.content || '',
      status: (row[7] || row.status || 'delivered') as any,
      replyToMessageId: row[8] || row.reply_to_message_id || undefined,
      timestamp: row[9] || row.timestamp || Date.now(),
      isOutgoing: row[2] === 'usr_me' || row.sender_id === 'usr_me',
    }));
  }

  async updateDeliveryStatus(messageId: string, status: string): Promise<void> {
    const sql = `UPDATE group_messages SET status = ?, updated_at = ? WHERE id = ?`;
    await localDatabaseService.execute(sql, [status, Date.now(), messageId]);
  }

  async deleteGroupMessage(messageId: string): Promise<void> {
    await localDatabaseService.execute(`DELETE FROM group_messages WHERE id = ?`, [messageId]);
  }

  async clearGroupMessages(groupId: string): Promise<void> {
    await localDatabaseService.execute(`DELETE FROM group_messages WHERE group_id = ?`, [groupId]);
    logger.info('GroupMessageRepository', `Cleared all group messages for group ${groupId}`);
  }
}

export const groupMessageRepository = new GroupMessageRepository();
export default groupMessageRepository;
