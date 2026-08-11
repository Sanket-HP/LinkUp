import { create } from 'zustand';
import { CallSession, CallState, CallHistoryItem } from '../models/CallSession';

interface CallStoreState {
  activeCall: CallSession | null;
  callHistory: CallHistoryItem[];
  
  setCallSession: (call: CallSession | null) => void;
  updateCallState: (state: CallState) => void;
  setMuted: (muted: boolean) => void;
  setSpeakerEnabled: (speaker: boolean) => void;
  incrementDuration: () => void;
  setCallHistory: (history: CallHistoryItem[]) => void;
  addHistoryItem: (item: CallHistoryItem) => void;
  resetCall: () => void;
}

export const useCallStore = create<CallStoreState>((set) => ({
  activeCall: null,
  callHistory: [],

  setCallSession: (call) => set({ activeCall: call }),

  updateCallState: (state) =>
    set((s) => ({
      activeCall: s.activeCall ? { ...s.activeCall, state } : null,
    })),

  setMuted: (muted) =>
    set((s) => ({
      activeCall: s.activeCall ? { ...s.activeCall, muted } : null,
    })),

  setSpeakerEnabled: (speakerEnabled) =>
    set((s) => ({
      activeCall: s.activeCall ? { ...s.activeCall, speakerEnabled } : null,
    })),

  incrementDuration: () =>
    set((s) => ({
      activeCall: s.activeCall
        ? { ...s.activeCall, durationSeconds: s.activeCall.durationSeconds + 1 }
        : null,
    })),

  setCallHistory: (callHistory) => set({ callHistory }),

  addHistoryItem: (item) =>
    set((s) => ({
      callHistory: [item, ...s.callHistory.filter((h) => h.id !== item.id)],
    })),

  resetCall: () => set({ activeCall: null }),
}));
