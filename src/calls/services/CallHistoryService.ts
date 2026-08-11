import AsyncStorage from '@react-native-async-storage/async-storage';
import { CallHistoryItem } from '../models/CallSession';
import { useCallStore } from '../store/callStore';
import { logger } from '../../utils/logger';

const CALL_HISTORY_STORAGE_KEY = '@linkup_call_history';

class CallHistoryService {
  async loadHistory(): Promise<CallHistoryItem[]> {
    try {
      const data = await AsyncStorage.getItem(CALL_HISTORY_STORAGE_KEY);
      const history: CallHistoryItem[] = data ? JSON.parse(data) : [];
      useCallStore.getState().setCallHistory(history);
      logger.info('CallHistory', `Loaded ${history.length} call history entries`);
      return history;
    } catch (err) {
      logger.error('CallHistory', 'Failed to load call history:', err);
      return [];
    }
  }

  async addHistoryItem(item: CallHistoryItem): Promise<void> {
    try {
      const current = useCallStore.getState().callHistory;
      const updated = [item, ...current.filter((h) => h.id !== item.id)];
      useCallStore.getState().setCallHistory(updated);
      await AsyncStorage.setItem(CALL_HISTORY_STORAGE_KEY, JSON.stringify(updated));
      logger.info('CallHistory', `Saved call history item: ${item.type} call with ${item.peerId} (${item.result})`);
    } catch (err) {
      logger.error('CallHistory', 'Failed to save call history item:', err);
    }
  }

  async clearHistory(): Promise<void> {
    try {
      await AsyncStorage.removeItem(CALL_HISTORY_STORAGE_KEY);
      useCallStore.getState().setCallHistory([]);
      logger.info('CallHistory', 'Cleared call history');
    } catch (err) {
      logger.error('CallHistory', 'Failed to clear call history:', err);
    }
  }
}

export const callHistoryService = new CallHistoryService();
export default callHistoryService;
