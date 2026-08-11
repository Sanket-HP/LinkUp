import { MessagingTransport } from '../transports/MessagingTransport';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import { mockMessagingTransport } from '../transports/MockMessagingTransport';
import { NearbyPeer } from '../models/types';
import { logger } from '../utils/logger';

class DiscoveryService {
  private transport: MessagingTransport;
  private isScanning: boolean = false;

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

  async startDiscovery(onPeerDiscovered: (peer: NearbyPeer) => void): Promise<void> {
    if (this.isScanning) return;
    this.isScanning = true;
    logger.info('DiscoveryService', 'Starting discovery service with real nearby transport');

    this.transport.onPeerDiscovered(onPeerDiscovered);
    await this.transport.startDiscovery();
  }

  async stopDiscovery(): Promise<void> {
    this.isScanning = false;
    logger.info('DiscoveryService', 'Stopping discovery service');
    await this.transport.stopDiscovery();
  }

  async connectPeer(peerId: string): Promise<void> {
    await this.transport.connect(peerId);
  }

  async disconnectPeer(peerId: string): Promise<void> {
    await this.transport.disconnect(peerId);
  }

  getIsScanning(): boolean {
    return this.isScanning;
  }
}

export const discoveryService = new DiscoveryService();
export default discoveryService;
