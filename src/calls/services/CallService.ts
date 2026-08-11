import { NativeModules, Platform } from 'react-native';
import { useCallStore } from '../store/callStore';
import { CallSession, CallHistoryItem, CallType } from '../models/CallSession';
import callSignalingService from './CallSignalingService';
import audioEngine from './AudioEngine';
import videoEngine from './VideoEngine';
import callHistoryService from './CallHistoryService';
import identityService from '../../services/IdentityService';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

const { LinkUpCallModule } = NativeModules;

class CallService {
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  async startCall(peerId: string, type: CallType = 'audio'): Promise<string> {
    const { user } = await identityService.getOrInitializeIdentity();
    const callId = generateId('call');

    const session: CallSession = {
      callId,
      callerId: user.id,
      receiverId: peerId,
      type,
      state: 'calling',
      startedAt: Date.now(),
      durationSeconds: 0,
      muted: false,
      cameraEnabled: type === 'video',
      speakerEnabled: type === 'video',
    };

    useCallStore.getState().setCallSession(session);

    if (Platform.OS === 'android' && LinkUpCallModule) {
      if (type === 'video') {
        await LinkUpCallModule.startVideoCall(peerId).catch(() => {});
      } else {
        await LinkUpCallModule.startVoiceCall(peerId).catch(() => {});
      }
    }

    await callSignalingService.sendCallRequest(peerId, callId, type);
    logger.info('CallService', `Initiated outgoing ${type} call ${callId} to ${peerId}`);

    if (type === 'video') {
      await videoEngine.startCamera((frame) => {});
    }

    return callId;
  }

  async startVideoCall(peerId: string): Promise<string> {
    return this.startCall(peerId, 'video');
  }

  async handleIncomingCallRequest(callerId: string, callId: string, callerName: string, type: CallType = 'audio'): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (active && active.state !== 'idle' && active.state !== 'ended') {
      logger.info('CallService', `Device is busy on another call. Declining incoming call ${callId} from ${callerId}`);
      await callSignalingService.sendCallDecline(callerId, callId, 'busy');
      return;
    }

    const { user } = await identityService.getOrInitializeIdentity();
    const session: CallSession = {
      callId,
      callerId,
      receiverId: user.id,
      type,
      state: 'ringing',
      startedAt: Date.now(),
      durationSeconds: 0,
      muted: false,
      cameraEnabled: type === 'video',
      speakerEnabled: type === 'video',
    };

