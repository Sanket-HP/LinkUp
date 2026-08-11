import { MessagingTransport } from './MessagingTransport';
import { NearbyPeer, Message, DeliveryStatus } from '../models/types';
import { INITIAL_MOCK_PEERS } from '../utils/mockData';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

export class MockMessagingTransport implements MessagingTransport {
  private peerDiscoveredCallbacks: ((peer: NearbyPeer) => void)[] = [];
  private peerLostCallbacks: ((peerId: string) => void)[] = [];
  private messageReceivedCallbacks: ((message: Message) => void)[] = [];
  private deliveryStatusCallbacks: ((messageId: string, status: DeliveryStatus) => void)[] = [];

  private isDiscovering: boolean = false;
  private discoveryInterval: ReturnType<typeof setInterval> | null = null;
  private activePeers: Map<string, NearbyPeer> = new Map();

  constructor() {
    INITIAL_MOCK_PEERS.forEach((peer) => {
      this.activePeers.set(peer.id, { ...peer });
    });
  }

  async initialize(): Promise<void> {
    logger.info('MockTransport', 'Initialized mock transport engine');
  }

  async startDiscovery(): Promise<void> {
    if (this.isDiscovering) return;
    this.isDiscovering = true;
    logger.info('MockTransport', 'Started peer discovery');

    // Emit initial peers immediately
    this.activePeers.forEach((peer) => {
      this.notifyPeerDiscovered(peer);
    });

    // Periodically update distances / signal strength to simulate real movement
    this.discoveryInterval = setInterval(() => {
      this.activePeers.forEach((peer) => {
        // Random slight fluctuation in distance (+- 2m)
        const distanceDelta = Math.floor(Math.random() * 5) - 2;
        const newDistance = Math.max(3, peer.distanceMeters + distanceDelta);
        const updatedPeer: NearbyPeer = {
          ...peer,
          distanceMeters: newDistance,
          lastSeen: Date.now(),
        };
        this.activePeers.set(peer.id, updatedPeer);
        this.notifyPeerDiscovered(updatedPeer);
      });
    }, 8000);
  }

  async stopDiscovery(): Promise<void> {
    this.isDiscovering = false;
    if (this.discoveryInterval) {
      clearInterval(this.discoveryInterval);
      this.discoveryInterval = null;
    }
    logger.info('MockTransport', 'Stopped peer discovery');
  }

  async connect(peerId: string): Promise<void> {
    const peer = this.activePeers.get(peerId);
    if (!peer) return;

    logger.info('MockTransport', `Connecting to peer: ${peer.name}`);
    const connectingPeer: NearbyPeer = { ...peer, status: 'connecting' };
    this.activePeers.set(peerId, connectingPeer);
    this.notifyPeerDiscovered(connectingPeer);

    setTimeout(() => {
      const connectedPeer: NearbyPeer = { ...connectingPeer, status: 'connected' };
      this.activePeers.set(peerId, connectedPeer);
      this.notifyPeerDiscovered(connectedPeer);
      logger.info('MockTransport', `Connected to peer: ${peer.name}`);
    }, 1500);
  }

  async disconnect(peerId: string): Promise<void> {
    const peer = this.activePeers.get(peerId);
    if (!peer) return;

    const disconnectedPeer: NearbyPeer = { ...peer, status: 'disconnected' };
    this.activePeers.set(peerId, disconnectedPeer);
    this.notifyPeerDiscovered(disconnectedPeer);
    logger.info('MockTransport', `Disconnected from peer: ${peer.name}`);
  }

  async sendMessage(peerId: string, message: Message): Promise<void> {
    logger.info('MockTransport', `Sending message to ${peerId}: "${message.content}"`);

    // Step 1: Sent (500ms)
    setTimeout(() => {
      this.notifyDeliveryStatus(message.id, 'sent');
    }, 500);

    // Step 2: Delivered (1200ms)
    setTimeout(() => {
      this.notifyDeliveryStatus(message.id, 'delivered');
    }, 1200);

    // Step 3: Read (2500ms)
    setTimeout(() => {
      this.notifyDeliveryStatus(message.id, 'read');
    }, 2500);

    // Step 4: Simulate mock auto-reply from peer after 3500ms
    const peer = this.activePeers.get(peerId);
    if (peer) {
      setTimeout(() => {
        this.triggerMockReply(peer, message);
      }, 3800);
    }
  }

  private triggerMockReply(peer: NearbyPeer, originalMsg: Message): void {
    const msgText = originalMsg.content || originalMsg.text || '';
    const replies = [
      `Hey! Received "${msgText.slice(0, 20)}...". LinkUp offline mesh works great!`,
      `Connected via local transport. Signal is currently ${peer.signalStrength}.`,
      `Awesome! Got your message without any internet connection.`,
      `Tested local peer delivery. Distance: ${peer.distanceMeters}m away!`,
    ];
    const randomReply = replies[Math.floor(Math.random() * replies.length)];

    const replyMsg: Message = {
      id: generateId('msg'),
      conversationId: originalMsg.conversationId,
      senderId: peer.id,
      recipientId: originalMsg.senderId,
      content: randomReply,
      timestamp: Date.now(),
      type: 'text',
      status: 'delivered',
      isOutgoing: false,
    };

    logger.info('MockTransport', `Received reply from ${peer.name}: "${randomReply}"`);
    this.notifyMessageReceived(replyMsg);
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

  private notifyPeerDiscovered(peer: NearbyPeer) {
    this.peerDiscoveredCallbacks.forEach((cb) => cb(peer));
  }

  private notifyMessageReceived(message: Message) {
    this.messageReceivedCallbacks.forEach((cb) => cb(message));
  }

  private notifyDeliveryStatus(messageId: string, status: DeliveryStatus) {
    this.deliveryStatusCallbacks.forEach((cb) => cb(messageId, status));
  }

  async destroy(): Promise<void> {
    await this.stopDiscovery();
    this.peerDiscoveredCallbacks = [];
    this.peerLostCallbacks = [];
    this.messageReceivedCallbacks = [];
    this.deliveryStatusCallbacks = [];
    logger.info('MockTransport', 'Transport destroyed');
  }
}

export const mockMessagingTransport = new MockMessagingTransport();
