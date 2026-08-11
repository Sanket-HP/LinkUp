import storageService from '../../services/StorageService';
import { logger } from '../../utils/logger';

export type MediaTransferStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'transferring'
  | 'paused'
  | 'waiting'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface MediaTransferState {
  transferId: string;
  messageId: string;
  peerId: string;
  type: 'image' | 'file' | 'voice';
  fileName: string;
  mimeType: string;
  totalBytes: number;
  transferredBytes: number;
  completedChunks: number;
  totalChunks: number;
  status: MediaTransferStatus;
  isOutgoing: boolean;
  createdAt: number;
  updatedAt: number;
}

class MediaQueueService {
  private transfers: Map<string, MediaTransferState> = new Map();

  async registerTransfer(state: MediaTransferState): Promise<void> {
    this.transfers.set(state.transferId, state);
    logger.info('MediaQueue', `Registered media transfer ${state.transferId} (${state.fileName}, ${state.totalBytes} bytes)`);
  }

  updateProgress(transferId: string, completedChunkIndex: number, chunkSize: number): MediaTransferState | null {
    const state = this.transfers.get(transferId);
    if (!state) return null;

    const completedCount = completedChunkIndex + 1;
    const bytes = Math.min(state.totalBytes, completedCount * chunkSize);

    state.completedChunks = completedCount;
    state.transferredBytes = bytes;
    state.status = completedCount >= state.totalChunks ? 'completed' : 'transferring';
    state.updatedAt = Date.now();

    this.transfers.set(transferId, state);
    return state;
  }

  updateStatus(transferId: string, status: MediaTransferStatus): void {
    const state = this.transfers.get(transferId);
    if (state) {
      state.status = status;
      state.updatedAt = Date.now();
      this.transfers.set(transferId, state);
      logger.info('MediaQueue', `Updated transfer ${transferId} status -> ${status}`);
    }
  }

  getTransfer(transferId: string): MediaTransferState | undefined {
    return this.transfers.get(transferId);
  }

  getProgressPercentage(transferId: string): number {
    const state = this.transfers.get(transferId);
    if (!state || state.totalBytes === 0) return 0;
    return Math.min(100, Math.round((state.transferredBytes / state.totalBytes) * 100));
  }

  getAllTransfers(): MediaTransferState[] {
    return Array.from(this.transfers.values());
  }
}

export const mediaQueueService = new MediaQueueService();
export default mediaQueueService;
