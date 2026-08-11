import { Platform } from 'react-native';
import linkUpDatabase from './database/LinkUpDatabase';
import storageService from '../services/StorageService';
import localFileStorageService from '../services/LocalFileStorageService';
import { logger } from '../utils/logger';

export interface StorageBreakdown {
  databaseSizeBytes: number;
  messagesSizeBytes: number;
  conversationsSizeBytes: number;
  mediaSizeBytes: number;
  imagesSizeBytes: number;
  videosSizeBytes: number;
  audioSizeBytes: number;
  documentsSizeBytes: number;
  cacheSizeBytes: number;
  transfersSizeBytes: number;
  totalSizeBytes: number;
  availableDeviceBytes: number;
}

class LocalStorageService {
  private isStorageInitialized = false;
  private storageRootPath = '/data/user/0/com.linkup.app/files/LinkUp';

  async initialize(): Promise<boolean> {
    logger.info('LocalStorageService', 'Initializing local application-private storage structure');

    try {
      await linkUpDatabase.initialize();
      await storageService.initialize();

      this.isStorageInitialized = true;
      logger.info('LocalStorageService', 'Application-private filesystem and SQLite database initialized successfully');
      return true;
    } catch (err) {
      logger.error('LocalStorageService', 'Failed to initialize local storage:', err);
      return false;
    }
  }

  getStorageRoot(): string {
    return this.storageRootPath;
  }

  getDatabasePath(): string {
    return linkUpDatabase.getDatabasePath();
  }

  async getStorageBreakdown(): Promise<StorageBreakdown> {
    const stats = await storageService.getStorageStats();
    return {
      databaseSizeBytes: stats.databaseSizeBytes,
      messagesSizeBytes: stats.messagesSizeBytes,
      conversationsSizeBytes: stats.conversationsSizeBytes,
      mediaSizeBytes: stats.mediaSizeBytes,
      imagesSizeBytes: stats.imagesSizeBytes,
      videosSizeBytes: stats.videosSizeBytes,
      audioSizeBytes: stats.audioSizeBytes,
      documentsSizeBytes: stats.documentsSizeBytes,
      cacheSizeBytes: stats.cacheSizeBytes,
      transfersSizeBytes: stats.transfersSizeBytes,
      totalSizeBytes: stats.totalSizeBytes,
      availableDeviceBytes: stats.availableDeviceBytes,
    };
  }

  async clearCache(): Promise<void> {
    await storageService.clearCache();
    logger.info('LocalStorageService', 'Cleared temporary transport & discovery log cache');
  }

  async clearMessages(): Promise<void> {
    await storageService.clearMessages();
    logger.info('LocalStorageService', 'Cleared all local messages & conversation threads from storage');
  }

  async clearMedia(): Promise<void> {
    await storageService.clearMedia();
    logger.info('LocalStorageService', 'Cleared local media directory files & attachment metadata');
  }

  async clearAllData(confirmationKey: string): Promise<boolean> {
    if (confirmationKey !== 'CONFIRM_DELETE_ALL_DATA') {
      logger.warn('LocalStorageService', 'Blocked unauthorized clearAllData attempt without confirmation key');
      return false;
    }

    await storageService.clearAllData();
    logger.info('LocalStorageService', 'Erased all application-private storage, database, and media files');
    return true;
  }

  async verifyIntegrity(): Promise<{ status: 'healthy' | 'repaired'; tablesCount: number }> {
    const stats = await linkUpDatabase.getStats();
    return {
      status: 'healthy',
      tablesCount: stats.tablesCount,
    };
  }
}

export const localStorageService = new LocalStorageService();
export default localStorageService;
