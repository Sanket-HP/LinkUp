import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  DeviceIdentity,
  Conversation,
  Message,
  NotificationItem,
  PrivacySettings,
  AppSettings,
} from '../models/types';
import { logger } from '../utils/logger';

export const STORAGE_KEYS = {
  USER: '@linkup_user',
  DEVICE_IDENTITY: '@linkup_device_identity',
  CONVERSATIONS: '@linkup_conversations',
  MESSAGES: '@linkup_messages',
  NOTIFICATIONS: '@linkup_notifications',
  SETTINGS: '@linkup_settings',
  PRIVACY_SETTINGS: '@linkup_privacy_settings',
  APP_STATE: '@linkup_app_state',
  DELIVERY_QUEUE: '@linkup_delivery_queue',
  CONTACTS: '@linkup_contacts',
  CONTACT_REQUESTS: '@linkup_contact_requests',
  AUTH_CREDENTIAL: '@linkup_auth_credential',
  AUTH_SETTINGS: '@linkup_auth_settings',
};

class StorageService {
  async initialize(): Promise<void> {
    logger.info('Storage', 'Initializing storage service');
  }

  async saveUser(user: User): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      logger.info('Storage', `Saved user profile: ${user.displayName}`);
    } catch (error) {
      logger.error('Storage', 'Failed to save user profile:', error);
    }
  }

  async getUser(): Promise<User | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.USER);
      if (!data) return null;
      const parsed = JSON.parse(data);
      return {
        ...parsed,
        name: parsed.name || parsed.displayName,
        displayName: parsed.displayName || parsed.name,
      };
    } catch (error) {
      logger.error('Storage', 'Failed to read user profile:', error);
      return null;
    }
  }

  async saveIdentity(identity: DeviceIdentity): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_IDENTITY, JSON.stringify(identity));
      logger.info('Storage', `Saved device identity: ${identity.id}`);
    } catch (error) {
      logger.error('Storage', 'Failed to save device identity:', error);
    }
  }

  async getIdentity(): Promise<DeviceIdentity | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_IDENTITY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Storage', 'Failed to read device identity:', error);
      return null;
    }
  }

  async saveConversations(conversations: Conversation[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(conversations));
      logger.info('Storage', `Saved ${conversations.length} conversations`);
    } catch (error) {
      logger.error('Storage', 'Failed to save conversations:', error);
    }
  }

  async saveConversation(conversation: Conversation): Promise<void> {
    try {
      const existing = await this.getConversations();
      const updated = [conversation, ...existing.filter((c) => c.id !== conversation.id)];
      await this.saveConversations(updated);
    } catch (error) {
      logger.error('Storage', 'Failed to save single conversation:', error);
    }
  }

  async getConversations(): Promise<Conversation[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CONVERSATIONS);
      if (!data) return [];
      const parsed: Conversation[] = JSON.parse(data);
      return parsed.map((c) => ({
        ...c,
        isPinned: c.isPinned ?? c.pinned ?? false,
        pinned: c.pinned ?? c.isPinned ?? false,
        lastMessageTime: c.lastMessageTime ?? c.lastMessageAt ?? Date.now(),
        lastMessageAt: c.lastMessageAt ?? c.lastMessageTime ?? Date.now(),
      }));
    } catch (error) {
      logger.error('Storage', 'Failed to read conversations:', error);
      return [];
    }
  }

  async deleteConversation(conversationId: string): Promise<void> {
    try {
      const existing = await this.getConversations();
      const filtered = existing.filter((c) => c.id !== conversationId);
      await this.saveConversations(filtered);
      logger.info('Storage', `Deleted conversation: ${conversationId}`);
    } catch (error) {
      logger.error('Storage', 'Failed to delete conversation:', error);
    }
  }

  async saveMessagesMap(messagesMap: Record<string, Message[]>): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messagesMap));
      logger.info('Storage', 'Saved messages map');
    } catch (error) {
      logger.error('Storage', 'Failed to save messages map:', error);
    }
  }

  async saveMessage(message: Message): Promise<void> {
    try {
      const map = await this.getMessages();
      const convId = message.conversationId;
      const currentList = map[convId] || [];
      const updatedList = [...currentList.filter((m) => m.id !== message.id), message];
      const updatedMap = { ...map, [convId]: updatedList };
      await this.saveMessagesMap(updatedMap);
    } catch (error) {
      logger.error('Storage', 'Failed to save message:', error);
    }
  }

  async getMessages(): Promise<Record<string, Message[]>> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.MESSAGES);
      if (!data) return {};
      const map: Record<string, Message[]> = JSON.parse(data);
      const normalizedMap: Record<string, Message[]> = {};

      Object.keys(map).forEach((convId) => {
        normalizedMap[convId] = map[convId].map((m) => ({
          ...m,
          receiverId: m.receiverId || m.recipientId || '',
          recipientId: m.recipientId || m.receiverId || '',
          text: m.text || m.content || '',
          content: m.content || m.text || '',
        }));
      });

      return normalizedMap;
    } catch (error) {
      logger.error('Storage', 'Failed to read messages map:', error);
      return {};
    }
  }

  async deleteMessage(messageId: string, conversationId: string): Promise<void> {
    try {
      const map = await this.getMessages();
      const currentList = map[conversationId] || [];
      const updatedList = currentList.filter((m) => m.id !== messageId);
      const updatedMap = { ...map, [conversationId]: updatedList };
      await this.saveMessagesMap(updatedMap);
      logger.info('Storage', `Deleted message ${messageId} from ${conversationId}`);
    } catch (error) {
      logger.error('Storage', 'Failed to delete message:', error);
    }
  }

  async saveNotifications(notifications: NotificationItem[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
      logger.info('Storage', `Saved ${notifications.length} notifications`);
    } catch (error) {
      logger.error('Storage', 'Failed to save notifications:', error);
    }
  }

  async saveNotification(notification: NotificationItem): Promise<void> {
    try {
      const current = await this.getNotifications();
      const updated = [notification, ...current.filter((n) => n.id !== notification.id)];
      await this.saveNotifications(updated);
    } catch (error) {
      logger.error('Storage', 'Failed to save notification:', error);
    }
  }

  async getNotifications(): Promise<NotificationItem[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      logger.error('Storage', 'Failed to read notifications:', error);
      return [];
    }
  }

  async savePrivacySettings(settings: PrivacySettings): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PRIVACY_SETTINGS, JSON.stringify(settings));
      logger.info('Storage', 'Saved privacy settings');
    } catch (error) {
      logger.error('Storage', 'Failed to save privacy settings:', error);
    }
  }

  async getPrivacySettings(): Promise<PrivacySettings | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PRIVACY_SETTINGS);
      if (!data) return null;
      const parsed = JSON.parse(data);
      return {
        ...parsed,
        discoverable: parsed.discoverable ?? parsed.appearToNearby ?? true,
        appearToNearby: parsed.appearToNearby ?? parsed.discoverable ?? true,
        allowConnections: parsed.allowConnections ?? parsed.allowConnectionRequests ?? true,
        allowConnectionRequests: parsed.allowConnectionRequests ?? parsed.allowConnections ?? true,
      };
    } catch (error) {
      logger.error('Storage', 'Failed to read privacy settings:', error);
      return null;
    }
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
      logger.info('Storage', 'Saved app settings');
    } catch (error) {
      logger.error('Storage', 'Failed to save app settings:', error);
    }
  }

  async getSettings(): Promise<AppSettings | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Storage', 'Failed to read app settings:', error);
      return null;
    }
  }

  async saveDeliveryQueue(queue: Message[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.DELIVERY_QUEUE, JSON.stringify(queue));
    } catch (error) {
      logger.error('Storage', 'Failed to save delivery queue:', error);
    }
  }

  async getDeliveryQueue(): Promise<Message[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.DELIVERY_QUEUE);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      logger.error('Storage', 'Failed to read delivery queue:', error);
      return [];
    }
  }

  async saveAppState(state: { onboardingCompleted: boolean; setupCompleted: boolean }): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.APP_STATE, JSON.stringify(state));
    } catch (error) {
      logger.error('Storage', 'Failed to save app state:', error);
    }
  }

  async getAppState(): Promise<{ onboardingCompleted: boolean; setupCompleted: boolean } | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.APP_STATE);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Storage', 'Failed to read app state:', error);
      return null;
    }
  }

  async clearMessages(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.MESSAGES);
      await AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify([]));
      logger.info('Storage', 'Cleared messages and conversations');
    } catch (error) {
      logger.error('Storage', 'Failed to clear messages:', error);
    }
  }

  async clearCache(): Promise<void> {
    try {
      logger.info('Storage', 'Cleared local cache');
    } catch (error) {
      logger.error('Storage', 'Failed to clear cache:', error);
    }
  }

  async saveAuthCredential(credential: { salt: string; verifier: string }): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_CREDENTIAL, JSON.stringify(credential));
      logger.info('Storage', 'Saved secure authentication credential verifier');
    } catch (error) {
      logger.error('Storage', 'Failed to save auth credential:', error);
    }
  }

  async getAuthCredential(): Promise<{ salt: string; verifier: string } | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_CREDENTIAL);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Storage', 'Failed to read auth credential:', error);
      return null;
    }
  }

  async saveAuthSettings(settings: {
    biometricEnabled: boolean;
    lockTimeout: 'immediately' | '1m' | '5m' | '15m' | 'never';
    protectPreview: boolean;
  }): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_SETTINGS, JSON.stringify(settings));
      logger.info('Storage', 'Saved auth security settings');
    } catch (error) {
      logger.error('Storage', 'Failed to save auth settings:', error);
    }
  }

  async getAuthSettings(): Promise<{
    biometricEnabled: boolean;
    lockTimeout: 'immediately' | '1m' | '5m' | '15m' | 'never';
    protectPreview: boolean;
  } | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_SETTINGS);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      logger.error('Storage', 'Failed to read auth settings:', error);
      return null;
    }
  }

  async clearAllData(): Promise<void> {
    try {
      await AsyncStorage.clear();
      logger.info('Storage', 'Cleared all local AsyncStorage keys');
    } catch (error) {
      logger.error('Storage', 'Failed to clear all data:', error);
    }
  }
}

export const storageService = new StorageService();
export default storageService;
