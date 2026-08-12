import { create } from 'zustand';

export interface ActiveInAppNotification {
  id: string;
  type: 'friend_request' | 'friend_accepted' | 'message' | 'call';
  title: string;
  body: string;
  requesterId?: string;
  requestId?: string;
  peerName?: string;
  peerAvatar?: string;
  timestamp: number;
}

interface NotificationState {
  activeNotification: ActiveInAppNotification | null;
  showNotification: (notification: ActiveInAppNotification) => void;
  clearNotification: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  activeNotification: null,
  showNotification: (notification) => set({ activeNotification: notification }),
  clearNotification: () => set({ activeNotification: null }),
}));
