import { NativeModules, Platform, Alert } from 'react-native';
import { useCallStore } from '../store/callStore';
import { CallSession, CallHistoryItem, CallType } from '../models/CallSession';
import callSignalingService from './CallSignalingService';
import audioEngine from './AudioEngine';
import videoEngine from './VideoEngine';
import callHistoryService from './CallHistoryService';
import identityService from '../../services/IdentityService';
import permissionService from '../../services/PermissionService';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

const { LinkUpCallModule } = NativeModules;

import friendService from '../../services/FriendService';

export const CALL_TIMEOUT_MS = 30000; // 30s timeout for unanswered calls

class CallService {
  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private timeoutTimer: ReturnType<typeof setTimeout> | null = null;

  async startCall(peerId: string, type: CallType = 'audio'): Promise<string> {
    const active = useCallStore.getState().activeCall;
    if (active && active.state !== 'idle' && active.state !== 'ended') {
      logger.warn('CallService', 'Cannot start call: another call is active');
      throw new Error('Another call is currently active');
    }

    const isFriend = await friendService.areFriends(peerId);
    if (!isFriend) {
      logger.warn('CallService', `Cannot start ${type} call to non-friend ${peerId}. Friendship required.`);
      Alert.alert(
        'Friendship Required',
        'You must become friends with this user before making voice or video calls.',
        [{ text: 'OK' }]
      );
      return '';
    }

    // Permission checks before starting native engines
    const hasMic = await permissionService.requestMicrophonePermission();
    if (!hasMic) {
      logger.warn('CallService', 'Microphone permission denied. Cannot start call.');
      Alert.alert(
        'Permission Required',
        'Camera and microphone access are required for voice and video calls.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => permissionService.openAppSettings() },
          { text: 'Try Again', onPress: () => this.startCall(peerId, type) },
        ]
      );
      return '';
    }

