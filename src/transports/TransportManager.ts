import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import { NearbyPeer, Message, DeliveryStatus } from '../models/types';
import { logger } from '../utils/logger';

const { LinkUpNearbyModule } = NativeModules;

export type ConnectionState =
  | 'DISCONNECTED'
  | 'DISCOVERING'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'AUTHENTICATING'
  | 'SECURED'
  | 'READY';

export type BandwidthQuality = 'unknown' | 'low' | 'medium' | 'high';

export interface DiagnosticsStats {
  transportName: string;
  connectedPeersCount: number;
  connectionState: ConnectionState;
  bandwidthQuality: BandwidthQuality;
  bytesSent: number;
  bytesReceived: number;
  messagesQueued: number;
  messagesDelivered: number;
  activeTransfersCount: number;
  transferSpeedBytesPerSec: number;
  packetFailuresCount: number;
  reconnectCount: number;
  callQuality: string;
  audioState: string;
  videoState: string;
}

class TransportManager {
  private eventEmitter: NativeEventEmitter | null = null;
  private state: ConnectionState = 'DISCONNECTED';
  private bandwidth: BandwidthQuality = 'unknown';

  private bytesSent: number = 0;
  private bytesReceived: number = 0;
  private messagesQueued: number = 0;
  private messagesDelivered: number = 0;
  private packetFailures: number = 0;
  private reconnectCount: number = 0;

  private endpointToUserMap: Map<string, string> = new Map();
  private userToEndpointMap: Map<string, string> = new Map();

  private connectionStateListeners: Set<(state: ConnectionState) => void> = new Set();
  private peerDiscoveredListeners: Set<(peer: NearbyPeer) => void> = new Set();
  private peerLostListeners: Set<(endpointId: string) => void> = new Set();
  private payloadReceivedListeners: Set<(endpointId: string, payload: string) => void> = new Set();
  private payloadProgressListeners: Set<(payloadId: number, bytesTransferred: number, totalBytes: number) => void> = new Set();

  constructor() {
    if (Platform.OS === 'android' && LinkUpNearbyModule) {
      try {
        if (typeof LinkUpNearbyModule.addListener === 'function') {
          this.eventEmitter = new NativeEventEmitter(LinkUpNearbyModule);
          this.setupListeners();
        }
      } catch (e) {
        logger.error('TransportManager', 'Failed to initialize NativeEventEmitter', e);
      }
    }
  }

  private setupListeners() {
    if (!this.eventEmitter) return;

    this.eventEmitter.addListener('onPeerDiscovered', (event: { endpointId: string; endpointName: string }) => {
      logger.info('TransportManager', `[DISCOVERY] Peer discovered: endpoint=${event.endpointId} name=${event.endpointName}`);
      const peer: NearbyPeer = {
        id: event.endpointId,
        deviceId: event.endpointId,
        name: event.endpointName || 'Nearby LinkUp Device',
        username: '@nearby',
        bio: 'LinkUp Node',
        avatar: '',
        distanceMeters: 5,
        status: 'nearby',
        signalStrength: 'good',
        rssi: -60,
        lastSeen: Date.now(),
      };
      this.peerDiscoveredListeners.forEach((cb) => cb(peer));
    });

    this.eventEmitter.addListener('onPeerLost', (event: { endpointId: string }) => {
      logger.info('TransportManager', `[DISCOVERY] Peer lost: endpoint=${event.endpointId}`);
      this.peerLostListeners.forEach((cb) => cb(event.endpointId));
    });

    this.eventEmitter.addListener('onConnectionInitiated', (event: { endpointId: string; endpointName: string; isIncoming: boolean }) => {
      logger.info('TransportManager', `[CONNECTION] Connection initiated with endpoint=${event.endpointId}`);
      this.setConnectionState('CONNECTING');
    });

    this.eventEmitter.addListener('onConnectionResult', (event: { endpointId: string; status: string }) => {
      if (event.status === 'SUCCESS') {
        logger.info('TransportManager', `[CONNECTION] Connection SUCCESS with endpoint=${event.endpointId}`);
        this.setConnectionState('CONNECTED');
      } else {
        logger.warn('TransportManager', `[CONNECTION] Connection REJECTED/FAILED with endpoint=${event.endpointId}`);
        this.packetFailures++;
        this.setConnectionState('DISCONNECTED');
      }
    });

    this.eventEmitter.addListener('onDisconnected', (event: { endpointId: string }) => {
      logger.info('TransportManager', `[CONNECTION] Disconnected from endpoint=${event.endpointId}`);
      this.unbindPeerIdentity(event.endpointId);
      this.setConnectionState('DISCONNECTED');
    });

    this.eventEmitter.addListener('onPayloadReceived', (event: { endpointId: string; payload: string; payloadId: number; type: string }) => {
      this.bytesReceived += (event.payload ? event.payload.length : 0);
      logger.info('TransportManager', `[MESSAGE] Received payload from endpoint=${event.endpointId} size=${event.payload?.length || 0}`);
      this.payloadReceivedListeners.forEach((cb) => cb(event.endpointId, event.payload));
    });

    this.eventEmitter.addListener('onPayloadTransferUpdate', (event: { endpointId: string; payloadId: number; bytesTransferred: number; totalBytes: number; status: string }) => {
      this.payloadProgressListeners.forEach((cb) => cb(event.payloadId, event.bytesTransferred, event.totalBytes));
      if (event.status === 'FAILURE') {
        this.packetFailures++;
      }
    });
  }

