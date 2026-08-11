export interface MediaChunk {
  transferId: string;
  chunkIndex: number;
  totalChunks: number;
  offset: number;
  sizeBytes: number;
  checksum: string;
  encryptedPayload: string;
}

export interface MediaOfferPayload {
  transferId: string;
  messageId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  totalChunks: number;
  checksum: string;
  type: 'image' | 'file' | 'voice';
  durationMs?: number;
}

export interface MediaAcceptPayload {
  transferId: string;
  accepted: boolean;
  resumeFromChunkIndex: number;
}

export interface MediaChunkPayload {
  transferId: string;
  chunkIndex: number;
  totalChunks: number;
  sizeBytes: number;
  checksum: string;
  ciphertext: string;
  nonce: string;
  tag: string;
}

export interface MediaChunkAckPayload {
  transferId: string;
  chunkIndex: number;
  received: boolean;
}

export const MEDIA_CHUNK_SIZE_BYTES = 64 * 1024; // 64 KB per chunk
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB limit
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB limit
export const MAX_VOICE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB limit
