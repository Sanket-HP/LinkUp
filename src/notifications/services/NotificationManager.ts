import { NativeModules, Platform } from 'react-native';
import { NotificationPayload, NotificationPrivacyMode } from '../types/NotificationTypes';
import storageService from '../../services/StorageService';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

const { LinkUpNotificationModule } = NativeModules;

class NotificationManager {
  private activeNotifications: NotificationPayload[] = [];
  private privacyMode: NotificationPrivacyMode = 'show_preview';

  async initialize(): Promise<void> {
    const settings = await storageService.getPrivacySettings();
    if (settings) {
      this.privacyMode = settings.showDistance ? 'show_preview' : 'sender_only';
    }
    if (Platform.OS === 'android' && LinkUpNotificationModule?.createNotificationChannels) {
      try {
        LinkUpNotificationModule.createNotificationChannels();
      } catch (err) {
        logger.warn('NotificationManager', 'Failed to create native notification channels:', err);
      }
    }
    logger.info('NotificationManager', 'Initialized Android notification channels & privacy manager');
  }

  setPrivacyMode(mode: NotificationPrivacyMode): void {
    this.privacyMode = mode;
    logger.info('NotificationManager', `Set notification privacy mode -> ${mode}`);
  }

  getPrivacyMode(): NotificationPrivacyMode {
    return this.privacyMode;
  }

  async showTextMessageNotification(
    peerId: string,
    senderName: string,
    messageText: string,
    conversationId: string
  ): Promise<void> {
    let body = messageText;
    if (this.privacyMode === 'sender_only') {
      body = 'New message';
    } else if (this.privacyMode === 'hide_content') {
      body = 'New notification';
    }

    const payload: NotificationPayload = {
      id: generateId('notif'),
      channelId: 'messages',
      title: senderName,
      body,
      peerId,
      conversationId,
      timestamp: Date.now(),
    };

    this.activeNotifications.push(payload);

    if (Platform.OS === 'android' && LinkUpNotificationModule?.showNotification) {
      try {
        await LinkUpNotificationModule.showNotification(senderName, body);
      } catch (err) {
        logger.warn('NotificationManager', 'Failed to show native Android notification:', err);
      }
    }

    logger.info('NotificationManager', `Posted message notification from ${senderName} (${body})`);
  }

  async showIncomingCallNotification(
    callId: string,
    callerName: string,
    callType: 'audio' | 'video'
  ): Promise<void> {
    const payload: NotificationPayload = {
      id: generateId('notif'),
      channelId: 'calls',
      title: `Incoming ${callType === 'video' ? 'Video' : 'Voice'} Call 📞`,
      body: `${callerName} is calling...`,
      callId,
      timestamp: Date.now(),
    };

    this.activeNotifications.push(payload);
    logger.info('NotificationManager', `Posted incoming ${callType} call notification for ${callerName}`);
  }

  async showMissedCallNotification(callId: string, callerName: string): Promise<void> {
    const payload: NotificationPayload = {
      id: generateId('notif'),
      channelId: 'calls',
      title: 'Missed Call',
      body: `Missed call from ${callerName}`,
      callId,
      timestamp: Date.now(),
    };

    this.activeNotifications.push(payload);
    logger.info('NotificationManager', `Posted missed call notification for ${callerName}`);
  }

  async showContactRequestNotification(requestId: string, senderName: string): Promise<void> {
    const payload: NotificationPayload = {
      id: generateId('notif'),
      channelId: 'requests',
      title: 'Connection Request',
      body: `${senderName} wants to connect with you offline.`,
      requestId,
      timestamp: Date.now(),
    };

    this.activeNotifications.push(payload);
    logger.info('NotificationManager', `Posted contact request notification from ${senderName}`);
  }

  async updateMediaTransferProgress(
    transferId: string,
    fileName: string,
    progressPercent: number
  ): Promise<void> {
    logger.info('NotificationManager', `Updated media transfer progress for ${fileName}: ${progressPercent}%`);
  }

  async showMediaCompleteNotification(
    transferId: string,
    senderName: string,
    fileName: string
  ): Promise<void> {
    const payload: NotificationPayload = {
      id: generateId('notif'),
      channelId: 'transfers',
      title: 'File Transfer Received',
      body: `${senderName} sent ${fileName}`,
      transferId,
      timestamp: Date.now(),
    };

    this.activeNotifications.push(payload);
    logger.info('NotificationManager', `Posted media transfer complete notification for ${fileName}`);
  }

  getActiveNotifications(): NotificationPayload[] {
    return this.activeNotifications;
  }

  clearAllNotifications(): void {
    this.activeNotifications = [];
    logger.info('NotificationManager', 'Cleared all active notifications');
  }
}

export const notificationManager = new NotificationManager();
export default notificationManager;
