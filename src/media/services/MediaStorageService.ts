import { logger } from '../../utils/logger';
import localFileStorageService from '../../services/LocalFileStorageService';

class MediaStorageService {
  private tempStorage: Map<string, Map<number, string>> = new Map();
  private localStorage: Map<string, string> = new Map();

  sanitizeFilename(fileName: string): string {
    if (!fileName) return 'unnamed_file';
    // Remove path traversal vectors (../, ..\), null bytes, and unsafe chars
    const clean = fileName
      .replace(/(\.\.[\/\\])+/g, '')
      .replace(/[\0\x00-\x1F\x7F<>:"\/\\|?*]/g, '_')
      .trim();
    return clean || 'sanitized_file';
  }

  saveTempChunk(transferId: string, chunkIndex: number, data: string): void {
    if (!this.tempStorage.has(transferId)) {
      this.tempStorage.set(transferId, new Map());
    }
    this.tempStorage.get(transferId)!.set(chunkIndex, data);
    logger.info('MediaStorage', `Saved temp chunk ${chunkIndex} for transfer ${transferId}`);
  }

  getTempChunks(transferId: string): Map<number, string> | undefined {
    return this.tempStorage.get(transferId);
  }

  finalizeTransfer(transferId: string, mediaId: string, fullData: string): string {
    const cleanMediaId = this.sanitizeFilename(mediaId);
    const virtualUri = `/data/user/0/com.linkup.app/files/LinkUp/media/images/${cleanMediaId}`;
    this.localStorage.set(virtualUri, fullData);
    this.tempStorage.delete(transferId);
    localFileStorageService.registerFile(virtualUri, fullData.length);
    logger.info('MediaStorage', `Finalized media transfer ${transferId} -> ${virtualUri}`);
    return virtualUri;
  }

  getLocalMedia(virtualUri: string): string | undefined {
    return this.localStorage.get(virtualUri);
  }

  cleanTempFiles(transferId?: string): void {
    if (transferId) {
      this.tempStorage.delete(transferId);
    } else {
      this.tempStorage.clear();
    }
    logger.info('MediaStorage', 'Cleaned temporary media files');
  }
}

export const mediaStorageService = new MediaStorageService();
export default mediaStorageService;
