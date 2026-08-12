import { MessagingTransport } from '../transports/MessagingTransport';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import { mockMessagingTransport } from '../transports/MockMessagingTransport';
import { Message, DeliveryStatus } from '../models/types';
import messageQueue from './MessageQueue';
import secureMessagingService from './SecureMessagingService';
import trustService from './TrustService';
import storageService from './StorageService';
import syncService from './SyncService';
import identityService from './IdentityService';
import callService from '../calls/services/CallService';
import { createPacket } from '../transports/protocol';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';
import friendService from './FriendService';

class MessagingService {
  private transport: MessagingTransport;
  private onMessageReceivedCallback: ((message: Message) => void) | null = null;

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
    this.onMessageReceivedCallback = onMessageReceived;
    logger.info('MessagingService', '[CONNECTION] Initializing production messaging service with persistent SQLite delivery queue & RealNearbyTransport');
    try {
      await messageQueue.loadPersistedQueue();
      await this.transport.initialize();
      logger.info('Startup', 'step=p2p status=success');
    } catch (p2pErr) {
      logger.error('Startup', 'step=p2p status=failure', p2pErr);
    }

    this.transport.onMessageReceived(async (msg) => {
      // Filter out system control packets (SYNC_REQUEST, MESSAGE_ACK, MESSAGE_OPENED) from standard chat render
      if (msg.text?.startsWith('{"version":') || msg.content?.startsWith('{"version":')) {
        try {
          const packet = JSON.parse(msg.text || msg.content || '{}');
          if (packet.type === 'MESSAGE_ACK') {
            const ackPayload = JSON.parse(packet.payload);
            const ackStatus = ackPayload.status === 'delivered' ? 'received' : ackPayload.status;
            logger.info('MessagingService', `[ACK] Received MESSAGE_ACK for message ${ackPayload.messageId} -> ${ackStatus}`);
            if (onDeliveryStatusUpdate) {
              onDeliveryStatusUpdate(ackPayload.messageId, ackStatus);
            }
            return;
          } else if (packet.type === 'MESSAGE_OPENED') {
            const openedPayload = JSON.parse(packet.payload);
            logger.info('MessagingService', `[OPENED] Received MESSAGE_OPENED for message ${openedPayload.messageId}`);
            if (onDeliveryStatusUpdate) {
              onDeliveryStatusUpdate(openedPayload.messageId, 'opened');
            }
            return;
          } else if (packet.type === 'SYNC_REQUEST') {
            syncService.handleSyncRequest(msg.senderId, JSON.parse(packet.payload));
            return;
          } else if (packet.type === 'MESSAGE_BATCH') {
            syncService.handleMessageBatch(msg.senderId, JSON.parse(packet.payload)).then((list) => {
              list.forEach(async (m) => {
                await storageService.saveMessage(m);
                onMessageReceived(m);
              });
            });
            return;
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
            return;
          }
        } catch (e) {
          // Normal chat message
        }
      }

      // Incoming Chat Message handling
      const now = Date.now();
      const incomingMsg: Message = {
        ...msg,
        status: 'received',
        receivedAt: now,
        deliveredAt: now,
      };

      await storageService.saveMessage(incomingMsg);
      onMessageReceived(incomingMsg);

      // Transmit MESSAGE_ACK back to sender confirming AEAD decryption & local persistence
      try {
        const { user } = await identityService.getOrInitializeIdentity();
        const ackPacket = createPacket('MESSAGE_ACK', generateId('ack'), user.id, msg.senderId, {
          messageId: msg.id,
          conversationId: msg.conversationId,
          senderId: user.id,
          receiverId: msg.senderId,
          status: 'received',
          timestamp: now,
        });

        await this.transport.sendMessage(msg.senderId, {
          id: ackPacket.id,
          conversationId: msg.conversationId,
          senderId: user.id,
          recipientId: msg.senderId,
          text: JSON.stringify(ackPacket),
          content: JSON.stringify(ackPacket),
          timestamp: now,
          type: 'system',
          status: 'sent',
          isOutgoing: true,
        });
      } catch (ackErr) {
        logger.warn('MessagingService', 'Failed to send MESSAGE_ACK packet:', ackErr);
      }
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
    logger.info('MessagingService', `[SEND] Sending P2P message ${message.id} to ${peerId}`);

    // Check for self-messaging ("Message Yourself")
    const { user } = await identityService.getOrInitializeIdentity();
    if (peerId === user.id || message.conversationId === `conv_${user.id}`) {
      logger.info('MessagingService', `[SELF] Saving self-message ${message.id} locally`);
      const selfMsg: Message = {
        ...message,
        status: 'delivered',
        senderId: user.id,
        receiverId: user.id,
        recipientId: user.id,
      };
      await storageService.saveMessage(selfMsg);
      if (this.onMessageReceivedCallback) {
        this.onMessageReceivedCallback(selfMsg);
      }
      return;
    }

    // Step 1: Validate Peer
    if (trustService.getTrustLevel(peerId) === 'BLOCKED') {
      logger.warn('MessagingService', `[SEND] Cannot send message to blocked peer ${peerId}`);
      await storageService.saveMessage({ ...message, status: 'failed' });
      return;
    }

    // Step 1.5: Friendship Gate Check
    const isFriend = await friendService.areFriends(peerId);
    if (!isFriend) {
      logger.warn('MessagingService', `[SEND] Cannot send message to non-friend ${peerId}. Friendship required.`);
      await storageService.saveMessage({ ...message, status: 'failed', deliveryError: 'Friendship required' });
      return;
    }

    // Step 2 & 3: Check & Establish Secure AEAD Session if required
    if (!secureMessagingService.isSessionSecured(peerId)) {
      const contact = await storageService.getContact(peerId);
      const peerPublicKey = realNearbyTransport.getPeerPublicKey(peerId) || (contact as any)?.publicKey;

      if (!peerPublicKey) {
        logger.warn('MessagingService', `[QUEUE] Cannot initiate secure session for peer ${peerId}: missing public key. Queueing message.`);
        await messageQueue.enqueue({ ...message, status: 'queued' });
        await storageService.saveMessage({ ...message, status: 'queued' });
        return;
      }

      const session = await secureMessagingService.initiateSecureSession(peerId, peerPublicKey);
      if (!session || session.state !== 'SECURED') {
        logger.warn('MessagingService', `[QUEUE] Secure session establishment failed for peer ${peerId}. Queueing message locally.`);
        await messageQueue.enqueue({ ...message, status: 'queued' });
        await storageService.saveMessage({ ...message, status: 'queued' });
        return;
      }
    }

    // Step 4 & 5: Encrypt & Transmit
    try {
      await messageQueue.updateMessageStatus(message.id, 'sending');
      await storageService.saveMessage({ ...message, status: 'sending' });

      if (filePath && this.transport.sendAttachment) {
        await this.transport.sendAttachment(peerId, message, filePath);
      } else {
        await this.transport.sendMessage(peerId, message);
      }
    } catch (err) {
      logger.error('MessagingService', `[SEND] Error transmitting message ${message.id}:`, err);
      await messageQueue.enqueue(message);
      await messageQueue.incrementRetryCount(message.id);
      await storageService.saveMessage({ ...message, status: 'queued' });
    }
  }

  async retryFailedMessage(message: Message): Promise<void> {
    logger.info('MessagingService', `[QUEUE] Manually retrying message ${message.id}`);
    await messageQueue.enqueue({ ...message, status: 'queued', retryCount: 0 });
    await this.sendMessage(
      message.receiverId || message.recipientId || '',
      message,
      message.filePath
    );
  }

  async sendReadReceipt(peerId: string, messageId: string, conversationId: string): Promise<void> {
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      const openedPacket = createPacket('MESSAGE_OPENED', generateId('opn'), user.id, peerId, {
        messageId,
        conversationId,
        senderId: user.id,
        receiverId: peerId,
        timestamp: Date.now(),
      });

      await this.transport.sendMessage(peerId, {
        id: openedPacket.id,
        conversationId,
        senderId: user.id,
        recipientId: peerId,
        text: JSON.stringify(openedPacket),
        content: JSON.stringify(openedPacket),
        timestamp: Date.now(),
        type: 'system',
        status: 'sent',
        isOutgoing: true,
      });
      logger.info('MessagingService', `[OPENED] Transmitted MESSAGE_OPENED receipt for message ${messageId} to ${peerId}`);
    } catch (err) {
      logger.warn('MessagingService', `Failed to send MESSAGE_OPENED receipt for message ${messageId}:`, err);
    }
  }
}

export const messagingService = new MessagingService();
export default messagingService;
