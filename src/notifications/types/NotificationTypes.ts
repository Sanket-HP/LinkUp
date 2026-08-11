export type NotificationChannelId =
  | 'messages'
  | 'calls'
  | 'requests'
  | 'transfers'
  | 'system';

export type NotificationPrivacyMode = 'show_preview' | 'sender_only' | 'hide_content';

export interface NotificationPayload {
  id: string;
  channelId: NotificationChannelId;
  title: string;
  body: string;
  peerId?: string;
  conversationId?: string;
  callId?: string;
  requestId?: string;
  transferId?: string;
  progressPercent?: number;
  privacyMode?: NotificationPrivacyMode;
  timestamp: number;
}
