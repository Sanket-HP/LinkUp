import { NotificationChannelId } from '../types/NotificationTypes';

export interface ChannelConfig {
  id: NotificationChannelId;
  name: string;
  description: string;
  importance: 'max' | 'high' | 'default' | 'low';
  enableVibration: boolean;
  enableSound: boolean;
}

export const NOTIFICATION_CHANNELS: Record<NotificationChannelId, ChannelConfig> = {
  messages: {
    id: 'messages',
    name: 'LinkUp Messages',
    description: 'Incoming offline P2P encrypted text & media messages',
    importance: 'high',
    enableVibration: true,
    enableSound: true,
  },
  calls: {
    id: 'calls',
    name: 'LinkUp Calls',
    description: 'Incoming real-time P2P voice & video call alerts',
    importance: 'max',
    enableVibration: true,
    enableSound: true,
  },
  requests: {
    id: 'requests',
    name: 'Connection Requests',
    description: 'Incoming nearby contact connection requests',
    importance: 'high',
    enableVibration: true,
    enableSound: true,
  },
  transfers: {
    id: 'transfers',
    name: 'Media Transfers',
    description: 'Photo, file, and voice-note transfer progress',
    importance: 'low',
    enableVibration: false,
    enableSound: false,
  },
  system: {
    id: 'system',
    name: 'System Alerts',
    description: 'Background status and security notifications',
    importance: 'low',
    enableVibration: false,
    enableSound: false,
  },
};
