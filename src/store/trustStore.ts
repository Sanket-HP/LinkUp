import { create } from 'zustand';
import trustService from '../services/TrustService';
import { TrustLevel, TrustRecord } from '../models/trustTypes';

interface TrustState {
  records: TrustRecord[];
  isLoaded: boolean;

  loadTrustRecords: () => Promise<void>;
  setTrustLevel: (userId: string, displayName: string, publicKey: string, level: TrustLevel) => Promise<void>;
  getTrustLevel: (userId: string) => TrustLevel;
  getVerificationCode: (myPubKey: string, peerPubKey?: string) => string;
}

export const useTrustStore = create<TrustState>((set, get) => ({
  records: [],
  isLoaded: false,

  loadTrustRecords: async () => {
    const loaded = await trustService.loadTrustRecords();
    set({ records: loaded, isLoaded: true });
  },

  setTrustLevel: async (userId, displayName, publicKey, level) => {
    if (level === 'UNKNOWN') return;
    await trustService.setTrustLevel(userId, displayName, publicKey, level);
    const updated = await trustService.getAllRecords();
    set({ records: updated });
  },

  getTrustLevel: (userId: string) => {
    return trustService.getTrustLevel(userId);
  },

  getVerificationCode: (myPubKey: string, peerPubKey?: string) => {
    return trustService.computeVerificationCode(myPubKey, peerPubKey);
  },
}));
