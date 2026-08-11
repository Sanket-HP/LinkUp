import { MessagingTransport } from '../transports/MessagingTransport';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import { NearbyPeer } from '../models/types';
import identityService from './IdentityService';
import { usePeerStore } from '../store/peerStore';
import { logger } from '../utils/logger';

export const PEER_STALE_TIMEOUT_MS = 30_000; // 30 seconds stale timeout
const STALE_CHECK_INTERVAL_MS = 10_000; // Check for stale peers every 10 seconds

class DiscoveryService {
  private transport: MessagingTransport;
  private isScanning: boolean = false;
  private discoveredPeers: Map<string, NearbyPeer> = new Map();
  private staleTimer: ReturnType<typeof setInterval> | null = null;

  constructor(transport?: MessagingTransport) {
    this.transport = transport || realNearbyTransport;
  }

  async startDiscovery(
    onPeerDiscovered: (peer: NearbyPeer) => void,
    onPeerLost?: (endpointId: string) => void
  ): Promise<void> {
    if (this.isScanning) return;
    this.isScanning = true;
    logger.info('DiscoveryService', '[PeerDiscovery] Starting discovery service with RealNearbyTransport');

    const currentUser = identityService.getCurrentUser();
    const currentDeviceId = currentUser?.deviceId || 'usr_me';

    // 1. Listen for discovered peers
    this.transport.onPeerDiscovered((peer) => {
      // Filter out self
      if (peer.id === currentDeviceId || peer.deviceId === currentDeviceId) {
        return;
      }

      const now = Date.now();
      const peerKey = peer.userId || peer.id;
      const existing = this.discoveredPeers.get(peerKey);

      const updatedPeer: NearbyPeer = {
        ...peer,
        endpointId: peer.endpointId || peer.id,
        userId: peerKey,
        lastSeen: now,
        discoveredAt: existing?.discoveredAt || now,
        updatedAt: now,
      };

      if (existing) {
        logger.info('DiscoveryService', `[PeerDiscovery] updated userId=${peerKey} lastSeen=${now}`);
      } else {
        logger.info('DiscoveryService', `[PeerDiscovery] discovered userId=${peerKey} endpointId=${updatedPeer.endpointId}`);
      }

      this.discoveredPeers.set(peerKey, updatedPeer);
      onPeerDiscovered(updatedPeer);
    });

    // 2. Listen for lost endpoints
    if (this.transport.onPeerLost) {
      this.transport.onPeerLost((endpointId) => {
        logger.info('DiscoveryService', `[PeerDiscovery] endpoint lost endpointId=${endpointId}`);

        for (const [key, peer] of Array.from(this.discoveredPeers.entries())) {
          if (peer.endpointId === endpointId || peer.id === endpointId || peer.deviceId === endpointId) {
            this.discoveredPeers.delete(key);
          }
        }

        usePeerStore.getState().removePeerByEndpoint(endpointId);
        if (onPeerLost) {
          onPeerLost(endpointId);
        }
      });
    }

    // 3. Start periodic stale peer cleanup timer (single timer)
    this.startStaleCleanupTimer();

    await this.transport.startDiscovery();
  }

  private startStaleCleanupTimer(): void {
    if (this.staleTimer) {
      clearInterval(this.staleTimer);
    }

    this.staleTimer = setInterval(() => {
      const now = Date.now();
      for (const [key, peer] of Array.from(this.discoveredPeers.entries())) {
        if (now - peer.lastSeen > PEER_STALE_TIMEOUT_MS) {
          logger.info(
            'DiscoveryService',
            `[PeerDiscovery] removed stale peer userId=${peer.userId || peer.id} (last seen ${Math.round((now - peer.lastSeen) / 1000)}s ago)`
          );
          this.discoveredPeers.delete(key);
          usePeerStore.getState().removePeer(peer.id);
          if (peer.endpointId) {
            usePeerStore.getState().removePeerByEndpoint(peer.endpointId);
          }
        }
      }
    }, STALE_CHECK_INTERVAL_MS);
  }

  async stopDiscovery(): Promise<void> {
    this.isScanning = false;

    if (this.staleTimer) {
      clearInterval(this.staleTimer);
      this.staleTimer = null;
    }

    this.discoveredPeers.clear();
    usePeerStore.getState().clearPeers();

    logger.info('DiscoveryService', '[PeerDiscovery] Stopped discovery service and cleared stale discovery state');
    await this.transport.stopDiscovery();
  }

  async connectPeer(peerId: string): Promise<void> {
    await this.transport.connect(peerId);
  }

  async disconnectPeer(peerId: string): Promise<void> {
    this.discoveredPeers.delete(peerId);
    usePeerStore.getState().removePeer(peerId);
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
