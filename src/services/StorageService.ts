import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  DeviceIdentity,
  Conversation,
  Message,
  NotificationItem,
  PrivacySettings,
  AppSettings,
  Contact,
  Group,
  TransferRecord,
  CallHistory,
  StorageStats,
} from '../models/types';
import localDatabaseService from './LocalDatabaseService';
import localFileStorageService from './LocalFileStorageService';
import userRepository from '../repositories/UserRepository';
import contactRepository from '../repositories/ContactRepository';
import conversationRepository from '../repositories/ConversationRepository';
import messageRepository from '../repositories/MessageRepository';
import groupRepository from '../repositories/GroupRepository';
import queueRepository from '../repositories/QueueRepository';
import transferRepository from '../repositories/TransferRepository';
import callHistoryRepository from '../repositories/CallHistoryRepository';
import blockRepository from '../repositories/BlockRepository';
import trustRepository from '../repositories/TrustRepository';
import { logger } from '../utils/logger';

export const STORAGE_KEYS = {
  SETTINGS: '@linkup_settings',
  PRIVACY_SETTINGS: '@linkup_privacy_settings',
  APP_STATE: '@linkup_app_state',
  AUTH_CREDENTIAL: '@linkup_auth_credential',
  AUTH_SETTINGS: '@linkup_auth_settings',
  CONTACTS: '@linkup_contacts',
  CONTACT_REQUESTS: '@linkup_contact_requests',
};

class StorageService {
  async initialize(): Promise<void> {
    logger.info('StorageService', 'Initializing SQLite database & app-private directories facade');
    await localDatabaseService.initialize();
    await localFileStorageService.initializeDirectories();
  }

  // --- Users & Device Identity ---
  async saveUser(user: User): Promise<void> {
    await userRepository.saveUser(user);
  }

  async getUser(): Promise<User | null> {
    return userRepository.getUser();
  }

  async saveIdentity(identity: DeviceIdentity): Promise<void> {
    await userRepository.saveIdentity(identity);
  }

  async getIdentity(): Promise<DeviceIdentity | null> {
    return userRepository.getIdentity();
  }

  // --- Contacts ---
  async saveContact(contact: Contact): Promise<void> {
    await contactRepository.saveContact(contact);
  }

  async getContacts(): Promise<Contact[]> {
    return contactRepository.getContacts();
  }

  async getContact(userId: string): Promise<Contact | null> {
    return contactRepository.getContact(userId);
  }

  async deleteContact(contactId: string): Promise<void> {
    await contactRepository.deleteContact(contactId);
  }

  // --- Conversations ---
  async saveConversations(conversations: Conversation[]): Promise<void> {
    for (const conv of conversations) {
      await conversationRepository.saveConversation(conv);
    }
  }

  async saveConversation(conversation: Conversation): Promise<void> {
    await conversationRepository.saveConversation(conversation);
  }

  async getConversations(): Promise<Conversation[]> {
    return conversationRepository.getConversations();
  }

  async deleteConversation(conversationId: string): Promise<void> {
    await conversationRepository.deleteConversation(conversationId);
  }

  // --- Messages ---
  async saveMessagesMap(messagesMap: Record<string, Message[]>): Promise<void> {
    for (const convId of Object.keys(messagesMap)) {
      for (const msg of messagesMap[convId]) {
        await messageRepository.saveMessage(msg);
      }
    }
  }

  async saveMessage(message: Message): Promise<void> {
    await messageRepository.saveMessage(message);
    const convs = await conversationRepository.getConversations();
    const existing = convs.find((c) => c.id === message.conversationId);
    if (existing) {
      existing.lastMessage = message.text || message.content || '';
      existing.lastMessageTime = message.timestamp;
      existing.lastMessageAt = message.timestamp;
      await conversationRepository.saveConversation(existing);
    }
  }

  async getMessages(): Promise<Record<string, Message[]>> {
    return messageRepository.getMessagesMap();
  }

  async isMessageProcessed(messageId: string): Promise<boolean> {
    return messageRepository.isMessageProcessed(messageId);
  }