    useCallStore.getState().setCallSession(session);
    logger.info('CallService', `Incoming ${type} call ${callId} ringing from ${callerName} (${callerId})`);
  }

  async acceptCall(callId: string): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.callId !== callId) return;

    useCallStore.getState().updateCallState('connecting');

    if (Platform.OS === 'android' && LinkUpCallModule) {
      await LinkUpCallModule.acceptCall(callId).catch(() => {});
    }

    // Initialize audio & video engines
    await audioEngine.startMicrophone((frame) => {});
    if (active.type === 'video') {
      await videoEngine.startCamera((frame) => {});
    }

    useCallStore.getState().updateCallState('connected');
    await callSignalingService.sendCallAccept(active.callerId, callId);

    // Start live duration timer
    this.startTimer();
    logger.info('CallService', `Call ${callId} connected! Audio/Video engines active.`);
  }

  async handleCallAccepted(peerId: string, callId: string): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.callId !== callId) return;

    if (Platform.OS === 'android' && LinkUpCallModule) {
      await LinkUpCallModule.acceptCall(callId).catch(() => {});
    }

    await audioEngine.startMicrophone((frame) => {});
    if (active.type === 'video') {
      await videoEngine.startCamera((frame) => {});
    }

    useCallStore.getState().updateCallState('connected');
    this.startTimer();
    logger.info('CallService', `Peer ${peerId} accepted call ${callId}. Call connected!`);
  }

  async declineCall(callId: string): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active) return;

    if (Platform.OS === 'android' && LinkUpCallModule) {
      await LinkUpCallModule.rejectCall(callId).catch(() => {});
    }

    await callSignalingService.sendCallDecline(active.callerId, callId, 'declined');

    const historyItem: CallHistoryItem = {
      id: generateId('his'),
      peerId: active.callerId,
      callType: active.type,
      type: 'incoming',
      result: 'declined',
      startedAt: active.startedAt || Date.now(),
      durationSeconds: 0,
    };
    await callHistoryService.addHistoryItem(historyItem);

    useCallStore.getState().updateCallState('declined');
    this.cleanup();
  }

  async handleCallDeclined(peerId: string, callId: string, reason?: string): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.callId !== callId) return;

    if (Platform.OS === 'android' && LinkUpCallModule) {
      await LinkUpCallModule.rejectCall(callId).catch(() => {});
    }

    logger.info('CallService', `Call ${callId} was ${reason || 'declined'} by peer ${peerId}`);

    const historyItem: CallHistoryItem = {
      id: generateId('his'),
      peerId,
      callType: active.type,
      type: 'outgoing',
      result: reason === 'busy' ? 'busy' : 'declined',
      startedAt: active.startedAt || Date.now(),
      durationSeconds: 0,
    };
    await callHistoryService.addHistoryItem(historyItem);

    useCallStore.getState().updateCallState(reason === 'busy' ? 'busy' : 'declined');
    this.cleanup();
  }

  async endCall(): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active) return;

    if (Platform.OS === 'android' && LinkUpCallModule) {
      await LinkUpCallModule.endCall(active.callId).catch(() => {});
    }

    const duration = active.durationSeconds;
    const peerId = active.callerId === active.receiverId ? active.callerId : active.receiverId;

    await callSignalingService.sendCallEnd(peerId, active.callId, duration);

    const historyItem: CallHistoryItem = {
      id: generateId('his'),
      peerId,
      callType: active.type,
      type: active.callerId === peerId ? 'incoming' : 'outgoing',
      result: 'completed',
      startedAt: active.startedAt || Date.now(),
      durationSeconds: duration,
    };
    await callHistoryService.addHistoryItem(historyItem);

    logger.info('CallService', `Ended call ${active.callId} after ${duration} seconds`);
    useCallStore.getState().updateCallState('ended');
    this.cleanup();
  }

  async handleCallEnded(peerId: string, callId: string, duration: number): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.callId !== callId) return;

    const historyItem: CallHistoryItem = {
      id: generateId('his'),
      peerId,
      callType: active.type,
      type: active.callerId === peerId ? 'incoming' : 'outgoing',
      result: 'completed',
      startedAt: active.startedAt || Date.now(),
      durationSeconds: duration || active.durationSeconds,
    };
    await callHistoryService.addHistoryItem(historyItem);

    logger.info('CallService', `Remote peer ${peerId} ended call ${callId}`);
    useCallStore.getState().updateCallState('ended');
    this.cleanup();
  }

  toggleMute(): void {
    const active = useCallStore.getState().activeCall;
    if (active) {
      const nextMuted = !active.muted;
      audioEngine.setMuted(nextMuted);
      useCallStore.getState().setMuted(nextMuted);
    }
  }

  toggleCamera(): void {
    const active = useCallStore.getState().activeCall;
    if (active && active.type === 'video') {
      const nextEnabled = !active.cameraEnabled;
      videoEngine.toggleCamera(nextEnabled);
      useCallStore.getState().setCallSession({
        ...active,
        cameraEnabled: nextEnabled,
      });
    }
  }

  switchCamera(): void {
    const active = useCallStore.getState().activeCall;
    if (active && active.type === 'video') {
      videoEngine.switchCamera();
    }
  }

  toggleSpeaker(): void {
    const active = useCallStore.getState().activeCall;
    if (active) {
      const nextSpeaker = !active.speakerEnabled;
      audioEngine.setSpeakerEnabled(nextSpeaker);
      useCallStore.getState().setSpeakerEnabled(nextSpeaker);
    }
  }

  private startTimer(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      useCallStore.getState().incrementDuration();
    }, 1000);
  }

  private cleanup(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    audioEngine.release();
    videoEngine.release();
    setTimeout(() => {
      useCallStore.getState().resetCall();
    }, 1500);
  }
}

export const callService = new CallService();
export default callService;
