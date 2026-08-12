import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import { MessagingTransport } from './MessagingTransport';
import { NearbyPeer, Message, DeliveryStatus, FriendRequest } from '../models/types';
import {
  LinkUpPacket,
  HelloPayload,
  MessagePayload,
  MessageAckPayload,
  EncryptedMessagePayload,
  AttachmentHeaderPayload,
  createPacket,
  parseAndValidatePacket,
  LINKUP_SERVICE_ID,
} from './protocol';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';
import identityService from '../services/IdentityService';
import permissionService from '../services/PermissionService';
import keyStoreService from '../services/KeyStoreService';
import secureMessagingService from '../services/SecureMessagingService';
import connectionManager from '../services/ConnectionManager';
import friendRepository from '../repositories/FriendRepository';
import storageService from '../services/StorageService';
import { useNotificationStore } from '../store/notificationStore';

const { LinkUpNearbyModule } = NativeModules;
const SERVICE_ID = LINKUP_SERVICE_ID;

interface EndpointSession {
  endpointId: string;
  endpointName: string;
  peerId: string;
  displayName: string;
  username: string;
  publicKey?: string;
  status: 'connecting' | 'connected' | 'disconnected';
}

interface PendingAttachment {
  messageId: string;
  conversationId: string;
  senderId: string;
  payloadId?: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  attachmentType: 'image' | 'file' | 'audio';
  duration?: number;
  timestamp: number;
}

export class RealNearbyTransport implements MessagingTransport {
  private eventEmitter: NativeEventEmitter | null = null;

  private peerDiscoveredCallbacks: ((peer: NearbyPeer) => void)[] = [];
  private peerLostCallbacks: ((peerId: string) => void)[] = [];
  private messageReceivedCallbacks: ((message: Message) => void)[] = [];
  private deliveryStatusCallbacks: ((messageId: string, status: DeliveryStatus) => void)[] = [];
  private payloadProgressCallbacks: ((messageId: string, bytesTransferred: number, totalBytes: number) => void)[] = [];

  private isDiscovering: boolean = false;
  private isAdvertising: boolean = false;

  // Active Sessions & Mappings
  // sessionsByEndpoint: key = endpointId (transport channel) -> EndpointSession
  private sessionsByEndpoint: Map<string, EndpointSession> = new Map();
  // endpointByPeerId: key = userId (persistent LinkUp identity) -> endpointId
  private endpointByPeerId: Map<string, string> = new Map();
  private processedMessageIds: Set<string> = new Set();

  // File Transfer Payload Mappings
  private payloadToMessageId: Map<number, string> = new Map();
  private pendingAttachmentsByPayloadId: Map<number, PendingAttachment> = new Map();
  private pendingAttachmentsByEndpoint: Map<string, PendingAttachment> = new Map();

  // Offline Message Queues per Peer (keyed by persistent userId)
  private offlineQueues: Map<string, Message[]> = new Map();

