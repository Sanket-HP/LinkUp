import {
  CallRequestPayload,
  CallAcceptPayload,
  CallDeclinePayload,
  CallCancelPayload,
  CallEndPayload,
} from '../protocol/callProtocol';
import { createPacket } from '../../transports/protocol';
import { realNearbyTransport } from '../../transports/RealNearbyTransport';
import identityService from '../../services/IdentityService';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

class CallSignalingService {
  async sendCallRequest(peerId: string, callId: string, callType: 'audio' | 'video' = 'audio'): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();
    const payload: CallRequestPayload = {
      callId,
      callerId: user.id,
      callerName: user.displayName || user.name,
      callerAvatar: user.avatar,
      callType,
      timestamp: Date.now(),
    };

    const packet = createPacket('MESSAGE', generateId('sig'), user.id, peerId, {
      callSignalType: 'CALL_REQUEST',
      payload,
    });

    logger.info('CallSignaling', `Sending CALL_REQUEST to ${peerId} for call ${callId}`);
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
  }

  async sendCallAccept(peerId: string, callId: string): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();
    const payload: CallAcceptPayload = {
      callId,
      responderId: user.id,
      timestamp: Date.now(),
    };

    const packet = createPacket('MESSAGE', generateId('sig'), user.id, peerId, {
      callSignalType: 'CALL_ACCEPT',
      payload,
    });

    logger.info('CallSignaling', `Sending CALL_ACCEPT to ${peerId} for call ${callId}`);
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
  }

  async sendCallDecline(peerId: string, callId: string, reason: 'declined' | 'busy' = 'declined'): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();
    const payload: CallDeclinePayload = {
      callId,
      reason,
      timestamp: Date.now(),
    };

    const packet = createPacket('MESSAGE', generateId('sig'), user.id, peerId, {
      callSignalType: 'CALL_DECLINE',
      payload,
    });

    logger.info('CallSignaling', `Sending CALL_DECLINE to ${peerId} (Reason: ${reason})`);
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
  }

  async sendCallEnd(peerId: string, callId: string, durationSeconds: number): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();
    const payload: CallEndPayload = {
      callId,
      durationSeconds,
      timestamp: Date.now(),
    };

    const packet = createPacket('MESSAGE', generateId('sig'), user.id, peerId, {
      callSignalType: 'CALL_END',
      payload,
    });

    logger.info('CallSignaling', `Sending CALL_END to ${peerId} for call ${callId} (${durationSeconds}s)`);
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
  }
}

export const callSignalingService = new CallSignalingService();
export default callSignalingService;
