import { MediaChunk, MEDIA_CHUNK_SIZE_BYTES } from '../protocol/mediaProtocol';
import mediaStorageService from './MediaStorageService';
import { logger } from '../../utils/logger';

class MediaChunkService {
  computeChecksum(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  }

  splitIntoChunks(transferId: string, fullData: string, chunkSize = MEDIA_CHUNK_SIZE_BYTES): MediaChunk[] {
    const totalBytes = fullData.length;
    const totalChunks = Math.ceil(totalBytes / chunkSize);
    const chunks: MediaChunk[] = [];

    for (let i = 0; i < totalChunks; i++) {
      const offset = i * chunkSize;
      const slice = fullData.slice(offset, offset + chunkSize);
      const checksum = this.computeChecksum(slice);

      chunks.push({
        transferId,
        chunkIndex: i,
        totalChunks,
        offset,
        sizeBytes: slice.length,
        checksum,
        encryptedPayload: slice,
      });
    }

    logger.info('MediaChunk', `Split file (${totalBytes} bytes) into ${totalChunks} chunks of size ${chunkSize}`);
    return chunks;
  }

  reassembleChunks(transferId: string, totalChunks: number): string | null {
    const tempMap = mediaStorageService.getTempChunks(transferId);
    if (!tempMap || tempMap.size < totalChunks) {
      logger.warn('MediaChunk', `Reassembly failed: missing chunks for ${transferId} (${tempMap?.size || 0}/${totalChunks})`);
      return null;
    }

    let assembled = '';
    for (let i = 0; i < totalChunks; i++) {
      const chunkData = tempMap.get(i);
      if (chunkData === undefined) {
        logger.error('MediaChunk', `Missing chunk index ${i} during reassembly for ${transferId}`);
        return null;
      }
      assembled += chunkData;
    }

    logger.info('MediaChunk', `Successfully reassembled ${totalChunks} chunks for ${transferId} (${assembled.length} bytes)`);
    return assembled;
  }
}

export const mediaChunkService = new MediaChunkService();
export default mediaChunkService;
