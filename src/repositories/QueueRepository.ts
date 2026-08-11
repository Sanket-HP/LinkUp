import localDatabaseService from '../services/LocalDatabaseService';
import { Message, DeliveryStatus } from '../models/types';
import { logger } from '../utils/logger';

export class QueueRepository {
  async enqueue(msg: Message): Promise<void> {
    const sql = `INSERT OR REPLACE INTO offline_queue (id, message_id, conversation_id, payload, attempts, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    const queueId = `q_${msg.id}`;
    const params = [
      queueId,
      msg.id,
      msg.conversationId,
      JSON.stringify(msg),
      msg.retryCount || 0,
      msg.status || 'queued',
      msg.timestamp || Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('QueueRepository', `Enqueued message ${msg.id} in SQLite offline_queue`);
  }

  async getQueue(): Promise<Message[]> {
    const rows = await localDatabaseService.query<any>('SELECT payload FROM offline_queue WHERE status IN (?, ?) ORDER BY created_at ASC', ['queued', 'sending']);
    const list: Message[] = [];
    rows.forEach((row) => {
      try {
        const rawPayload = Array.isArray(row) ? row[3] || row[0] : row.payload || row[3] || row[0];
        if (rawPayload && typeof rawPayload === 'string') {
          list.push(JSON.parse(rawPayload));
        }
      } catch (err) {
        // Ignore malformed item
      }
    });
    return list;
  }

  async dequeue(messageId: string): Promise<void> {
    await localDatabaseService.execute('DELETE FROM offline_queue WHERE message_id = ? OR id = ?', [messageId, messageId]);
    logger.info('QueueRepository', `Dequeued message ${messageId} from offline_queue`);
  }

  async updateStatus(messageId: string, status: DeliveryStatus): Promise<void> {
    await localDatabaseService.execute('UPDATE offline_queue SET status = ?, updated_at = ? WHERE message_id = ? OR id = ?', [
      status,
      Date.now(),
      messageId,
      messageId,
    ]);
  }

  async updateAttempts(messageId: string, attempts: number, status: DeliveryStatus): Promise<void> {
    await localDatabaseService.execute('UPDATE offline_queue SET attempts = ?, status = ?, updated_at = ? WHERE message_id = ? OR id = ?', [
      attempts,
      status,
      Date.now(),
      messageId,
      messageId,
    ]);
  }

  async clearQueue(): Promise<void> {
    await localDatabaseService.execute('DELETE FROM offline_queue');
    logger.info('QueueRepository', 'Cleared SQLite offline_queue');
  }
}

export const queueRepository = new QueueRepository();
export default queueRepository;
