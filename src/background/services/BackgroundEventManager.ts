import persistentEventQueue from './PersistentEventQueue';
import { LinkUpEvent, LinkUpEventType } from '../types/EventTypes';
import notificationManager from '../../notifications/services/NotificationManager';
import contactService from '../../contacts/services/ContactService';
import { useConversationStore } from '../../store/conversationStore';
import { logger } from '../../utils/logger';

class BackgroundEventManager {
  async processIncomingEvent(
    eventId: string,
    type: LinkUpEventType,
    sourceDeviceId: string,
    senderName: string,
    payload: Record<string, any>
  ): Promise<boolean> {
    // Check if peer is blocked
    if (contactService.isBlocked(sourceDeviceId)) {
      logger.info('BackgroundEvent', `Suppressed background event from blocked peer ${sourceDeviceId}`);
      return false;
    }

    const event: LinkUpEvent = {
      eventId,
      type,
      sourceDeviceId,
      senderName,
      timestamp: Date.now(),
      payload,
    };

    const enqueued = await persistentEventQueue.enqueue(event);
    if (!enqueued) return false;

    // Determine foreground state & active conversation suppression
    const activeConversationId = useConversationStore.getState().activeConversationId;
    const isViewingConversation = activeConversationId === payload.conversationId;

    switch (type) {
      case 'MESSAGE_RECEIVED':
        if (!isViewingConversation) {
          await notificationManager.showTextMessageNotification(
            sourceDeviceId,
            senderName,
            payload.text || 'New message',
            payload.conversationId
          );
        }
        break;

      case 'CONTACT_REQUEST':
        await notificationManager.showContactRequestNotification(
          payload.requestId,
          senderName
        );
        break;

      case 'VOICE_CALL':
      case 'VIDEO_CALL':
        await notificationManager.showIncomingCallNotification(
          payload.callId,
          senderName,
          type === 'VIDEO_CALL' ? 'video' : 'audio'
        );
        break;

      case 'MEDIA_TRANSFER_PROGRESS':
        await notificationManager.updateMediaTransferProgress(
          payload.transferId,
          payload.fileName,
          payload.progressPercent
        );
        break;

      case 'MEDIA_TRANSFER_COMPLETE':
        await notificationManager.showMediaCompleteNotification(
          payload.transferId,
          senderName,
          payload.fileName
        );
        break;

      case 'MISSED_CALL':
        await notificationManager.showMissedCallNotification(
          payload.callId,
          senderName
        );
        break;

      default:
        break;
    }

    await persistentEventQueue.markProcessed(eventId);
    return true;
  }
}

export const backgroundEventManager = new BackgroundEventManager();
export default backgroundEventManager;
