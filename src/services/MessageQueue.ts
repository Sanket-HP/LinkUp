import { Message, DeliveryStatus } from '../models/types';
import queueRepository from '../repositories/QueueRepository';
import trustService from './TrustService';
import { logger } from '../utils/logger';

export const MAX_AUTO_RETRIES = 5;
export const QUEUE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

class MessageQueue {
  private queue: Message[] = [];
  private processedMessageIds: Set<string> = new Set();

  async loadPersistedQueue(): Promise<Message[]> {
    try {
      const stored = await queueRepository.getQueue();
      this.queue = stored || [];
      logger.info('Queue', `Loaded ${this.queue.length} pending queued messages from SQLite database`);
      return this.queue;
    } catch (err) {
      logger.error('Queue', 'Failed to load delivery queue from SQLite:', err);
      this.queue = [];
      return [];
    }
  }

  isDuplicate(messageId: string): boolean {
    if (this.processedMessageIds.has(messageId)) {
      logger.info('Queue', `Suppressed duplicate message ID ${messageId}`);
      return true;
    }
    this.processedMessageIds.add(messageId);
    if (this.processedMessageIds.size > 2000) {
      const first = this.processedMessageIds.values().next().value;
      if (first) this.processedMessageIds.delete(first);
    }
    return false;
  }

  async enqueue(message: Message): Promise<Message> {
    const recipientId = message.receiverId || message.recipientId;
    if (recipientId && trustService.getTrustLevel(recipientId) === 'BLOCKED') {
      logger.warn('Queue', `Cannot enqueue message for blocked user ${recipientId}`);
      return { ...message, status: 'failed' };
    }

    const queuedMsg: Message = {
      ...message,
      status: 'queued',
      retryCount: message.retryCount || 0,
      lastAttemptAt: Date.now(),
      timestamp: message.timestamp || Date.now(),
    };

    this.queue = [queuedMsg, ...this.queue.filter((m) => m.id !== message.id)];
    await queueRepository.enqueue(queuedMsg);

    logger.info('Queue', `Enqueued message ${message.id} for peer ${recipientId} in SQLite`);
    return queuedMsg;
  }

  async dequeue(messageId: string): Promise<void> {
    this.queue = this.queue.filter((m) => m.id !== messageId);
    await queueRepository.dequeue(messageId);
    logger.info('Queue', `Dequeued message ${messageId} from SQLite`);
  }

  async cancelQueuedMessage(messageId: string): Promise<void> {
    this.queue = this.queue.map((m) => {
      if (m.id === messageId) {
        return { ...m, status: 'failed' as DeliveryStatus };
      }
      return m;
    });
    await this.dequeue(messageId);
    logger.info('Queue', `Cancelled send for queued message ${messageId}`);
  }

  async updateMessageStatus(messageId: string, status: DeliveryStatus): Promise<void> {
    const isTerminal = status === 'delivered' || status === 'read' || status === 'failed';
    this.queue = this.queue.map((m) => {
      if (m.id === messageId) {
        return {
          ...m,
          status,
          updatedAt: Date.now(),
          deliveredAt: status === 'delivered' ? Date.now() : m.deliveredAt,
          readAt: status === 'read' ? Date.now() : m.readAt,
        };
      }
      return m;
    });

    if (isTerminal) {
      await this.dequeue(messageId);
    } else {
      await queueRepository.updateStatus(messageId, status);
    }
  }

  async incrementRetryCount(messageId: string): Promise<void> {
    let targetMsg: Message | undefined;
    this.queue = this.queue.map((m) => {
      if (m.id === messageId) {
        const count = (m.retryCount || 0) + 1;
        const isExpired = Date.now() - (m.timestamp || Date.now()) > QUEUE_EXPIRY_MS;
        const failed = count >= MAX_AUTO_RETRIES || isExpired;
        const newStatus: DeliveryStatus = failed ? 'failed' : 'queued';
        targetMsg = {
          ...m,
          retryCount: count,
          lastAttemptAt: Date.now(),
          status: newStatus,
        };
        return targetMsg;
      }
      return m;
    });

    if (targetMsg) {
      await queueRepository.updateAttempts(messageId, targetMsg.retryCount || 0, targetMsg.status);
    }
  }

  getPendingMessages(): Message[] {
    return this.queue.filter((m) => m.status === 'queued' || m.status === 'sending');
  }

  getPendingMessagesForPeer(peerId: string): Message[] {
    return this.queue
      .filter((m) => (m.receiverId === peerId || m.recipientId === peerId) && m.status !== 'delivered' && m.status !== 'read')
      .sort((a, b) => (a.sequenceNumber || a.timestamp) - (b.sequenceNumber || b.timestamp));
  }

  getQueuedCount(): number {
    return this.queue.length;
  }

  calculateBackoff(retryCount: number): number {
    const baseDelay = 1000;
    const maxDelay = 30000;
    return Math.min(maxDelay, baseDelay * Math.pow(2, retryCount));
  }
}

export const messageQueue = new MessageQueue();
export default messageQueue;
