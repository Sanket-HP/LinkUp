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
  updatePeer: (peer: NearbyPeer) => void;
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
      const filtered = state.nearbyPeers.filter(
        (p) => p.id !== peer.id && p.deviceId !== peer.deviceId && p.username !== peer.username
      );
      const updated = [peer, ...filtered];
      return { nearbyPeers: updated, peers: updated };
    });
  },

  removePeer: (peerId: string) => {
    set((state) => {
      const filtered = state.nearbyPeers.filter((p) => p.id !== peerId && p.deviceId !== peerId);
      return { nearbyPeers: filtered, peers: filtered };
    });
  },

  updatePeer: (updatedPeer: NearbyPeer) => {
    set((state) => {
      const index = state.nearbyPeers.findIndex(
        (p) => p.id === updatedPeer.id || (p.deviceId && p.deviceId === updatedPeer.deviceId)
      );
      let newPeers: NearbyPeer[];
      if (index >= 0) {
        newPeers = [...state.nearbyPeers];
        newPeers[index] = { ...newPeers[index], ...updatedPeer };
      } else {
        newPeers = [updatedPeer, ...state.nearbyPeers];
      }
      return { nearbyPeers: newPeers, peers: newPeers };
    });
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
    await discoveryService.startDiscovery((discoveredPeer) => {
      get().updatePeer(discoveredPeer);
    });
    get().setDiscoveryStatus('active');
    logger.info('Peers', 'Started real nearby peer scanner');
  },

  stopScanning: async () => {
    get().setDiscoveryStatus('idle');
    await discoveryService.stopDiscovery();
    logger.info('Peers', 'Stopped real nearby peer scanner');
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
