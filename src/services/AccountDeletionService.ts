import { useUserStore } from '../store/userStore';
import { useConversationStore } from '../store/conversationStore';
import { useMessageStore } from '../store/messageStore';
import { usePeerStore } from '../store/peerStore';
import { useAppStore } from '../store/appStore';
import storageService from './StorageService';
import { logger } from '../utils/logger';

class AccountDeletionService {
  async deleteAccount(): Promise<boolean> {
    logger.warn('AccountDeletionService', 'PERMANENT ACCOUNT DELETION INITIATED');

    try {
      // 1. Wipe SQLite database tables, files, and preferences
      await storageService.clearAllData();

      // 2. Reset Zustand state stores
      await useUserStore.getState().resetProfile();
      useConversationStore.getState().clearAllConversations();
      useMessageStore.getState().clearMessages();
      usePeerStore.getState().clearPeers();

      // 3. Reset App stores to return user to fresh onboarding state
      useAppStore.getState().setOnboardingCompleted(false);
      useAppStore.getState().setSetupCompleted(false);

      logger.info('AccountDeletionService', 'LinkUp account and local data permanently erased');
      return true;
    } catch (err) {
      logger.error('AccountDeletionService', 'Failed to complete account deletion:', err);
      throw err;
    }
  }
}

export const accountDeletionService = new AccountDeletionService();
export default accountDeletionService;
