import { MessagingTransport } from '../transports/MessagingTransport';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import { NearbyPeer } from '../models/types';
import identityService from './IdentityService';
import { logger } from '../utils/logger';

class DiscoveryService {
  private transport: MessagingTransport;
  private isScanning: boolean = false;
  private discoveredPeers: Map<string, NearbyPeer> = new Map();

  constructor(transport?: MessagingTransport) {
    this.transport = transport || realNearbyTransport;
  }

  async startDiscovery(onPeerDiscovered: (peer: NearbyPeer) => void): Promise<void> {
    if (this.isScanning) return;
    this.isScanning = true;
    logger.info('DiscoveryService', 'Starting discovery service with RealNearbyTransport');

    const currentUser = identityService.getCurrentUser();
    const currentDeviceId = currentUser?.deviceId || 'usr_me';

    this.transport.onPeerDiscovered((peer) => {
      // Filter out current device
      if (peer.id === currentDeviceId || peer.deviceId === currentDeviceId) {
        return;
      }
      // Deduplicate peers by stable device ID
      this.discoveredPeers.set(peer.id, peer);
      onPeerDiscovered(peer);
    });

    await this.transport.startDiscovery();
  }

  async stopDiscovery(): Promise<void> {
    this.isScanning = false;
    this.discoveredPeers.clear();
    logger.info('DiscoveryService', 'Stopping discovery service');
    await this.transport.stopDiscovery();
  }

  async connectPeer(peerId: string): Promise<void> {
    await this.transport.connect(peerId);
  }

  async disconnectPeer(peerId: string): Promise<void> {
    this.discoveredPeers.delete(peerId);
    await this.transport.disconnect(peerId);
  }

  getDiscoveredPeers(): NearbyPeer[] {
    return Array.from(this.discoveredPeers.values());
  }

  getIsScanning(): boolean {
    return this.isScanning;
  }
}

export const discoveryService = new DiscoveryService();
export default discoveryService;