  async deleteMessage(messageId: string, conversationId: string): Promise<void> {
    await messageRepository.deleteMessage(messageId, conversationId);
  }

  async deleteConversationMessages(conversationId: string): Promise<void> {
    await messageRepository.deleteConversationMessages(conversationId);
  }

  async getContactMuteState(peerId: string): Promise<boolean> {
    const res = await localDatabaseService.query<any>('SELECT value FROM settings WHERE key = ?', [`mute_${peerId}`]);
    if (res && res.length > 0) {
      const row = res[0];
      const val = Array.isArray(row) ? row[1] || row[0] : row.value || row[1] || row[0];
      return String(val) === 'true';
    }
    return false;
  }

  async saveContactMuteState(peerId: string, isMuted: boolean): Promise<void> {
    await localDatabaseService.execute('INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, ?)', [
      `mute_${peerId}`,
      isMuted ? 'true' : 'false',
      Date.now(),
    ]);
  }

  async clearMessages(): Promise<void> {
    await messageRepository.clearAllMessages();
  }

  // --- Notifications ---
  async saveNotifications(notifications: NotificationItem[]): Promise<void> {
    try {
      await AsyncStorage.setItem('@linkup_notifications_v2', JSON.stringify(notifications));
    } catch (err) {
      logger.error('StorageService', 'Failed to save notifications:', err);
    }
  }

  async saveNotification(notification: NotificationItem): Promise<void> {
    const current = await this.getNotifications();
    const updated = [notification, ...current.filter((n) => n.id !== notification.id)];
    await this.saveNotifications(updated);
  }

  async getNotifications(): Promise<NotificationItem[]> {
    try {
      const data = await AsyncStorage.getItem('@linkup_notifications_v2');
      return data ? JSON.parse(data) : [];
    } catch (err) {
      return [];
    }
  }

  // --- Groups ---
  async saveGroup(group: Group): Promise<void> {
    await groupRepository.saveGroup(group);
  }

  async getGroups(): Promise<Group[]> {
    return groupRepository.getGroups();
  }

  async deleteGroup(groupId: string): Promise<void> {
    await groupRepository.deleteGroup(groupId);
  }

  // --- Offline Delivery Queue ---
  async saveDeliveryQueue(queue: Message[]): Promise<void> {
    await queueRepository.clearQueue();
    for (const msg of queue) {
      await queueRepository.enqueue(msg);
    }
  }

  async getDeliveryQueue(): Promise<Message[]> {
    return queueRepository.getQueue();
  }

  async removeDeliveryQueueItem(messageId: string): Promise<void> {
    await queueRepository.dequeue(messageId);
  }

  // --- Transfers ---
  async saveTransfer(transfer: TransferRecord): Promise<void> {
    await transferRepository.saveTransfer(transfer);
  }

  async getTransfers(): Promise<TransferRecord[]> {
    return transferRepository.getTransfers();
  }

  // --- Call History ---
  async saveCallHistory(call: CallHistory): Promise<void> {
    await callHistoryRepository.saveCall(call);
  }

  async getCallHistory(): Promise<CallHistory[]> {
    return callHistoryRepository.getCallHistory();
  }

