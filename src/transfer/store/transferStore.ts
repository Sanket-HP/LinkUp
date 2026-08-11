import { create } from 'zustand';

export interface NativeTransferSession {
  transferId: string;
  fileId: string;
  peerId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  localFilePath: string;
  chunkSize: number;
  totalChunks: number;
  completedChunks: number;
  bytesTransferred: number;
  currentChunkIndex: number;
  sha256Hash: string;
  isOutgoing: boolean;
  status:
    | 'IDLE'
    | 'WAITING_ACCEPT'
    | 'PREPARING'
    | 'TRANSFERRING'
    | 'PAUSED'
    | 'VERIFYING'
    | 'COMPLETED'
    | 'FAILED'
    | 'CANCELLED';
  transport: 'WIFI_DIRECT' | 'LOCAL_SOCKET' | 'NEARBY_CONNECTIONS' | 'BLUETOOTH';
  speedBytesPerSec: number;
  etaSeconds: number;
  progressPercent: number;
  createdAt: number;
  updatedAt: number;
  errorMessage?: string;
}

interface TransferStoreState {
  transfers: Record<string, NativeTransferSession>;
  setTransfers: (list: NativeTransferSession[]) => void;
  addTransfer: (session: NativeTransferSession) => void;
  updateTransfer: (session: NativeTransferSession) => void;
  removeTransfer: (transferId: string) => void;
}

export const useTransferStore = create<TransferStoreState>((set) => ({
  transfers: {},

  setTransfers: (list) => {
    const map: Record<string, NativeTransferSession> = {};
    list.forEach((s) => {
      map[s.transferId] = s;
    });
    set({ transfers: map });
  },

  addTransfer: (session) => {
    set((state) => ({
      transfers: { ...state.transfers, [session.transferId]: session },
    }));
  },

  updateTransfer: (session) => {
    set((state) => ({
      transfers: { ...state.transfers, [session.transferId]: session },
    }));
  },

  removeTransfer: (transferId) => {
    set((state) => {
      const updated = { ...state.transfers };
      delete updated[transferId];
      return { transfers: updated };
    });
  },
}));