    if (type === 'video') {
      const hasCam = await permissionService.requestCameraPermission();
      if (!hasCam) {
        logger.warn('CallService', 'Camera permission denied. Cannot start video call.');
        Alert.alert(
          'Permission Required',
          'Camera and microphone access are required for video calls.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => permissionService.openAppSettings() },
            { text: 'Try Again', onPress: () => this.startCall(peerId, type) },
          ]
        );
        return '';
      }
    }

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
      try {
        if (type === 'video') {
          await LinkUpCallModule.startVideoCall(peerId);
        } else {
          await LinkUpCallModule.startVoiceCall(peerId);
        }
      } catch (err) {
        logger.warn('CallService', `Native Android ${type} call module start warning:`, err);
      }
    }

    await callSignalingService.sendCallRequest(peerId, callId, type);
    logger.info('CallService', `Initiated outgoing ${type} call ${callId} to ${peerId}`);

    if (type === 'video') {
      await videoEngine.startCamera((_frame) => {});
    }

    // Start 30s call timeout timer
    this.startCallTimeout(callId, 'outgoing', peerId, type);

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

    // Start 30s incoming call timeout timer
    this.startCallTimeout(callId, 'incoming', callerId, type);
  }

  async acceptCall(callId: string): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.callId !== callId || (active.state !== 'ringing' && active.state !== 'calling')) {
      logger.warn('CallService', `Cannot accept call ${callId} in state ${active?.state}`);
      return;
    }

    const hasMic = await permissionService.requestMicrophonePermission();
    if (!hasMic) {
      Alert.alert(
        'Permission Required',
        'Camera and microphone access are required for video calls.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => permissionService.openAppSettings() },
          { text: 'Try Again', onPress: () => this.acceptCall(callId) },
        ]
      );
      return;
    }

    if (active.type === 'video') {
      const hasCam = await permissionService.requestCameraPermission();
      if (!hasCam) {
        Alert.alert(
          'Permission Required',
          'Camera and microphone access are required for video calls.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => permissionService.openAppSettings() },
            { text: 'Try Again', onPress: () => this.acceptCall(callId) },
          ]
        );
        return;
      }
    }

    this.clearCallTimeout();
    useCallStore.getState().updateCallState('connecting');

    if (Platform.OS === 'android' && LinkUpCallModule) {
      try {
        await LinkUpCallModule.acceptCall(callId);
      } catch (err) {
        logger.warn('CallService', 'Native Android acceptCall warning:', err);
      }
    }

    // Initialize audio & video engines
    await audioEngine.startMicrophone((_frame) => {});
    if (active.type === 'video') {
      await videoEngine.startCamera((_frame) => {});
    }

    useCallStore.getState().updateCallState('connected');
    await callSignalingService.sendCallAccept(active.callerId, callId);

    // Start live duration timer
    this.startTimer();
    logger.info('CallService', `Call ${callId} connected! Audio/Video engines active.`);
  }

  async handleCallAccepted(peerId: string, callId: string): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.callId !== callId || active.state === 'connected' || active.state === 'ended') return;

    this.clearCallTimeout();

    if (Platform.OS === 'android' && LinkUpCallModule) {
      try {
        await LinkUpCallModule.acceptCall(callId);
      } catch (err) {
        logger.warn('CallService', 'Native Android acceptCall warning:', err);
      }
    }

    await audioEngine.startMicrophone((_frame) => {});
    if (active.type === 'video') {
      await videoEngine.startCamera((_frame) => {});
    }

    useCallStore.getState().updateCallState('connected');
    this.startTimer();
    logger.info('CallService', `Peer ${peerId} accepted call ${callId}. Call connected!`);
  }

  async declineCall(callId: string): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.state === 'ended' || active.state === 'idle') return;

    this.clearCallTimeout();

    if (Platform.OS === 'android' && LinkUpCallModule) {
      try {
        await LinkUpCallModule.rejectCall(callId);
      } catch (err) {
        logger.warn('CallService', 'Native Android rejectCall warning:', err);
      }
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

    this.clearCallTimeout();

    if (Platform.OS === 'android' && LinkUpCallModule) {
      try {
        await LinkUpCallModule.rejectCall(callId);
      } catch (err) {
        logger.warn('CallService', 'Native Android rejectCall warning:', err);
      }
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
    if (!active || active.state === 'ended' || active.state === 'idle') return;

    this.clearCallTimeout();

    if (Platform.OS === 'android' && LinkUpCallModule) {
      try {
        await LinkUpCallModule.endCall(active.callId);
      } catch (err) {
        logger.warn('CallService', 'Native Android endCall warning:', err);
      }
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
      isRecorded: !!active.recordingFilePath,
      recordingFilePath: active.recordingFilePath,
    };
    await callHistoryService.addHistoryItem(historyItem);

    logger.info('CallService', `Ended call ${active.callId} after ${duration} seconds`);
    useCallStore.getState().updateCallState('ended');
    this.cleanup();
  }

  async handleCallEnded(peerId: string, callId: string, duration: number): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.callId !== callId) return;

    this.clearCallTimeout();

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
    if (active && active.state === 'connected') {
      const nextMuted = !active.muted;
      audioEngine.setMuted(nextMuted);
      useCallStore.getState().setMuted(nextMuted);
    }
  }

  toggleCamera(): void {
    const active = useCallStore.getState().activeCall;
    if (active && active.type === 'video' && active.state === 'connected') {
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
    if (active && active.type === 'video' && active.state === 'connected') {
      videoEngine.switchCamera();
    }
  }

  toggleSpeaker(): void {
    const active = useCallStore.getState().activeCall;
    if (active && active.state === 'connected') {
      const nextSpeaker = !active.speakerEnabled;
      audioEngine.setSpeakerEnabled(nextSpeaker);
      useCallStore.getState().setSpeakerEnabled(nextSpeaker);
    }
  }

  async startRecording(): Promise<boolean> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.state !== 'connected') return false;

    if (Platform.OS === 'android' && LinkUpCallModule?.startCallRecording) {
      try {
        const res = await LinkUpCallModule.startCallRecording(active.callId, active.type);
        useCallStore.getState().setCallSession({
          ...active,
          isRecording: true,
          recordingStartedAt: Date.now(),
          recordingFilePath: res.filePath,
        });
        logger.info('CallService', `Started call recording: ${res.filePath}`);
        return true;
      } catch (err) {
        logger.warn('CallService', 'Failed to start native call recording:', err);
      }
    }
    return false;
  }

  async stopRecording(): Promise<boolean> {
    const active = useCallStore.getState().activeCall;
    if (!active || !active.isRecording) return false;

    if (Platform.OS === 'android' && LinkUpCallModule?.stopCallRecording) {
      try {
        await LinkUpCallModule.stopCallRecording();
        useCallStore.getState().setCallSession({
          ...active,
          isRecording: false,
        });
        logger.info('CallService', 'Stopped call recording');
        return true;
      } catch (err) {
        logger.warn('CallService', 'Failed to stop native call recording:', err);
      }
    }
    return false;
  }

  async toggleRecording(): Promise<void> {
    const active = useCallStore.getState().activeCall;
    if (!active || active.state !== 'connected') return;
    if (active.isRecording) {
      await this.stopRecording();
    } else {
      await this.startRecording();
    }
  }

  private startTimer(): void {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.timerInterval = setInterval(() => {
      useCallStore.getState().incrementDuration();
    }, 1000);
  }

  private startCallTimeout(callId: string, type: 'outgoing' | 'incoming', peerId: string, callType: CallType): void {
    this.clearCallTimeout();
    this.timeoutTimer = setTimeout(async () => {
      const active = useCallStore.getState().activeCall;
      if (active && active.callId === callId && (active.state === 'calling' || active.state === 'ringing')) {
        logger.info('CallService', `Call ${callId} timed out after ${CALL_TIMEOUT_MS}ms`);

        const historyItem: CallHistoryItem = {
          id: generateId('his'),
          peerId,
          callType,
          type,
          result: type === 'incoming' ? 'missed' : 'timeout',
          startedAt: active.startedAt || Date.now(),
          durationSeconds: 0,
        };
        await callHistoryService.addHistoryItem(historyItem);

        if (type === 'outgoing') {
          await callSignalingService.sendCallDecline(peerId, callId, 'declined');
        }

        useCallStore.getState().updateCallState('timeout');
        this.cleanup();
      }
    }, CALL_TIMEOUT_MS);
  }

  private clearCallTimeout(): void {
    if (this.timeoutTimer) {
      clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
  }

  private cleanup(): void {
    this.clearCallTimeout();

    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    audioEngine.release();
    videoEngine.release();

    if (Platform.OS === 'android' && LinkUpCallModule?.endCall) {
      try {
        LinkUpCallModule.endCall();
      } catch (err) {
        logger.warn('CallService', 'Failed to end native LinkUpCallModule:', err);
      }
    }

    setTimeout(() => {
      useCallStore.getState().resetCall();
    }, 1500);
  }
}

export const callService = new CallService();
export default callService;
