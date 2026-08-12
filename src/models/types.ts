export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'nearby' | 'reconnecting';

export type SignalStrength = 'excellent' | 'good' | 'fair' | 'weak';

export type DeliveryStatus = 'queued' | 'sending' | 'sent' | 'received' | 'opened' | 'delivered' | 'read' | 'failed';

export type MessageType = 'text' | 'image' | 'video' | 'file' | 'voice' | 'audio' | 'location' | 'system';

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

export type FriendRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled';
export type FriendshipStatus = 'none' | 'pending_sent' | 'pending_received' | 'accepted' | 'rejected' | 'blocked';

export interface FriendRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterAvatar?: string;
  recipientId: string;
  status: FriendRequestStatus;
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
  publicKey?: string;
  endpointId?: string;
  userId?: string;
  discoveredAt?: number;
  updatedAt?: number;
  latitude?: number;
  longitude?: number;
  locationAccuracy?: number;
  locationTimestamp?: number;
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
  sentAt?: number;
  receivedAt?: number;
  openedAt?: number;
  deliveredAt?: number;
  readAt?: number;
  failedAt?: number;
  deliveryError?: string;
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

export interface Contact {
  id: string;
  userId: string;
  deviceId: string;
  displayName: string;
  username: string;
  avatarPath?: string;
  status: string;
  blocked: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  avatarPath?: string;
  creatorId: string;
  createdAt: number;
  updatedAt: number;
}

export interface GroupMember {
  groupId: string;
  userId: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  joinedAt: number;
}

export interface OfflineQueueItem {
  id: string;
  messageId: string;
  conversationId?: string;
  payload: string;
  attempts: number;
  status: DeliveryStatus;
  createdAt: number;
  updatedAt: number;
}

export interface TransferRecord {
  id: string;
  messageId?: string;
  peerId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  bytesTransferred: number;
  sha256?: string;
  localPath?: string;
  direction: 'incoming' | 'outgoing';
  status: 'queued' | 'sending' | 'receiving' | 'completed' | 'failed' | 'cancelled';
  createdAt: number;
  updatedAt: number;
}

export interface CallHistory {
  id: string;
  peerId: string;
  type: 'audio' | 'video';
  direction: 'incoming' | 'outgoing';
  startTime: number;
  endTime?: number;
  duration: number;
  status: 'completed' | 'missed' | 'declined' | 'cancelled' | 'failed' | 'busy';
  createdAt: number;
}

export interface BlockedContact {
  id: string;
  userId: string;
  reason?: string;
  createdAt: number;
}

export interface TrustRecord {
  id: string;
  peerId: string;
  fingerprint: string;
  trustLevel: 'VERIFIED' | 'TRUSTED' | 'UNVERIFIED' | 'BLOCKED';
  createdAt: number;
  updatedAt: number;
}

export interface StorageStats {
  databaseSizeBytes: number;
  messagesSizeBytes: number;
  conversationsSizeBytes: number;
  mediaSizeBytes: number;
  imagesSizeBytes: number;
  videosSizeBytes: number;
  audioSizeBytes: number;
  documentsSizeBytes: number;
  transfersSizeBytes: number;
  cacheSizeBytes: number;
  totalSizeBytes: number;
  availableDeviceBytes: number;
}