  // --- Identity Binding Methods ---
  bindPeerIdentity(userId: string, endpointId: string) {
    this.endpointToUserMap.set(endpointId, userId);
    this.userToEndpointMap.set(userId, endpointId);
    logger.info('TransportManager', `[IDENTITY] Bound userId=${userId} <-> endpointId=${endpointId}`);
  }

  unbindPeerIdentity(endpointId: string) {
    const userId = this.endpointToUserMap.get(endpointId);
    if (userId) {
      this.userToEndpointMap.delete(userId);
      this.endpointToUserMap.delete(endpointId);
      logger.info('TransportManager', `[IDENTITY] Unbound userId=${userId} <-> endpointId=${endpointId}`);
    }
  }

  getEndpointIdForUser(userId: string): string | undefined {
    return this.userToEndpointMap.get(userId);
  }

  getUserIdForEndpoint(endpointId: string): string | undefined {
    return this.endpointToUserMap.get(endpointId);
  }

  // --- Discovery APIs ---
  async startDiscovery(serviceId: string): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      this.setConnectionState('DISCOVERING');
      return await LinkUpNearbyModule.startDiscovery(serviceId);
    } catch (e) {
      logger.error('TransportManager', 'startDiscovery failed', e);
      this.setConnectionState('DISCONNECTED');
      return false;
    }
  }

  async stopDiscovery(): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      return await LinkUpNearbyModule.stopDiscovery();
    } catch (e) {
      return false;
    }
  }

  async startAdvertising(displayName: string, serviceId: string): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      return await LinkUpNearbyModule.startAdvertising(displayName, serviceId);
    } catch (e) {
      logger.error('TransportManager', 'startAdvertising failed', e);
      return false;
    }
  }

  async stopAdvertising(): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      return await LinkUpNearbyModule.stopAdvertising();
    } catch (e) {
      return false;
    }
  }

  // --- Connection APIs ---
  async requestConnection(endpointId: string, displayName: string): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      this.setConnectionState('CONNECTING');
      return await LinkUpNearbyModule.requestConnection(endpointId, displayName);
    } catch (e) {
      logger.error('TransportManager', 'requestConnection failed', e);
      this.setConnectionState('DISCONNECTED');
      return false;
    }
  }

  async acceptConnection(endpointId: string): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      return await LinkUpNearbyModule.acceptConnection(endpointId);
    } catch (e) {
      return false;
    }
  }

  async rejectConnection(endpointId: string): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      return await LinkUpNearbyModule.rejectConnection(endpointId);
    } catch (e) {
      return false;
    }
  }

  async disconnect(endpointId: string): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return false;
    try {
      this.unbindPeerIdentity(endpointId);
      const res = await LinkUpNearbyModule.disconnect(endpointId);
      this.setConnectionState('DISCONNECTED');
      return res;
    } catch (e) {
      return false;
    }
  }

  // --- Messaging APIs ---
  async sendBytes(endpointId: string, payloadString: string): Promise<number> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return -1;
    try {
      const payloadId = await LinkUpNearbyModule.sendBytes(endpointId, payloadString);
      this.bytesSent += payloadString.length;
      return payloadId;
    } catch (e) {
      this.packetFailures++;
      logger.error('TransportManager', `sendBytes failed to endpoint ${endpointId}`, e);
      throw e;
    }
  }

  async sendFile(endpointId: string, filePath: string): Promise<number> {
    if (Platform.OS !== 'android' || !LinkUpNearbyModule) return -1;
    try {
      return await LinkUpNearbyModule.sendFile(endpointId, filePath);
    } catch (e) {
      this.packetFailures++;
      logger.error('TransportManager', `sendFile failed to endpoint ${endpointId}`, e);
      throw e;
    }
  }

  // --- State & Diagnostics ---
  setConnectionState(newState: ConnectionState) {
    if (this.state !== newState) {
      logger.info('TransportManager', `[STATE] Connection state change: ${this.state} -> ${newState}`);
      this.state = newState;
      this.connectionStateListeners.forEach((cb) => cb(newState));
    }
  }

  getConnectionState(): ConnectionState {
    return this.state;
  }

  setBandwidthQuality(quality: BandwidthQuality) {
    this.bandwidth = quality;
  }

  getBandwidthQuality(): BandwidthQuality {
    return this.bandwidth;
  }

  incrementMessagesQueued() {
    this.messagesQueued++;
  }

  decrementMessagesQueued() {
    if (this.messagesQueued > 0) this.messagesQueued--;
  }

  incrementMessagesDelivered() {
    this.messagesDelivered++;
  }

  incrementReconnectCount() {
    this.reconnectCount++;
  }

  getDiagnosticsStats(): DiagnosticsStats {
    return {
      transportName: 'Android Nearby Connections (P2P Cluster)',
      connectedPeersCount: this.userToEndpointMap.size,
      connectionState: this.state,
      bandwidthQuality: this.bandwidth,
      bytesSent: this.bytesSent,
      bytesReceived: this.bytesReceived,
      messagesQueued: this.messagesQueued,
      messagesDelivered: this.messagesDelivered,
      activeTransfersCount: 0,
      transferSpeedBytesPerSec: 0,
      packetFailuresCount: this.packetFailures,
      reconnectCount: this.reconnectCount,
      callQuality: 'Good (PCM/Native)',
      audioState: 'Available',
      videoState: 'Available',
    };
  }

  // --- Listeners Management ---
  onConnectionStateChanged(callback: (state: ConnectionState) => void) {
    this.connectionStateListeners.add(callback);
    return () => this.connectionStateListeners.delete(callback);
  }

  onPeerDiscovered(callback: (peer: NearbyPeer) => void) {
    this.peerDiscoveredListeners.add(callback);
    return () => this.peerDiscoveredListeners.delete(callback);
  }

  onPeerLost(callback: (endpointId: string) => void) {
    this.peerLostListeners.add(callback);
    return () => this.peerLostListeners.delete(callback);
  }

  onPayloadReceived(callback: (endpointId: string, payload: string) => void) {
    this.payloadReceivedListeners.add(callback);
    return () => this.payloadReceivedListeners.delete(callback);
  }

  onPayloadProgress(callback: (payloadId: number, bytesTransferred: number, totalBytes: number) => void) {
    this.payloadProgressListeners.add(callback);
    return () => this.payloadProgressListeners.delete(callback);
  }
}

export const transportManager = new TransportManager();
export default transportManager;
