import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinkUpEvent } from '../types/EventTypes';
import { logger } from '../../utils/logger';

const EVENT_QUEUE_STORAGE_KEY = '@linkup_event_queue';
const PROCESSED_IDS_STORAGE_KEY = '@linkup_processed_event_ids';
const MAX_PROCESSED_IDS = 500;

class PersistentEventQueue {
  private queue: LinkUpEvent[] = [];
  private processedIds: Set<string> = new Set();

  async initialize(): Promise<void> {
    try {
      const qData = await AsyncStorage.getItem(EVENT_QUEUE_STORAGE_KEY);
      this.queue = qData ? JSON.parse(qData) : [];

      const pData = await AsyncStorage.getItem(PROCESSED_IDS_STORAGE_KEY);
      const pArr: string[] = pData ? JSON.parse(pData) : [];
      this.processedIds = new Set(pArr);

      logger.info('EventQueue', `Initialized event queue (${this.queue.length} pending, ${this.processedIds.size} deduplicated)`);
    } catch (err) {
      logger.error('EventQueue', 'Failed to initialize persistent event queue:', err);
    }
  }

  isDuplicate(eventId: string): boolean {
    return this.processedIds.has(eventId);
  }

  async enqueue(event: LinkUpEvent): Promise<boolean> {
    if (this.isDuplicate(event.eventId)) {
      logger.info('EventQueue', `Suppressed duplicate event: ${event.eventId}`);
      return false;
    }

    this.queue.push(event);
    this.processedIds.add(event.eventId);

    // Limit processed IDs cache size
    if (this.processedIds.size > MAX_PROCESSED_IDS) {
      const oldestId = Array.from(this.processedIds)[0];
      this.processedIds.delete(oldestId);
    }

    await this.persist();
    logger.info('EventQueue', `Enqueued event ${event.eventId} (${event.type})`);
    return true;
  }

  async markProcessed(eventId: string): Promise<void> {
    this.queue = this.queue.filter((e) => e.eventId !== eventId);
    await this.persist();
  }

  getPendingEvents(): LinkUpEvent[] {
    return this.queue;
  }

  private async persist(): Promise<void> {
    try {
      await AsyncStorage.setItem(EVENT_QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
      await AsyncStorage.setItem(PROCESSED_IDS_STORAGE_KEY, JSON.stringify(Array.from(this.processedIds)));
    } catch (err) {
      logger.error('EventQueue', 'Failed to persist event queue:', err);
    }
  }
}

export const persistentEventQueue = new PersistentEventQueue();
export default persistentEventQueue;
