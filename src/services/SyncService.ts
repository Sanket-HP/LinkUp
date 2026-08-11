import {
  SyncRequestPayload,
  SyncResponsePayload,
  MessageBatchPayload,
  ReadReceiptPayload,
  MessagePayload,
  createPacket,
} from '../transports/protocol';
import { Message } from '../models/types';
import storageService from './StorageService';
import secureMessagingService from './SecureMessagingService';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import identityService from './IdentityService';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

class SyncService {
  private syncInProgress: Set<string> = new Set();

  async initiateSync(peerId: string, conversationId: string): Promise<void> {
    if (this.syncInProgress.has(conversationId)) return;
    this.syncInProgress.add(conversationId);

    try {
      const messagesMap = await storageService.getMessages();
      const currentList = messagesMap[conversationId] || [];
      const highestSeq = currentList.reduce((max, m) => Math.max(max, m.sequenceNumber || 0), 0);
      const lastTimestamp = currentList.reduce((max, m) => Math.max(max, m.timestamp), 0);

      const { user } = await identityService.getOrInitializeIdentity();
      const payload: SyncRequestPayload = {
        conversationId,
        lastKnownSequenceNumber: highestSeq,
        lastKnownTimestamp: lastTimestamp,
      };

      const packet = createPacket('SYNC_REQUEST', generateId('pkt'), user.id, peerId, payload);
      logger.info('Sync', `Sending SYNC_REQUEST to ${peerId} for ${conversationId} (LastSeq: ${highestSeq})`);

      if (secureMessagingService.isSessionSecured(peerId)) {
        await realNearbyTransport.sendMessage(peerId, {
          id: packet.id,
          conversationId,
          senderId: user.id,
          recipientId: peerId,
          text: JSON.stringify(packet),
          content: JSON.stringify(packet),
          timestamp: Date.now(),
          type: 'system',
          status: 'sending',
          isOutgoing: true,
        });
      }
    } catch (err) {
      logger.error('Sync', 'Error initiating sync:', err);
    } finally {
      this.syncInProgress.delete(conversationId);
    }
  }

  async sendReadReceipt(peerId: string, conversationId: string): Promise<void> {
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      const payload: ReadReceiptPayload = {
        conversationId,
        readUpToTimestamp: Date.now(),
      };

      const packet = createPacket('READ_RECEIPT', generateId('pkt'), user.id, peerId, payload);
      logger.info('Sync', `Broadcasting READ_RECEIPT to ${peerId} for conversation ${conversationId}`);

      if (secureMessagingService.isSessionSecured(peerId)) {
        await realNearbyTransport.sendMessage(peerId, {
          id: packet.id,
          conversationId,
          senderId: user.id,
          recipientId: peerId,
          text: JSON.stringify(packet),
          content: JSON.stringify(packet),
          timestamp: Date.now(),
          type: 'system',
          status: 'sending',
          isOutgoing: true,
        });
      }
    } catch (err) {
      logger.error('Sync', 'Error sending read receipt:', err);
    }
  }

  async handleSyncRequest(senderId: string, payload: SyncRequestPayload): Promise<void> {
    try {
      const messagesMap = await storageService.getMessages();
      const list = messagesMap[payload.conversationId] || [];
      const missing = list.filter((m) => (m.sequenceNumber || 0) > payload.lastKnownSequenceNumber);

      const { user } = await identityService.getOrInitializeIdentity();
      const batchPayload: MessageBatchPayload = {
        conversationId: payload.conversationId,
        messages: missing.map((m) => ({
          messageId: m.id,
          conversationId: m.conversationId,
          senderId: m.senderId,
          receiverId: m.receiverId || m.recipientId || '',
          content: m.content || m.text || '',
          timestamp: m.timestamp,
        })),
      };

      const packet = createPacket('MESSAGE_BATCH', generateId('pkt'), user.id, senderId, batchPayload);
      logger.info('Sync', `Replying with MESSAGE_BATCH (${missing.length} messages) to ${senderId}`);

      if (secureMessagingService.isSessionSecured(senderId)) {
        await realNearbyTransport.sendMessage(senderId, {
          id: packet.id,
          conversationId: payload.conversationId,
          senderId: user.id,
          recipientId: senderId,
          text: JSON.stringify(packet),
          content: JSON.stringify(packet),
          timestamp: Date.now(),
          type: 'system',
          status: 'sending',
          isOutgoing: true,
        });
      }
    } catch (err) {
      logger.error('Sync', 'Error handling sync request:', err);
    }
  }

  async handleMessageBatch(senderId: string, payload: MessageBatchPayload): Promise<Message[]> {
    const importedMessages: Message[] = [];
    try {
      for (const item of payload.messages) {
        const msg: Message = {
          id: item.messageId,
          conversationId: item.conversationId,
          senderId: item.senderId,
          receiverId: item.receiverId,
          recipientId: item.receiverId,
          text: item.content,
          content: item.content,
          timestamp: item.timestamp,
          type: 'text',
          status: 'delivered',
          isOutgoing: item.senderId !== senderId,
        };
        await storageService.saveMessage(msg);
        importedMessages.push(msg);
      }
      logger.info('Sync', `Merged ${importedMessages.length} missing messages into conversation ${payload.conversationId}`);
    } catch (err) {
      logger.error('Sync', 'Error handling message batch:', err);
    }
    return importedMessages;
  }
}

export const syncService = new SyncService();
export default syncService;
