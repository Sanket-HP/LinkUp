import { create } from 'zustand';
import { NearbyPeer, ConnectionStatus } from '../models/types';
import discoveryService from '../services/DiscoveryService';
import { logger } from '../utils/logger';

interface PeerState {
  nearbyPeers: NearbyPeer[];
  peers: NearbyPeer[];
  discoveryStatus: 'idle' | 'scanning' | 'active' | 'error';
  connectionStatus: ConnectionStatus;
  isScanning: boolean;
  selectedPeer: NearbyPeer | null;
  searchQuery: string;

  setPeers: (peers: NearbyPeer[]) => void;
  addPeer: (peer: NearbyPeer) => void;
  removePeer: (peerId: string) => void;
  removePeerByEndpoint: (endpointId: string) => void;
  updatePeer: (peer: NearbyPeer) => void;
  clearPeers: () => void;
  getPeer: (peerId: string) => NearbyPeer | undefined;
  setDiscoveryStatus: (status: 'idle' | 'scanning' | 'active' | 'error') => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  startScanning: () => Promise<void>;
  stopScanning: () => Promise<void>;
  setSelectedPeer: (peer: NearbyPeer | null) => void;
  setSearchQuery: (query: string) => void;
  connectPeer: (peerId: string) => Promise<void>;
  disconnectPeer: (peerId: string) => Promise<void>;
}

export const usePeerStore = create<PeerState>((set, get) => ({
  nearbyPeers: [],
  peers: [],
  discoveryStatus: 'idle',
  connectionStatus: 'disconnected',
  isScanning: false,
  selectedPeer: null,
  searchQuery: '',

  setPeers: (peers: NearbyPeer[]) => {
    set({ nearbyPeers: peers, peers });
  },

  addPeer: (peer: NearbyPeer) => {
    set((state) => {
      const now = Date.now();
      const newPeer: NearbyPeer = {
        ...peer,
        lastSeen: peer.lastSeen || now,
        discoveredAt: peer.discoveredAt || now,
        updatedAt: now,
      };

      const filtered = state.nearbyPeers.filter(
        (p) =>
          p.id !== newPeer.id &&
          p.deviceId !== newPeer.deviceId &&
          (!newPeer.endpointId || p.endpointId !== newPeer.endpointId) &&
          (!newPeer.userId || p.userId !== newPeer.userId)
      );

      const updated = [newPeer, ...filtered];
      logger.info('PeerStore', `[PeerDiscovery] added userId=${newPeer.userId || newPeer.id} endpointId=${newPeer.endpointId || newPeer.id}`);
      return { nearbyPeers: updated, peers: updated };
    });
  },

  removePeer: (peerId: string) => {
    set((state) => {
      const filtered = state.nearbyPeers.filter(
        (p) =>
          p.id !== peerId &&
          p.deviceId !== peerId &&
          p.endpointId !== peerId &&
          p.userId !== peerId
      );
      logger.info('PeerStore', `[PeerDiscovery] removed peer ${peerId}`);
      return { nearbyPeers: filtered, peers: filtered };
    });
  },

  removePeerByEndpoint: (endpointId: string) => {
    set((state) => {
      const filtered = state.nearbyPeers.filter(
        (p) => p.endpointId !== endpointId && p.id !== endpointId && p.deviceId !== endpointId
      );
      logger.info('PeerStore', `[PeerDiscovery] removed peer by endpointId=${endpointId}`);
      return { nearbyPeers: filtered, peers: filtered };
    });
  },

  updatePeer: (updatedPeer: NearbyPeer) => {
    set((state) => {
      const now = Date.now();
      const index = state.nearbyPeers.findIndex(
        (p) =>
          p.id === updatedPeer.id ||
          (p.deviceId && p.deviceId === updatedPeer.deviceId) ||
          (updatedPeer.endpointId && p.endpointId === updatedPeer.endpointId) ||
          (updatedPeer.userId && p.userId === updatedPeer.userId)
      );

      let newPeers: NearbyPeer[];
      if (index >= 0) {
        newPeers = [...state.nearbyPeers];
        const existing = newPeers[index];
        newPeers[index] = {
          ...existing,
          ...updatedPeer,
          lastSeen: now,
          updatedAt: now,
        };
        logger.info('PeerStore', `[PeerDiscovery] updated userId=${updatedPeer.userId || updatedPeer.id} lastSeen=${now}`);
      } else {
        const fresh: NearbyPeer = {
          ...updatedPeer,
          lastSeen: now,
          discoveredAt: now,
          updatedAt: now,
        };
        newPeers = [fresh, ...state.nearbyPeers];
        logger.info('PeerStore', `[PeerDiscovery] discovered userId=${fresh.userId || fresh.id} endpointId=${fresh.endpointId || fresh.id}`);
      }
      return { nearbyPeers: newPeers, peers: newPeers };
    });
  },

  clearPeers: () => {
    set({ nearbyPeers: [], peers: [], selectedPeer: null });
    logger.info('PeerStore', '[PeerDiscovery] cleared all peer entries');
  },

  getPeer: (peerId: string) => {
    return get().nearbyPeers.find(
      (p) => p.id === peerId || p.deviceId === peerId || p.endpointId === peerId || p.userId === peerId
    );
  },

  setDiscoveryStatus: (status) => {
    set({
      discoveryStatus: status,
      isScanning: status === 'scanning' || status === 'active',
    });
  },

  setConnectionStatus: (status) => {
    set({ connectionStatus: status });
  },

  startScanning: async () => {
    get().setDiscoveryStatus('scanning');
    await discoveryService.startDiscovery(
      (discoveredPeer) => {
        get().updatePeer(discoveredPeer);
      },
      (lostEndpointId) => {
        get().removePeerByEndpoint(lostEndpointId);
      }
    );
    get().setDiscoveryStatus('active');
    logger.info('PeerStore', '[PeerDiscovery] Started real nearby peer discovery lifecycle');
  },

  stopScanning: async () => {
    get().setDiscoveryStatus('idle');
    await discoveryService.stopDiscovery();
    logger.info('PeerStore', '[PeerDiscovery] Stopped real nearby peer discovery lifecycle');
  },

  setSelectedPeer: (peer) => {
    set({ selectedPeer: peer });
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
  },

  connectPeer: async (peerId: string) => {
    get().setConnectionStatus('connecting');
    await discoveryService.connectPeer(peerId);
    get().setConnectionStatus('connected');
  },

  disconnectPeer: async (peerId: string) => {
    await discoveryService.disconnectPeer(peerId);
    get().setConnectionStatus('disconnected');
  },
}));
