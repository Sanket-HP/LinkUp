import { Message, DeliveryStatus } from '../models/types';
import localDatabaseService from './LocalDatabaseService';
import secureMessagingService from './SecureMessagingService';
import transportManager from '../transports/TransportManager';
import storageService from './StorageService';
import { logger } from '../utils/logger';
import { createPacket } from '../transports/protocol';

export interface QueuedMessageItem {
  id: string;
  messageId: string;
  conversationId: string;
  peerId: string;
  payload: string; // JSON stringified Message
  attempts: number;
  status: DeliveryStatus;
  createdAt: number;
  updatedAt: number;
}

class P2PMessageQueue {
  private queue: Map<string, QueuedMessageItem> = new Map();
  private isProcessing: boolean = false;

  async initialize(): Promise<void> {
    await this.loadPersistedQueue();
  }

  async loadPersistedQueue(): Promise<void> {
    try {
      const result = await localDatabaseService.execute(
        'SELECT id, message_id, conversation_id, payload, attempts, status, created_at, updated_at FROM offline_queue WHERE status = ? OR status = ?',
        ['queued', 'sending']
      );

      this.queue.clear();
      for (const row of result.rows) {
        const item: QueuedMessageItem = {
          id: row.id,
          messageId: row.message_id,
          conversationId: row.conversation_id,
          peerId: '',
          payload: row.payload,
          attempts: row.attempts || 0,
          status: row.status as DeliveryStatus,
          createdAt: row.created_at || Date.now(),
          updatedAt: row.updated_at || Date.now(),
        };

        try {
          const parsedMsg: Message = JSON.parse(row.payload);
          item.peerId = parsedMsg.receiverId || parsedMsg.recipientId || '';
        } catch (e) {
          // ignore parsing error
        }

        this.queue.set(item.messageId, item);
      }

      logger.info('P2PMessageQueue', `[OFFLINE QUEUE] Loaded ${this.queue.size} pending queued messages from SQLite`);
      transportManager.setConnectionState(transportManager.getConnectionState());
    } catch (err) {
      logger.error('P2PMessageQueue', 'Failed to load offline message queue from database:', err);
    }
  }

  async enqueue(message: Message): Promise<void> {
    const peerId = message.receiverId || message.recipientId || '';
    const now = Date.now();
    const payloadStr = JSON.stringify(message);

    const item: QueuedMessageItem = {
      id: `q_${message.id}`,
      messageId: message.id,
      conversationId: message.conversationId,
      peerId,
      payload: payloadStr,
      attempts: 0,
      status: 'queued',
      createdAt: now,
      updatedAt: now,
    };

    this.queue.set(message.id, item);
    transportManager.incrementMessagesQueued();

    try {
      await localDatabaseService.execute(
        'INSERT OR REPLACE INTO offline_queue (id, message_id, conversation_id, payload, attempts, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [item.id, item.messageId, item.conversationId, item.payload, item.attempts, item.status, item.createdAt, item.updatedAt]
      );
      logger.info('P2PMessageQueue', `[OFFLINE QUEUE] Enqueued message ${message.id} for peer ${peerId}`);
    } catch (err) {
      logger.error('P2PMessageQueue', `Failed to persist queued message ${message.id}:`, err);
    }
  }

  async dequeue(messageId: string): Promise<void> {
    this.queue.delete(messageId);
    transportManager.decrementMessagesQueued();

    try {
      await localDatabaseService.execute('DELETE FROM offline_queue WHERE message_id = ?', [messageId]);
      logger.info('P2PMessageQueue', `[OFFLINE QUEUE] Dequeued message ${messageId}`);
    } catch (err) {
      logger.error('P2PMessageQueue', `Failed to delete queued message ${messageId}:`, err);
    }
  }

  async updateStatus(messageId: string, status: DeliveryStatus): Promise<void> {
    const item = this.queue.get(messageId);
    if (item) {
      item.status = status;
      item.updatedAt = Date.now();
      try {
        await localDatabaseService.execute(
          'UPDATE offline_queue SET status = ?, updated_at = ? WHERE message_id = ?',
          [status, item.updatedAt, messageId]
        );
      } catch (err) {
        logger.error('P2PMessageQueue', `Failed to update status for queued message ${messageId}:`, err);
      }
    }
  }

  async drainQueueForPeer(peerId: string): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    logger.info('P2PMessageQueue', `[OFFLINE QUEUE] Starting automatic queue drain for peer ${peerId}`);

    try {
      const endpointId = transportManager.getEndpointIdForUser(peerId);
      if (!endpointId) {
        logger.warn('P2PMessageQueue', `[OFFLINE QUEUE] Cannot drain queue: no endpoint ID bound for peer ${peerId}`);
        this.isProcessing = false;
        return;
      }

      const isSecured = secureMessagingService.isSessionSecured(peerId);
      if (!isSecured) {
        logger.warn('P2PMessageQueue', `[OFFLINE QUEUE] Cannot drain queue: secure session not SECURED for peer ${peerId}`);
        this.isProcessing = false;
        return;
      }

      const peerItems = Array.from(this.queue.values()).filter(
        (item) => item.peerId === peerId && (item.status === 'queued' || item.status === 'sending')
      );

      for (const item of peerItems) {
        if (item.attempts >= 5) {
          logger.warn('P2PMessageQueue', `[OFFLINE QUEUE] Dropping message ${item.messageId}: max retries exceeded (5/5)`);
          await this.updateStatus(item.messageId, 'failed');
          continue;
        }

        item.attempts += 1;
        item.status = 'sending';
        await this.updateStatus(item.messageId, 'sending');

        try {
          const rawMessage: Message = JSON.parse(item.payload);
          const encryptedPayload = secureMessagingService.encryptOutgoingMessage(peerId, rawMessage);

          if (!encryptedPayload) {
            logger.error('P2PMessageQueue', `[OFFLINE QUEUE] Encryption failed for queued message ${item.messageId}`);
            continue;
          }

          const packet = createPacket(
            'ENCRYPTED_MESSAGE',
            `pkt_${item.messageId}`,
            rawMessage.senderId,
            peerId,
            encryptedPayload
          );

          await transportManager.sendBytes(endpointId, JSON.stringify(packet));
          logger.info('P2PMessageQueue', `[OFFLINE QUEUE] Transmitted queued message ${item.messageId} (attempt ${item.attempts})`);
        } catch (sendErr) {
          logger.error('P2PMessageQueue', `[OFFLINE QUEUE] Failed to transmit message ${item.messageId}:`, sendErr);
          await this.updateStatus(item.messageId, 'queued');
          // Exponential backoff pause between retries
          await new Promise((res) => setTimeout(() => res(undefined), Math.min(1000 * Math.pow(2, item.attempts), 10000)));
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  getQueuedCount(): number {
    return this.queue.size;
  }
}

export const p2pMessageQueue = new P2PMessageQueue();
export default p2pMessageQueue;
