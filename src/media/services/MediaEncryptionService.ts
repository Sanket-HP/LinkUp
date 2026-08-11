import cryptoService from '../../services/CryptoService';
import secureMessagingService from '../../services/SecureMessagingService';
import { MediaChunk } from '../protocol/mediaProtocol';
import { logger } from '../../utils/logger';

export interface EncryptedMediaChunk {
  transferId: string;
  chunkIndex: number;
  totalChunks: number;
  sizeBytes: number;
  checksum: string;
  ciphertext: string;
  nonce: string;
  tag: string;
}

class MediaEncryptionService {
  encryptChunk(recipientId: string, chunk: MediaChunk): EncryptedMediaChunk | null {
    const session = secureMessagingService.getSession(recipientId);
    if (!session || !session.sessionKey) {
      logger.error('MediaEncryption', `Cannot encrypt chunk: No active secure session for peer ${recipientId}`);
      return null;
    }

    const encrypted = cryptoService.encryptPayloadSync(session.sessionKey, chunk.encryptedPayload);

    return {
      transferId: chunk.transferId,
      chunkIndex: chunk.chunkIndex,
      totalChunks: chunk.totalChunks,
      sizeBytes: chunk.sizeBytes,
      checksum: chunk.checksum,
      ciphertext: encrypted.ciphertext,
      nonce: encrypted.nonce,
      tag: encrypted.tag,
    };
  }

  decryptChunk(senderId: string, encryptedChunk: EncryptedMediaChunk): string | null {
    const session = secureMessagingService.getSession(senderId);
    if (!session || !session.sessionKey) {
      logger.error('MediaEncryption', `Cannot decrypt chunk: No active secure session for peer ${senderId}`);
      return null;
    }

    const decrypted = cryptoService.decryptPayloadSync(
      session.sessionKey,
      encryptedChunk.ciphertext,
      encryptedChunk.nonce,
      encryptedChunk.tag
    );

    if (!decrypted) {
      logger.error('MediaEncryption', `AEAD tag verification failed for chunk ${encryptedChunk.chunkIndex} of ${encryptedChunk.transferId}`);
      return null;
    }

    return decrypted;
  }
}

export const mediaEncryptionService = new MediaEncryptionService();
export default mediaEncryptionService;