  // --- Non-Sensitive Preferences (AsyncStorage) ---
  async savePrivacySettings(settings: PrivacySettings): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.PRIVACY_SETTINGS, JSON.stringify(settings));
  }

  async getPrivacySettings(): Promise<PrivacySettings | null> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.PRIVACY_SETTINGS);
    return data ? JSON.parse(data) : null;
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  async getSettings(): Promise<AppSettings | null> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? JSON.parse(data) : null;
  }

  async saveAppState(state: { onboardingCompleted: boolean; setupCompleted: boolean }): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.APP_STATE, JSON.stringify(state));
  }

  async getAppState(): Promise<{ onboardingCompleted: boolean; setupCompleted: boolean } | null> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.APP_STATE);
    return data ? JSON.parse(data) : null;
  }

  async saveAuthCredential(credential: { salt: string; verifier: string }): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_CREDENTIAL, JSON.stringify(credential));
  }

  async getAuthCredential(): Promise<{ salt: string; verifier: string } | null> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_CREDENTIAL);
    return data ? JSON.parse(data) : null;
  }

  async saveAuthSettings(settings: {
    biometricEnabled: boolean;
    lockTimeout: 'immediately' | '1m' | '5m' | '15m' | 'never';
    protectPreview: boolean;
  }): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.AUTH_SETTINGS, JSON.stringify(settings));
  }

  async getAuthSettings(): Promise<{
    biometricEnabled: boolean;
    lockTimeout: 'immediately' | '1m' | '5m' | '15m' | 'never';
    protectPreview: boolean;
  } | null> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_SETTINGS);
    return data ? JSON.parse(data) : null;
  }

  // --- Real Storage Stats (Actual Filesystem & DB Sizes - No Math Estimations) ---
  async getStorageStats(): Promise<StorageStats> {
    const databaseSizeBytes = await localDatabaseService.getDatabaseSize();
    const messagesSizeBytes = await localDatabaseService.getMessagePayloadSizeBytes();
    const conversationsSizeBytes = await localDatabaseService.getConversationPayloadSizeBytes();

    const imagesSizeBytes = await localFileStorageService.getImageSize();
    const videosSizeBytes = await localFileStorageService.getVideoSize();
    const audioSizeBytes = await localFileStorageService.getAudioSize();
    const documentsSizeBytes = await localFileStorageService.getDocumentSize();
    const mediaSizeBytes = imagesSizeBytes + videosSizeBytes + audioSizeBytes + documentsSizeBytes;

    const transfersSizeBytes = await localFileStorageService.getTransferSize();
    const cacheSizeBytes = await localFileStorageService.getCacheSize();
    const totalSizeBytes = await localFileStorageService.getTotalFileSize();
    const availableDeviceBytes = await localFileStorageService.getAvailableDeviceBytes();

    return {
      databaseSizeBytes,
      messagesSizeBytes,
      conversationsSizeBytes,
      mediaSizeBytes,
      imagesSizeBytes,
      videosSizeBytes,
      audioSizeBytes,
      documentsSizeBytes,
      transfersSizeBytes,
      cacheSizeBytes,
      totalSizeBytes: Math.max(totalSizeBytes, databaseSizeBytes + mediaSizeBytes + transfersSizeBytes + cacheSizeBytes),
      availableDeviceBytes,
    };
  }

  // --- Real File Deletion Handlers ---
  async clearCache(): Promise<void> {
    await localFileStorageService.clearCache();
    logger.info('StorageService', 'Cleared temporary transport & discovery cache files');
  }

  async clearMedia(): Promise<void> {
    await localFileStorageService.clearMedia();
    await localDatabaseService.execute('DELETE FROM message_attachments');
    logger.info('StorageService', 'Cleared local media directory files and attachment metadata');
  }

  async clearAllData(): Promise<void> {
    // Step 1: Clean SQLite Database tables
    await localDatabaseService.execute('DELETE FROM users');
    await localDatabaseService.execute('DELETE FROM contacts');
    await localDatabaseService.execute('DELETE FROM conversations');
    await localDatabaseService.execute('DELETE FROM messages');
    await localDatabaseService.execute('DELETE FROM message_attachments');
    await localDatabaseService.execute('DELETE FROM groups');
    await localDatabaseService.execute('DELETE FROM group_members');
    await localDatabaseService.execute('DELETE FROM offline_queue');
    await localDatabaseService.execute('DELETE FROM transfers');
    await localDatabaseService.execute('DELETE FROM call_history');
    await localDatabaseService.execute('DELETE FROM blocked_contacts');
    await localDatabaseService.execute('DELETE FROM trust_records');
    await localDatabaseService.execute('DELETE FROM processed_messages');

    // Step 2: Clean App-Private Filesystem (Media, Transfers, Cache, QR)
    await localFileStorageService.clearAllFiles();

    // Step 3: Clear AsyncStorage preferences
    await AsyncStorage.clear();

    logger.info('StorageService', 'Executed complete safe file and database cleanup (Keystore preserved)');
  }
}

export const storageService = new StorageService();
export default storageService;
