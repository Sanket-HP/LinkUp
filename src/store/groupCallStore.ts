import { create } from 'zustand';
import { GroupCallSession, GroupCallHistoryItem, GroupCallParticipant } from '../models/groupTypes';
import groupCallHistoryRepository from '../repositories/GroupCallHistoryRepository';
import identityService from '../services/IdentityService';
import callService from '../calls/services/CallService';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

interface GroupCallState {
  activeGroupCall: GroupCallSession | null;
  callHistoryByGroup: Record<string, GroupCallHistoryItem[]>;
  loading: boolean;

  startGroupVoiceCall: (groupId: string, targetMembers: { userId: string; displayName: string }[]) => Promise<GroupCallSession>;
  startGroupVideoCall: (groupId: string, targetMembers: { userId: string; displayName: string }[]) => Promise<GroupCallSession>;
  joinGroupCall: (groupId: string, callId: string) => Promise<void>;
  leaveGroupCall: () => Promise<void>;
  endGroupCall: () => Promise<void>;
  addParticipant: (participant: GroupCallParticipant) => void;
  removeParticipant: (userId: string) => void;
  loadCallHistory: (groupId: string) => Promise<GroupCallHistoryItem[]>;
}

export const useGroupCallStore = create<GroupCallState>((set, get) => ({
  activeGroupCall: null,
  callHistoryByGroup: {},
  loading: false,

  startGroupVoiceCall: async (groupId, targetMembers) => {
    const { user } = await identityService.getOrInitializeIdentity();
    const callId = 'grpcall_' + generateId('c');

    const meParticipant: GroupCallParticipant = {
      userId: user.id,
      displayName: user.displayName || user.name || 'Me',
      avatar: user.avatar,
      joinedAt: Date.now(),
      isMuted: false,
      isCameraOn: false,
    };

    const targetParticipants: GroupCallParticipant[] = targetMembers.map((m) => ({
      userId: m.userId,
      displayName: m.displayName,
      joinedAt: Date.now(),
      isMuted: false,
      isCameraOn: false,
    }));

    const session: GroupCallSession = {
      callId,
      groupId,
      callType: 'audio',
      initiatorId: user.id,
      participants: [meParticipant, ...targetParticipants],
      startedAt: Date.now(),
      status: 'connecting',
    };

    set({ activeGroupCall: session });
    logger.info('GroupCallStore', `Started group voice call ${callId} for group ${groupId}`);

    try {
      await callService.startCall(
        targetMembers[0]?.userId || 'usr_group',
        'audio'
      );
      set((s) => (s.activeGroupCall ? { activeGroupCall: { ...s.activeGroupCall, status: 'active' } } : {}));
    } catch (err) {
      logger.error('GroupCallStore', `Error initiating group call ${callId}:`, err);
    }

    return session;
  },

  startGroupVideoCall: async (groupId, targetMembers) => {
    const { user } = await identityService.getOrInitializeIdentity();
    const callId = 'grpcall_' + generateId('c');

    const meParticipant: GroupCallParticipant = {
      userId: user.id,
      displayName: user.displayName || user.name || 'Me',
      avatar: user.avatar,
      joinedAt: Date.now(),
      isMuted: false,
      isCameraOn: true,
    };

    const targetParticipants: GroupCallParticipant[] = targetMembers.map((m) => ({
      userId: m.userId,
      displayName: m.displayName,
      joinedAt: Date.now(),
      isMuted: false,
      isCameraOn: true,
    }));

    const session: GroupCallSession = {
      callId,
      groupId,
      callType: 'video',
      initiatorId: user.id,
      participants: [meParticipant, ...targetParticipants],
      startedAt: Date.now(),
      status: 'connecting',
    };

    set({ activeGroupCall: session });
    logger.info('GroupCallStore', `Started group video call ${callId} for group ${groupId}`);

    try {
      await callService.startCall(
        targetMembers[0]?.userId || 'usr_group',
        'video'
      );
      set((s) => (s.activeGroupCall ? { activeGroupCall: { ...s.activeGroupCall, status: 'active' } } : {}));
    } catch (err) {
      logger.error('GroupCallStore', `Error initiating group video call ${callId}:`, err);
    }

    return session;
  },

  joinGroupCall: async (groupId, callId) => {
    const { user } = await identityService.getOrInitializeIdentity();
    const active = get().activeGroupCall;
    if (active && active.callId === callId) {
      const updatedParts = active.participants.map((p) => (p.userId === user.id ? { ...p, joinedAt: Date.now() } : p));
      set({ activeGroupCall: { ...active, participants: updatedParts, status: 'active' } });
    }
  },

  leaveGroupCall: async () => {
    await get().endGroupCall();
  },

  endGroupCall: async () => {
    const active = get().activeGroupCall;
    if (!active) return;

    const durationSeconds = Math.max(1, Math.round((Date.now() - active.startedAt) / 1000));
    const historyItem: GroupCallHistoryItem = {
      callId: active.callId,
      groupId: active.groupId,
      groupName: 'LinkUp Group',
      callType: active.callType,
      initiatorId: active.initiatorId,
      initiatorName: 'Group Initiator',
      participantCount: active.participants.length,
      startedAt: active.startedAt,
      durationSeconds,
      status: 'completed',
    };

    await groupCallHistoryRepository.saveCallHistory(historyItem, active.participants);

    try {
      await callService.endCall();
    } catch (err) {
      // Clean up local call state safely
    }

    set({ activeGroupCall: null });
    await get().loadCallHistory(active.groupId);
    logger.info('GroupCallStore', `Ended group call ${active.callId} (${durationSeconds}s)`);
  },

  addParticipant: (participant) => {
    set((state) => {
      if (!state.activeGroupCall) return {};
      const current = state.activeGroupCall.participants;
      const updated = [...current.filter((p) => p.userId !== participant.userId), participant];
      return { activeGroupCall: { ...state.activeGroupCall, participants: updated } };
    });
  },

  removeParticipant: (userId) => {
    set((state) => {
      if (!state.activeGroupCall) return {};
      const current = state.activeGroupCall.participants;
      const updated = current.filter((p) => p.userId !== userId);
      return { activeGroupCall: { ...state.activeGroupCall, participants: updated } };
    });
  },

  loadCallHistory: async (groupId) => {
    const history = await groupCallHistoryRepository.getGroupCallHistory(groupId);
    set((state) => ({
      callHistoryByGroup: {
        ...state.callHistoryByGroup,
        [groupId]: history,
      },
    }));
    return history;
  },
}));
