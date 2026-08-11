import { realNearbyTransport } from '../../transports/RealNearbyTransport';
import { CallVideoFramePayload } from '../protocol/callProtocol';
import { createPacket } from '../../transports/protocol';
import identityService from '../../services/IdentityService';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

class DirectVideoTransport {
  async sendVideoFrame(
    peerId: string,
    callId: string,
    frameIndex: number,
    videoData: string,
    isFrontCamera: boolean
  ): Promise<void> {
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      const payload: CallVideoFramePayload = {
        callId,
        frameIndex,
        videoData,
        width: 480,
        height: 640,
        isFrontCamera,
        timestamp: Date.now(),
      };

      const packet = createPacket('MESSAGE', generateId('vframe'), user.id, peerId, {
        callSignalType: 'CALL_VIDEO_FRAME',
        payload,
      });

      // Direct P2P video transmission bypassing store-and-forward queue
      await realNearbyTransport.sendMessage(peerId, {
        id: packet.id,
        conversationId: `call_${callId}`,
        senderId: user.id,
        recipientId: peerId,
        text: JSON.stringify(packet),
        content: JSON.stringify(packet),
        timestamp: Date.now(),
        type: 'system',
        status: 'sending',
        isOutgoing: true,
      });
    } catch (err) {
      logger.error('VideoTransport', 'Error transmitting video frame:', err);
    }
  }
}

export const directVideoTransport = new DirectVideoTransport();
export default directVideoTransport;
