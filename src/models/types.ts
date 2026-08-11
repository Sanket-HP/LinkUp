export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'nearby' | 'reconnecting';

export type SignalStrength = 'excellent' | 'good' | 'fair' | 'weak';

export type DeliveryStatus = 'queued' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export type MessageType = 'text' | 'image' | 'file' | 'voice' | 'audio' | 'location' | 'system';

export interface MessageRoutingMetadata {
  originDeviceId: string;
  destinationDeviceId: string;
  ttl?: number;
  hopCount?: number;
}

export interface MediaAttachment {
  id: string;
  messageId: string;
  type: 'image' | 'file' | 'voice';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  localUri?: string;
  thumbnailUri?: string;
  checksum?: string;
  encryptionVersion: number;
  createdAt: number;
  durationMs?: number;
}

export interface User {
  id: string;
  displayName: string;
  name: string;
  username: string;
  bio: string;
  avatar?: string;
  deviceId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface DeviceIdentity {
  id: string;
  name: string;
  model: string;
  platform: 'android' | 'ios';
  supportedTransports: string[];
  publicKey?: string;
}

export interface NearbyPeer {
  id: string;
  deviceId: string;
  name: string;
  displayName?: string;
  username: string;
  bio: string;
  avatar: string;
  distanceMeters: number;
  status: ConnectionStatus;
  signalStrength: SignalStrength;
  rssi: number;
  lastSeen: number;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId?: string;
  recipientId?: string;
  text?: string;
  content?: string;
  mediaUrl?: string;
  filePath?: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  duration?: number;
  transferProgress?: number;
  timestamp: number;
  type: MessageType;
  status: DeliveryStatus;
  isOutgoing: boolean;
  retryCount?: number;
  lastAttemptAt?: number;
  deliveredAt?: number;
  readAt?: number;
  expiresAt?: number;
  sequenceNumber?: number;
  routingMetadata?: MessageRoutingMetadata;
  attachment?: MediaAttachment;
}

export interface Conversation {
  id: string;
  peerId: string;
  peerName: string;
  peerUsername: string;
  peerAvatar: string;
  peerStatus: ConnectionStatus;
  distanceMeters: number;
  lastMessage?: string;
  lastMessageAt?: number;
  lastMessageTime?: number;
  unreadCount: number;
  pinned?: boolean;
  isPinned?: boolean;
  createdAt: number;
  updatedAt?: number;
}

export interface NotificationItem {
  id: string;
  type: 'message' | 'connection' | 'nearby' | 'system';
  title: string;
  body: string;
  timestamp: number;
  isRead: boolean;
  peerId?: string;
}

export interface PrivacySettings {
  discoverable: boolean;
  appearToNearby: boolean;
  allowConnections: boolean;
  allowConnectionRequests: boolean;
  showDistance: boolean;
  showOnlineStatus: boolean;
  blockedUserIds: string[];
}

export type ThemeModeSetting = 'light' | 'dark' | 'system';

export interface AppSettings {
  theme: ThemeModeSetting;
  transportMode: 'mock' | 'bluetooth' | 'ble' | 'wifi-direct';
  autoConnect: boolean;
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}