  async initialize(): Promise<void> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) {
      logger.warn('RealTransport', 'LinkUpNearbyModule native bridge is unavailable on this platform');
      return;
    }

    if (!this.eventEmitter && LinkUpNearbyModule) {
      try {
        if (typeof LinkUpNearbyModule.addListener === 'function') {
          this.eventEmitter = new NativeEventEmitter(LinkUpNearbyModule);
          this.setupNativeListeners();
        } else {
          logger.warn('RealTransport', 'LinkUpNearbyModule does not expose addListener method');
        }
      } catch (emitterErr) {
        logger.error('RealTransport', 'Failed to create NativeEventEmitter:', emitterErr);
      }
    }

    const hasPerms = await permissionService.requestNearbyPermissions();
    if (!hasPerms) {
      logger.warn('RealTransport', '[CONNECTION] Nearby Android permissions denied by user');
    }

    await keyStoreService.getOrInitializeIdentityKeyPair();
    logger.info('RealTransport', '[CONNECTION] Initialized real Android P2P transport engine with AEAD encryption');
  }

  private setupNativeListeners(): void {
    if (!this.eventEmitter) return;

    // 1. Peer Discovered
    this.eventEmitter.addListener('onPeerDiscovered', (event: { endpointId: string; endpointName: string }) => {
      logger.info('RealTransport', `[CONNECTION] Discovered nearby endpoint=${event.endpointId} name=${event.endpointName}`);
      const peer: NearbyPeer = {
        id: event.endpointId,
        deviceId: event.endpointId,
        name: event.endpointName || 'Nearby LinkUp Device',
        username: '@nearby',
        bio: 'LinkUp P2P Node',
        avatar: '',
        distanceMeters: 10,
        status: 'nearby',
        signalStrength: 'good',
        rssi: -65,
        lastSeen: Date.now(),
      };
      connectionManager.registerPeer(peer);
      this.notifyPeerDiscovered(peer);
    });

    // 2. Peer Lost
    this.eventEmitter.addListener('onPeerLost', (event: { endpointId: string }) => {
      logger.info('RealTransport', `[CONNECTION] Lost nearby endpoint=${event.endpointId}`);
      if (this.peerLostCallbacks.length > 0) {
        this.peerLostCallbacks.forEach((cb) => cb(event.endpointId));
      }
    });

    // 3. Connection Initiated
    this.eventEmitter.addListener(
      'onConnectionInitiated',
      async (event: { endpointId: string; endpointName: string; isIncoming: boolean }) => {
        logger.info(
          'RealTransport',
          `[CONNECTION] Connection initiated with endpoint=${event.endpointId} direction=${event.isIncoming ? 'incoming' : 'outgoing'}`
        );
        try {
          if (LinkUpNearbyModule) {
            await LinkUpNearbyModule.acceptConnection(event.endpointId);
          }
        } catch (err) {
          logger.error('RealTransport', '[CONNECTION] Failed to accept native connection:', err);
        }
      }
    );

    // 4. Connection Result
    this.eventEmitter.addListener('onConnectionResult', async (event: { endpointId: string; status: string }) => {
      logger.info('RealTransport', `[CONNECTION] Connection result endpoint=${event.endpointId} status=${event.status}`);
      if (event.status === 'SUCCESS') {
        connectionManager.handlePeerConnected(event.endpointId);
        await this.performHandshake(event.endpointId);
      } else {
        this.handleEndpointDisconnected(event.endpointId);
      }
    });

    // 5. Endpoint Disconnected
    this.eventEmitter.addListener('onDisconnected', (event: { endpointId: string }) => {
      logger.info('RealTransport', `[CONNECTION] Endpoint disconnected endpoint=${event.endpointId}`);
      this.handleEndpointDisconnected(event.endpointId);
    });

    // 6. Incoming Bytes Payload
    this.eventEmitter.addListener('onPayloadReceived', (event: { endpointId: string; payload: string }) => {
      this.handleIncomingPayload(event.endpointId, event.payload);
    });

    // 7. Incoming File Payload
    this.eventEmitter.addListener(
      'onFilePayloadReceived',
      (event: { endpointId: string; payloadId: number; filePath: string }) => {
        logger.info('RealTransport', `[RECEIVE] Received raw file payload=${event.payloadId} at ${event.filePath}`);
        this.handleIncomingFilePayload(event.endpointId, event.payloadId, event.filePath);
      }
    );

    // 8. Payload Transfer Progress Update
    this.eventEmitter.addListener(
      'onPayloadTransferUpdate',
      (event: { endpointId: string; payloadId: number; bytesTransferred: number; totalBytes: number; status: string }) => {
        const msgId = this.payloadToMessageId.get(event.payloadId);
        if (msgId) {
          this.notifyPayloadProgress(msgId, event.bytesTransferred, event.totalBytes);
          if (event.status === 'SUCCESS') {
            this.notifyDeliveryStatus(msgId, 'delivered');
          } else if (event.status === 'FAILURE' || event.status === 'CANCELED') {
            this.notifyDeliveryStatus(msgId, 'failed');
          }
        }
      }
    );
  }

  getPeerPublicKey(peerId: string): string | undefined {
    const endpointId = this.endpointByPeerId.get(peerId) || peerId;
    const session = this.sessionsByEndpoint.get(endpointId);
    if (session?.publicKey) return session.publicKey;

    const secSession = secureMessagingService.getSession(peerId);
    return secSession?.peerPublicKey;
  }

  async startDiscovery(): Promise<void> {
    if (this.isDiscovering || !LinkUpNearbyModule) return;
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      const displayName = user?.displayName || user?.name || 'LinkUp Peer';

      await LinkUpNearbyModule.startAdvertising(displayName, SERVICE_ID);
      this.isAdvertising = true;

      await LinkUpNearbyModule.startDiscovery(SERVICE_ID);
      this.isDiscovering = true;

      logger.info('RealTransport', '[CONNECTION] Started real P2P advertising & discovery');
    } catch (error) {
      logger.error('RealTransport', '[CONNECTION] Failed to start discovery:', error);
    }
  }

  async stopDiscovery(): Promise<void> {
    if (!LinkUpNearbyModule) return;
    try {
      if (this.isDiscovering) {
        await LinkUpNearbyModule.stopDiscovery();
        this.isDiscovering = false;
      }
      if (this.isAdvertising) {
        await LinkUpNearbyModule.stopAdvertising();
        this.isAdvertising = false;
      }
      logger.info('RealTransport', '[CONNECTION] Stopped advertising & discovery');
    } catch (error) {
      logger.error('RealTransport', '[CONNECTION] Failed to stop discovery:', error);
    }
  }

  getIsDiscovering(): boolean {
    return this.isDiscovering;
  }

  async connect(peerId: string): Promise<void> {
    if (!LinkUpNearbyModule) return;
    try {
      const endpointId = this.endpointByPeerId.get(peerId) || peerId;
      const { user } = await identityService.getOrInitializeIdentity();
      const displayName = user?.displayName || 'LinkUp User';

      logger.info('RealTransport', `[CONNECTION] Requesting native connection peerId=${peerId} endpointId=${endpointId}`);
      await LinkUpNearbyModule.requestConnection(endpointId, displayName);
    } catch (error) {
      logger.error('RealTransport', `[CONNECTION] Failed to connect to ${peerId}:`, error);
    }
  }

  async disconnect(peerId: string): Promise<void> {
    if (!LinkUpNearbyModule) return;
    try {
      const endpointId = this.endpointByPeerId.get(peerId) || peerId;
      await LinkUpNearbyModule.disconnect(endpointId);
      this.handleEndpointDisconnected(endpointId);
    } catch (error) {
      logger.error('RealTransport', `[CONNECTION] Failed to disconnect ${peerId}:`, error);
    }
  }

  private async performHandshake(endpointId: string): Promise<void> {
    const { user, identity } = await identityService.getOrInitializeIdentity();
    const keyPair = await keyStoreService.getOrInitializeIdentityKeyPair();

    const helloPayload: HelloPayload = {
      userId: user.id,
      displayName: user.displayName || user.name,
      username: user.username,
      deviceId: identity.id,
      publicKey: keyPair.publicKey,
      avatar: user.avatar,
      bio: user.bio,
    };

    const packet = createPacket('HELLO', generateId('pkt'), user.id, 'all', helloPayload);
    await this.sendRawPacket(endpointId, packet);
    logger.info('RealTransport', `[HANDSHAKE] Sent HELLO packet to endpoint=${endpointId} userId=${user.id} pubKey=${keyPair.publicKey.substring(0, 16)}...`);
  }

  async sendMessage(peerId: string, message: Message): Promise<void> {
    const endpointId = this.endpointByPeerId.get(peerId);
    const session = endpointId ? this.sessionsByEndpoint.get(endpointId) : undefined;

    // If peer is disconnected or no active Nearby transport endpoint exists, queue message locally
    if (!endpointId || !session || session.status !== 'connected') {
      logger.info('RealTransport', `[QUEUE] Peer ${peerId} offline/disconnected. Queueing message ${message.id}`);
      const queue = this.offlineQueues.get(peerId) || [];
      this.offlineQueues.set(peerId, [...queue.filter((m) => m.id !== message.id), message]);
      this.notifyDeliveryStatus(message.id, 'queued');
      return;
    }

    const { user } = await identityService.getOrInitializeIdentity();

    // Check if secure AEAD session is active
    if (secureMessagingService.isSessionSecured(peerId)) {
      const encryptedPayload = secureMessagingService.encryptOutgoingMessage(peerId, message);
      if (encryptedPayload) {
        const packet = createPacket('ENCRYPTED_MESSAGE', generateId('pkt'), user.id, peerId, encryptedPayload);
        const success = await this.sendRawPacket(endpointId, packet);
        if (success) {
          logger.info('RealTransport', `[SEND] ENCRYPTED_MESSAGE sent successfully messageId=${message.id} peerId=${peerId} status=sent`);
          this.notifyDeliveryStatus(message.id, 'sent');
        } else {
          logger.warn('RealTransport', `[SEND] Failed to send bytes for message ${message.id}`);
          this.notifyDeliveryStatus(message.id, 'failed');
        }
        return;
      }
    }

    // If session is not ready, queue message locally
    logger.warn('RealTransport', `[QUEUE] Secure session not active for peer ${peerId}. Queueing message ${message.id}`);
    const queue = this.offlineQueues.get(peerId) || [];
    this.offlineQueues.set(peerId, [...queue.filter((m) => m.id !== message.id), message]);
    this.notifyDeliveryStatus(message.id, 'queued');
  }

  async sendAttachment(peerId: string, message: Message, filePath: string): Promise<void> {
    if (!LinkUpNearbyModule) return;
    const endpointId = this.endpointByPeerId.get(peerId);
    if (!endpointId) {
      this.notifyDeliveryStatus(message.id, 'queued');
      return;
    }

    const { user } = await identityService.getOrInitializeIdentity();

    const headerPayload: AttachmentHeaderPayload = {
      messageId: message.id,
      conversationId: message.conversationId,
      fileName: message.fileName || 'attachment',
      fileSize: message.fileSize || 0,
      mimeType: message.mimeType || 'application/octet-stream',
      attachmentType: (message.type as any) || 'file',
      duration: message.duration,
      timestamp: message.timestamp,
    };

    const packet = createPacket('ATTACHMENT_HEADER', generateId('pkt'), user.id, peerId, headerPayload);
    await this.sendRawPacket(endpointId, packet);

    try {
      this.notifyDeliveryStatus(message.id, 'sending');
      const payloadId: number = await LinkUpNearbyModule.sendFile(endpointId, filePath);
      if (payloadId) {
        this.payloadToMessageId.set(payloadId, message.id);
        logger.info('RealTransport', `[SEND] File transfer started messageId=${message.id} payloadId=${payloadId}`);
      }
    } catch (err) {
      logger.error('RealTransport', '[SEND] Failed to send file attachment over P2P:', err);
      this.notifyDeliveryStatus(message.id, 'failed');
    }
  }

  private async sendRawPacket(endpointId: string, packet: LinkUpPacket): Promise<boolean> {
    if (!LinkUpNearbyModule) return false;
    try {
      const jsonString = JSON.stringify(packet);
      await LinkUpNearbyModule.sendBytes(endpointId, jsonString);
      return true;
    } catch (error) {
      logger.error('RealTransport', `[SEND_BYTES] Error sending packet to ${endpointId}:`, error);
      return false;
    }
  }

  private handleIncomingPayload(endpointId: string, rawPayloadString: string): void {
    const packet = parseAndValidatePacket(rawPayloadString);
    if (!packet) return;

    logger.info('RealTransport', `[PACKET] Received type=${packet.type} id=${packet.id} from endpoint=${endpointId}`);

    switch (packet.type) {
      case 'HELLO':
        this.handleHelloPacket(endpointId, packet);
        break;

      case 'HELLO_ACK':
        this.handleHelloAckPacket(endpointId, packet);
        break;

      case 'ENCRYPTED_MESSAGE':
        this.handleEncryptedMessagePacket(endpointId, packet);
        break;

      case 'MESSAGE':
        this.handleMessagePacket(endpointId, packet);
        break;

      case 'ATTACHMENT_HEADER':
        this.handleAttachmentHeaderPacket(endpointId, packet);
        break;

      case 'MESSAGE_ACK':
        this.handleMessageAckPacket(packet);
        break;

      case 'FRIEND_REQUEST':
        this.handleFriendRequestPacket(endpointId, packet);
        break;

      case 'FRIEND_RESPONSE':
        this.handleFriendResponsePacket(endpointId, packet);
        break;

      case 'DISCONNECT':
        this.handleEndpointDisconnected(endpointId);
        break;
    }
  }

  private async handleFriendRequestPacket(endpointId: string, packet: LinkUpPacket): Promise<void> {
    try {
      const payload = typeof packet.payload === 'string' ? JSON.parse(packet.payload) : packet.payload;
      const { user } = await identityService.getOrInitializeIdentity();

      const req: FriendRequest = {
        id: payload.requestId || packet.id,
        requesterId: packet.senderId,
        requesterName: payload.requesterName || 'Nearby LinkUp User',
        requesterAvatar: payload.requesterAvatar,
        recipientId: user.id,
        status: 'pending',
        createdAt: payload.timestamp || Date.now(),
        updatedAt: Date.now(),
      };

      await friendRepository.saveFriendRequest(req);

      useNotificationStore.getState().showNotification({
        id: generateId('notif'),
        type: 'friend_request',
        title: 'New Friend Request',
        body: `${req.requesterName} wants to connect with you.`,
        requesterId: req.requesterId,
        requestId: req.id,
        peerName: req.requesterName,
        peerAvatar: req.requesterAvatar,
        timestamp: Date.now(),
      });

      logger.info('RealTransport', `[FRIEND_REQUEST] Received friend request from ${req.requesterId} (${req.requesterName})`);
    } catch (err) {
      logger.error('RealTransport', '[FRIEND_REQUEST] Error processing incoming friend request:', err);
    }
  }

  private async handleFriendResponsePacket(endpointId: string, packet: LinkUpPacket): Promise<void> {
    try {
      const payload = typeof packet.payload === 'string' ? JSON.parse(packet.payload) : packet.payload;
      const { user } = await identityService.getOrInitializeIdentity();

      const action = payload.action;
      const requestId = payload.requestId;

      if (action === 'accept') {
        await friendRepository.updateFriendRequestStatus(requestId, 'accepted');
        await friendRepository.addFriend(user.id, packet.senderId);

        // Create local conversation for accepted friend
        const convId = `conv_${packet.senderId}`;
        await storageService.saveConversation({
          id: convId,
          peerId: packet.senderId,
          peerName: 'LinkUp Friend',
          peerUsername: '@friend',
          peerAvatar: '',
          peerStatus: 'connected',
          distanceMeters: 0,
          unreadCount: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });

        useNotificationStore.getState().showNotification({
          id: generateId('notif'),
          type: 'friend_accepted',
          title: 'Friend Request Accepted',
          body: `You are now friends with ${packet.senderId}`,
          timestamp: Date.now(),
        });
        logger.info('RealTransport', `[FRIEND_RESPONSE] Peer ${packet.senderId} accepted friend request ${requestId}`);
      } else if (action === 'reject') {
        await friendRepository.updateFriendRequestStatus(requestId, 'rejected');
        logger.info('RealTransport', `[FRIEND_RESPONSE] Peer ${packet.senderId} rejected friend request ${requestId}`);
      }
    } catch (err) {
      logger.error('RealTransport', '[FRIEND_RESPONSE] Error processing friend response:', err);
    }
  }

  private handleAttachmentHeaderPacket(endpointId: string, packet: LinkUpPacket): void {
    try {
      const header: AttachmentHeaderPayload = JSON.parse(packet.payload);
      const pending: PendingAttachment = {
        messageId: header.messageId,
        conversationId: header.conversationId,
        senderId: packet.senderId,
        fileName: header.fileName,
        fileSize: header.fileSize,
        mimeType: header.mimeType,
        attachmentType: header.attachmentType,
        duration: header.duration,
        timestamp: header.timestamp,
      };
      if (header.payloadId) {
        this.pendingAttachmentsByPayloadId.set(header.payloadId, pending);
      }
      this.pendingAttachmentsByEndpoint.set(endpointId, pending);
      logger.info('RealTransport', `[RECEIVE] Attachment header registered messageId=${header.messageId}`);
    } catch (err) {
      logger.error('RealTransport', '[RECEIVE] Failed to parse ATTACHMENT_HEADER packet:', err);
    }
  }

  private handleIncomingFilePayload(endpointId: string, payloadId: number, filePath: string): void {
    const pending =
      this.pendingAttachmentsByPayloadId.get(payloadId) ||
      this.pendingAttachmentsByEndpoint.get(endpointId);

    const messageId = pending?.messageId || generateId('msg');
    const conversationId = pending?.conversationId || `conv_${endpointId}`;
    const senderId = pending?.senderId || endpointId;

    const incomingMsg: Message = {
      id: messageId,
      conversationId,
      senderId,
      receiverId: '',
      recipientId: '',
      text: pending?.fileName ? `Sent attachment: ${pending.fileName}` : 'Received file attachment',
      content: pending?.fileName ? `Sent attachment: ${pending.fileName}` : 'Received file attachment',
      mediaUrl: `file://${filePath}`,
      filePath: filePath,
      fileName: pending?.fileName || 'received_file',
      fileSize: pending?.fileSize || 0,
      mimeType: pending?.mimeType || 'application/octet-stream',
      duration: pending?.duration,
      timestamp: pending?.timestamp || Date.now(),
      type: (pending?.attachmentType as any) || 'file',
      status: 'delivered',
      isOutgoing: false,
    };

    this.processedMessageIds.add(messageId);
    this.notifyMessageReceived(incomingMsg);

    if (pending?.payloadId) this.pendingAttachmentsByPayloadId.delete(pending.payloadId);
    this.pendingAttachmentsByEndpoint.delete(endpointId);
  }

  private async handleHelloPacket(endpointId: string, packet: LinkUpPacket): Promise<void> {
    try {
      const payload: HelloPayload = JSON.parse(packet.payload);
      const session: EndpointSession = {
        endpointId,
        endpointName: payload.displayName,
        peerId: payload.userId,
        displayName: payload.displayName,
        username: payload.username,
        publicKey: payload.publicKey,
        status: 'connected',
      };

      this.sessionsByEndpoint.set(endpointId, session);
      // Primary routing map: userId -> endpointId
      this.endpointByPeerId.set(payload.userId, endpointId);

      connectionManager.handlePeerConnected(payload.userId, payload.publicKey);

      const { user, identity } = await identityService.getOrInitializeIdentity();
      const keyPair = await keyStoreService.getOrInitializeIdentityKeyPair();

      // Initiate or complete secure session derivation
      if (payload.publicKey) {
        await secureMessagingService.initiateSecureSession(
          payload.userId,
          payload.publicKey,
          user.id,
          keyPair.publicKey
        );
      }

      const peer: NearbyPeer = {
        id: payload.userId,
        deviceId: payload.deviceId,
        name: payload.displayName,
        displayName: payload.displayName,
        username: payload.username,
        bio: payload.bio || '',
        avatar: payload.avatar || '',
        distanceMeters: 10,
        status: 'connected',
        signalStrength: 'excellent',
        rssi: -45,
        lastSeen: Date.now(),
        publicKey: payload.publicKey,
      };

      connectionManager.registerPeer(peer);
      this.notifyPeerDiscovered(peer);

      // Reply with HELLO_ACK
      const ackPayload: HelloPayload = {
        userId: user.id,
        displayName: user.displayName || user.name,
        username: user.username,
        deviceId: identity.id,
        publicKey: keyPair.publicKey,
        avatar: user.avatar,
        bio: user.bio,
      };

      const ackPacket = createPacket('HELLO_ACK', generateId('pkt'), user.id, payload.userId, ackPayload);
      await this.sendRawPacket(endpointId, ackPacket);

      logger.info('RealTransport', `[HANDSHAKE] Completed HELLO exchange with userId=${payload.userId} endpointId=${endpointId}`);

      // Drain offline queue if any messages were pending for this peer
      this.drainOfflineQueue(payload.userId);
    } catch (err) {
      logger.error('RealTransport', '[HANDSHAKE] Error processing HELLO packet:', err);
    }
  }

  private async handleHelloAckPacket(endpointId: string, packet: LinkUpPacket): Promise<void> {
    try {
      const payload: HelloPayload = JSON.parse(packet.payload);
      const session: EndpointSession = {
        endpointId,
        endpointName: payload.displayName,
        peerId: payload.userId,
        displayName: payload.displayName,
        username: payload.username,
        publicKey: payload.publicKey,
        status: 'connected',
      };

      this.sessionsByEndpoint.set(endpointId, session);
      // Primary routing map: userId -> endpointId
      this.endpointByPeerId.set(payload.userId, endpointId);

      connectionManager.handlePeerConnected(payload.userId, payload.publicKey);

      const { user } = await identityService.getOrInitializeIdentity();
      const keyPair = await keyStoreService.getOrInitializeIdentityKeyPair();

      // Establish secure AEAD session
      if (payload.publicKey) {
        await secureMessagingService.initiateSecureSession(
          payload.userId,
          payload.publicKey,
          user.id,
          keyPair.publicKey
        );
      }

      const peer: NearbyPeer = {
        id: payload.userId,
        deviceId: payload.deviceId,
        name: payload.displayName,
        displayName: payload.displayName,
        username: payload.username,
        bio: payload.bio || '',
        avatar: payload.avatar || '',
        distanceMeters: 10,
        status: 'connected',
        signalStrength: 'excellent',
        rssi: -45,
        lastSeen: Date.now(),
        publicKey: payload.publicKey,
      };

      connectionManager.registerPeer(peer);
      this.notifyPeerDiscovered(peer);

      logger.info('RealTransport', `[HANDSHAKE] Completed HELLO_ACK exchange with userId=${payload.userId} endpointId=${endpointId}`);

      // Drain offline queue
      this.drainOfflineQueue(payload.userId);
    } catch (err) {
      logger.error('RealTransport', '[HANDSHAKE] Error processing HELLO_ACK packet:', err);
    }
  }

  private async handleEncryptedMessagePacket(endpointId: string, packet: LinkUpPacket): Promise<void> {
    try {
      const payload: EncryptedMessagePayload = JSON.parse(packet.payload);
      const decryptedMsg = secureMessagingService.decryptIncomingMessage(packet.senderId, payload);

      if (!decryptedMsg) {
        logger.warn('RealTransport', `[DECRYPT] Dropped encrypted messageId=${payload.messageId}: decryption/verification failed`);
        return;
      }

      this.notifyMessageReceived(decryptedMsg);

      const { user } = await identityService.getOrInitializeIdentity();
      const ackPayload: MessageAckPayload = {
        messageId: payload.messageId,
        conversationId: decryptedMsg.conversationId,
        senderId: user.id,
        receiverId: packet.senderId,
        status: 'received',
        timestamp: Date.now(),
      };
      const ackPacket = createPacket('MESSAGE_ACK', generateId('pkt'), user.id, packet.senderId, ackPayload);
      await this.sendRawPacket(endpointId, ackPacket);
      logger.info('RealTransport', `[ACK] Sent MESSAGE_ACK for messageId=${payload.messageId} to endpoint=${endpointId}`);
    } catch (err) {
      logger.error('RealTransport', '[DECRYPT] Error processing encrypted message packet:', err);
    }
  }

  private async handleMessagePacket(endpointId: string, packet: LinkUpPacket): Promise<void> {
    try {
      const payload: MessagePayload = JSON.parse(packet.payload);

      // Duplicate protection
      if (this.processedMessageIds.has(payload.messageId)) {
        logger.info('RealTransport', `[RECEIVE] Duplicate message packet ignored: ${payload.messageId}`);
        return;
      }
      this.processedMessageIds.add(payload.messageId);

      const incomingMsg: Message = {
        id: payload.messageId,
        conversationId: payload.conversationId || `conv_${payload.senderId}`,
        senderId: payload.senderId,
        receiverId: payload.receiverId,
        recipientId: payload.receiverId,
        text: payload.content,
        content: payload.content,
        timestamp: payload.timestamp || Date.now(),
        type: 'text',
        status: 'delivered',
        isOutgoing: false,
      };

      this.notifyMessageReceived(incomingMsg);

      const { user } = await identityService.getOrInitializeIdentity();
      const ackPayload: MessageAckPayload = {
        messageId: payload.messageId,
        conversationId: incomingMsg.conversationId,
        senderId: user.id,
        receiverId: payload.senderId,
        status: 'received',
        timestamp: Date.now(),
      };
      const ackPacket = createPacket('MESSAGE_ACK', generateId('pkt'), user.id, payload.senderId, ackPayload);
      await this.sendRawPacket(endpointId, ackPacket);
      logger.info('RealTransport', `[ACK] Sent MESSAGE_ACK for unencrypted messageId=${payload.messageId} to endpoint=${endpointId}`);
    } catch (err) {
      logger.error('RealTransport', '[RECEIVE] Error processing incoming message packet:', err);
    }
  }

  private handleMessageAckPacket(packet: LinkUpPacket): void {
    try {
      const payload: MessageAckPayload = JSON.parse(packet.payload);
      logger.info('RealTransport', `[ACK] Received MESSAGE_ACK messageId=${payload.messageId} status=${payload.status}`);
      this.notifyDeliveryStatus(payload.messageId, payload.status);
    } catch (err) {
      logger.error('RealTransport', '[ACK] Error processing MESSAGE_ACK packet:', err);
    }
  }

  private async drainOfflineQueue(peerId: string): Promise<void> {
    const queue = this.offlineQueues.get(peerId);
    if (!queue || queue.length === 0) return;

    logger.info('RealTransport', `[QUEUE] Draining ${queue.length} offline queued messages for peerId=${peerId}`);
    this.offlineQueues.delete(peerId);

    for (const msg of queue) {
      await this.sendMessage(peerId, msg);
    }
  }

  private handleEndpointDisconnected(endpointId: string): void {
    const session = this.sessionsByEndpoint.get(endpointId);
    if (session) {
      const peerId = session.peerId;
      logger.info('RealTransport', `[CONNECTION] Disconnecting session endpointId=${endpointId} peerId=${peerId}`);
      session.status = 'disconnected';

      secureMessagingService.invalidateSession(peerId);
      connectionManager.handlePeerDisconnected(peerId);

      const peer: NearbyPeer = {
        id: peerId,
        deviceId: endpointId,
        name: session.displayName,
        displayName: session.displayName,
        username: session.username,
        bio: 'LinkUp Peer',
        avatar: '',
        distanceMeters: 10,
        status: 'disconnected',
        signalStrength: 'weak',
        rssi: -95,
        lastSeen: Date.now(),
      };
      this.notifyPeerDiscovered(peer);
      this.sessionsByEndpoint.delete(endpointId);
      this.endpointByPeerId.delete(peerId);
    }
  }

  onPeerDiscovered(callback: (peer: NearbyPeer) => void): void {
    this.peerDiscoveredCallbacks.push(callback);
  }

  onPeerLost(callback: (peerId: string) => void): void {
    this.peerLostCallbacks.push(callback);
  }

  onMessageReceived(callback: (message: Message) => void): void {
    this.messageReceivedCallbacks.push(callback);
  }

  onDeliveryStatusUpdate(callback: (messageId: string, status: DeliveryStatus) => void): void {
    this.deliveryStatusCallbacks.push(callback);
  }

  onPayloadProgress(callback: (messageId: string, bytesTransferred: number, totalBytes: number) => void): void {
    this.payloadProgressCallbacks.push(callback);
  }

  private notifyPeerDiscovered(peer: NearbyPeer) {
    this.peerDiscoveredCallbacks.forEach((cb) => cb(peer));
  }

  private notifyMessageReceived(message: Message) {
    this.messageReceivedCallbacks.forEach((cb) => cb(message));
  }

  private notifyDeliveryStatus(messageId: string, status: DeliveryStatus) {
    this.deliveryStatusCallbacks.forEach((cb) => cb(messageId, status));
  }

  private notifyPayloadProgress(messageId: string, bytesTransferred: number, totalBytes: number) {
    this.payloadProgressCallbacks.forEach((cb) => cb(messageId, bytesTransferred, totalBytes));
  }

  async destroy(): Promise<void> {
    await this.stopDiscovery();
    if (this.eventEmitter) {
      this.eventEmitter.removeAllListeners('onPeerDiscovered');
      this.eventEmitter.removeAllListeners('onPeerLost');
      this.eventEmitter.removeAllListeners('onConnectionInitiated');
      this.eventEmitter.removeAllListeners('onConnectionResult');
      this.eventEmitter.removeAllListeners('onDisconnected');
      this.eventEmitter.removeAllListeners('onPayloadReceived');
      this.eventEmitter.removeAllListeners('onFilePayloadReceived');
      this.eventEmitter.removeAllListeners('onPayloadTransferUpdate');
    }
    this.sessionsByEndpoint.clear();
    this.endpointByPeerId.clear();
    this.peerDiscoveredCallbacks = [];
    this.peerLostCallbacks = [];
    this.messageReceivedCallbacks = [];
    this.deliveryStatusCallbacks = [];
    this.payloadProgressCallbacks = [];
    logger.info('RealTransport', '[CONNECTION] Real transport engine destroyed');
  }
}

export const realNearbyTransport = new RealNearbyTransport();
