import { MessagingTransport } from '../transports/MessagingTransport';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import { mockMessagingTransport } from '../transports/MockMessagingTransport';
import { Message, DeliveryStatus } from '../models/types';
import messageQueue from './MessageQueue';
import connectionManager from './ConnectionManager';
import syncService from './SyncService';
import callService from '../calls/services/CallService';
import { logger } from '../utils/logger';

class MessagingService {
  private transport: MessagingTransport;

  constructor(transport?: MessagingTransport) {
    this.transport = transport || realNearbyTransport;
  }

  setTransport(newTransport: MessagingTransport) {
    this.transport = newTransport;
  }

  useTransportMode(mode: 'real' | 'mock') {
    if (mode === 'mock') {
      this.transport = mockMessagingTransport;
    } else {
      this.transport = realNearbyTransport;
    }
  }

  async initialize(
    onMessageReceived: (message: Message) => void,
    onDeliveryStatusUpdate?: (messageId: string, status: DeliveryStatus) => void,
    onPayloadProgress?: (messageId: string, bytesTransferred: number, totalBytes: number) => void
  ): Promise<void> {
    logger.info('MessagingService', 'Initializing messaging service with persistent delivery queue & P2P transport');
    try {
      await messageQueue.loadPersistedQueue();
      await this.transport.initialize();
      logger.info('Startup', 'step=p2p status=success');
    } catch (p2pErr) {
      logger.error('Startup', 'step=p2p status=failure', p2pErr);
    }

    this.transport.onMessageReceived((msg) => {
      // Filter out system control packets (SYNC_REQUEST, READ_RECEIPT) from standard chat render
      if (msg.text?.startsWith('{"version":') || msg.content?.startsWith('{"version":')) {
        try {
          const packet = JSON.parse(msg.text || msg.content || '{}');
          if (packet.type === 'SYNC_REQUEST') {
            syncService.handleSyncRequest(msg.senderId, JSON.parse(packet.payload));
          } else if (packet.type === 'MESSAGE_BATCH') {
            syncService.handleMessageBatch(msg.senderId, JSON.parse(packet.payload)).then((list) => {
              list.forEach((m) => onMessageReceived(m));
            });
          } else if (packet.payload?.callSignalType) {
            const signalType = packet.payload.callSignalType;
            const payload = packet.payload.payload;
            if (signalType === 'CALL_REQUEST') {
              callService.handleIncomingCallRequest(
                msg.senderId,
                payload.callId,
                payload.callerName || 'LinkUp Peer',
                payload.callType || 'audio'
              );
            } else if (signalType === 'CALL_ACCEPT') {
              callService.handleCallAccepted(msg.senderId, payload.callId);
            } else if (signalType === 'CALL_DECLINE') {
              callService.handleCallDeclined(msg.senderId, payload.callId, payload.reason);
            } else if (signalType === 'CALL_END') {
              callService.handleCallEnded(msg.senderId, payload.callId, payload.durationSeconds);
            }
          }
          return;
        } catch (e) {
          // Normal message
        }
      }
      onMessageReceived(msg);
    });

    if (this.transport.onDeliveryStatusUpdate) {
      this.transport.onDeliveryStatusUpdate(async (msgId, status) => {
        await messageQueue.updateMessageStatus(msgId, status);
        if (onDeliveryStatusUpdate) {
          onDeliveryStatusUpdate(msgId, status);
        }
      });
    }

    if (this.transport.onPayloadProgress && onPayloadProgress) {
      this.transport.onPayloadProgress((msgId, bytesTransferred, totalBytes) => {
        onPayloadProgress(msgId, bytesTransferred, totalBytes);
      });
    }
  }

  async sendMessage(peerId: string, message: Message, filePath?: string): Promise<void> {
    logger.info('MessagingService', `Sending P2P message ${message.id} to ${peerId}`);

    try {
      if (filePath && this.transport.sendAttachment) {
        await this.transport.sendAttachment(peerId, message, filePath);
      } else {
        await this.transport.sendMessage(peerId, message);
      }
    } catch (err) {
      logger.error('MessagingService', `Error transmitting message ${message.id}:`, err);
      await messageQueue.enqueue(message);
      await messageQueue.incrementRetryCount(message.id);
    }
  }

  async retryFailedMessage(message: Message): Promise<void> {
    logger.info('MessagingService', `Manually retrying message ${message.id}`);
    await messageQueue.enqueue({ ...message, status: 'queued', retryCount: 0 });
    await this.sendMessage(
      message.receiverId || message.recipientId || '',
      message,
      message.filePath
    );
  }
}

export const messagingService = new MessagingService();
export default messagingService;

