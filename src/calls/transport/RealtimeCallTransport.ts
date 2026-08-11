import { realNearbyTransport } from '../../transports/RealNearbyTransport';
import { CallAudioFramePayload } from '../protocol/callProtocol';
import { createPacket } from '../../transports/protocol';
import identityService from '../../services/IdentityService';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

class RealtimeCallTransport {
  async sendAudioFrame(peerId: string, callId: string, frameIndex: number, audioData: string): Promise<void> {
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      const payload: CallAudioFramePayload = {
        callId,
        frameIndex,
        audioData,
        timestamp: Date.now(),
      };

      const packet = createPacket('MESSAGE', generateId('frame'), user.id, peerId, {
        callSignalType: 'CALL_AUDIO_FRAME',
        payload,
      });

      // Direct P2P transmission bypassing store-and-forward queue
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
      logger.error('CallTransport', 'Error transmitting audio frame:', err);
    }
  }
}

export const realtimeCallTransport = new RealtimeCallTransport();
export default realtimeCallTransport;
