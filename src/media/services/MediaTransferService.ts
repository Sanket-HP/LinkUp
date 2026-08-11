import {
  MediaOfferPayload,
  MediaAcceptPayload,
  MediaChunkPayload,
  MediaChunkAckPayload,
} from '../protocol/mediaProtocol';
import mediaChunkService from './MediaChunkService';
import mediaEncryptionService from './MediaEncryptionService';
import mediaStorageService from './MediaStorageService';
import mediaQueueService, { MediaTransferState } from './MediaQueueService';
import { createPacket } from '../../transports/protocol';
import meshRoutingService from '../../mesh/MeshRoutingService';
import secureMessagingService from '../../services/SecureMessagingService';
import storageService from '../../services/StorageService';
import identityService from '../../services/IdentityService';
import { Message, MediaAttachment } from '../../models/types';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

class MediaTransferService {
  private activeOutboundData: Map<string, string> = new Map();

  async initiateMediaSend(peerId: string, attachment: MediaAttachment, fullData: string): Promise<string> {
    const { user } = await identityService.getOrInitializeIdentity();
    const transferId = generateId('trf');
    this.activeOutboundData.set(transferId, fullData);

    const chunks = mediaChunkService.splitIntoChunks(transferId, fullData);

    const transferState: MediaTransferState = {
      transferId,
      messageId: attachment.messageId,
      peerId,
      type: attachment.type,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      totalBytes: attachment.sizeBytes,
      transferredBytes: 0,
      completedChunks: 0,
      totalChunks: chunks.length,
      status: 'pending',
      isOutgoing: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await mediaQueueService.registerTransfer(transferState);

    const offerPayload: MediaOfferPayload = {
      transferId,
      messageId: attachment.messageId,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      sizeBytes: attachment.sizeBytes,
      totalChunks: chunks.length,
      checksum: attachment.checksum || '00000000',
      type: attachment.type,
      durationMs: attachment.durationMs,
    };

    const packet = createPacket('MESSAGE', generateId('pkt'), user.id, peerId, {
      mediaType: 'MEDIA_OFFER',
      payload: offerPayload,
    });

    logger.info('MediaTransfer', `Sending MEDIA_OFFER to ${peerId} for ${attachment.fileName} (${chunks.length} chunks)`);

    // Route packet via Multi-Hop Mesh Routing Engine
    await meshRoutingService.routePacket({
      version: 1,
      packetId: packet.id,
      originDeviceId: user.id,
      destinationDeviceId: peerId,
      ttl: 8,
      hopCount: 0,
      timestamp: Date.now(),
      encryptedPayload: JSON.stringify(packet),
    });

    return transferId;
  }

  async handleMediaOffer(senderId: string, offer: MediaOfferPayload): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();

    const transferState: MediaTransferState = {
      transferId: offer.transferId,
      messageId: offer.messageId,
      peerId: senderId,
      type: offer.type,
      fileName: offer.fileName,
      mimeType: offer.mimeType,
      totalBytes: offer.sizeBytes,
      transferredBytes: 0,
      completedChunks: 0,
      totalChunks: offer.totalChunks,
      status: 'accepted',
      isOutgoing: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await mediaQueueService.registerTransfer(transferState);

    // Auto-accept media offer from connected peers
    const acceptPayload: MediaAcceptPayload = {
      transferId: offer.transferId,
      accepted: true,
      resumeFromChunkIndex: 0,
    };

    const packet = createPacket('MESSAGE', generateId('pkt'), user.id, senderId, {
      mediaType: 'MEDIA_ACCEPT',
      payload: acceptPayload,
    });

    logger.info('MediaTransfer', `Auto-accepted MEDIA_OFFER from ${senderId} for ${offer.fileName}`);

    await meshRoutingService.routePacket({
      version: 1,
      packetId: packet.id,
      originDeviceId: user.id,
      destinationDeviceId: senderId,
      ttl: 8,
      hopCount: 0,
      timestamp: Date.now(),
      encryptedPayload: JSON.stringify(packet),
    });
  }

  async handleMediaAccept(senderId: string, accept: MediaAcceptPayload): Promise<void> {
    if (!accept.accepted) {
      mediaQueueService.updateStatus(accept.transferId, 'cancelled');
      return;
    }

    const fullData = this.activeOutboundData.get(accept.transferId);
    if (!fullData) {
      logger.error('MediaTransfer', `No active outbound data found for transfer ${accept.transferId}`);
      return;
    }

    mediaQueueService.updateStatus(accept.transferId, 'transferring');
    const chunks = mediaChunkService.splitIntoChunks(accept.transferId, fullData);

    logger.info('MediaTransfer', `Starting transmission of ${chunks.length} chunks to ${senderId}`);

    for (let i = accept.resumeFromChunkIndex; i < chunks.length; i++) {
      const chunk = chunks[i];
      const encryptedChunk = mediaEncryptionService.encryptChunk(senderId, chunk);
      if (!encryptedChunk) break;

      const { user } = await identityService.getOrInitializeIdentity();
      const packet = createPacket('MESSAGE', generateId('pkt'), user.id, senderId, {
        mediaType: 'MEDIA_CHUNK',
        payload: encryptedChunk,
      });

      await meshRoutingService.routePacket({
        version: 1,
        packetId: packet.id,
        originDeviceId: user.id,
        destinationDeviceId: senderId,
        ttl: 8,
        hopCount: 0,
        timestamp: Date.now(),
        encryptedPayload: JSON.stringify(packet),
      });

      mediaQueueService.updateProgress(accept.transferId, i, chunk.sizeBytes);
    }
  }

  async handleIncomingChunk(senderId: string, encryptedChunk: any): Promise<void> {
    const decryptedChunkData = mediaEncryptionService.decryptChunk(senderId, encryptedChunk);
    if (!decryptedChunkData) {
      logger.error('MediaTransfer', `Failed to decrypt chunk ${encryptedChunk.chunkIndex} from ${senderId}`);
      return;
    }

    mediaStorageService.saveTempChunk(encryptedChunk.transferId, encryptedChunk.chunkIndex, decryptedChunkData);
    const updatedState = mediaQueueService.updateProgress(encryptedChunk.transferId, encryptedChunk.chunkIndex, encryptedChunk.sizeBytes);

    if (updatedState && updatedState.status === 'completed') {
      const fullContent = mediaChunkService.reassembleChunks(encryptedChunk.transferId, encryptedChunk.totalChunks);
      if (fullContent) {
        const localUri = mediaStorageService.finalizeTransfer(encryptedChunk.transferId, generateId('media'), fullContent);
        logger.info('MediaTransfer', `Media transfer ${encryptedChunk.transferId} complete! Saved to ${localUri}`);

        // Update local message record
        const msg: Message = {
          id: updatedState.messageId,
          conversationId: `conv_${senderId}`,
          senderId,
          receiverId: '',
          recipientId: '',
          text: `[${updatedState.type.toUpperCase()}] ${updatedState.fileName}`,
          content: `[${updatedState.type.toUpperCase()}] ${updatedState.fileName}`,
          timestamp: Date.now(),
          type: updatedState.type === 'voice' ? 'voice' : (updatedState.type as any),
          status: 'delivered',
          isOutgoing: false,
          attachment: {
            id: generateId('att'),
            messageId: updatedState.messageId,
            type: updatedState.type,
            fileName: updatedState.fileName,
            mimeType: updatedState.mimeType,
            sizeBytes: updatedState.totalBytes,
            localUri,
            encryptionVersion: 1,
            createdAt: Date.now(),
          },
        };
        await storageService.saveMessage(msg);
      }
    }
  }
}

export const mediaTransferService = new MediaTransferService();
export default mediaTransferService;
