export type GroupRole = 'OWNER' | 'ADMIN' | 'MEMBER';

export interface GroupMember {
  userId: string;
  deviceId?: string;
  displayName: string;
  avatar?: string;
  role: GroupRole;
  joinedAt: number;
}

export interface LinkUpGroup {
  groupId: string;
  name: string;
  description: string;
  avatar: string;
  ownerId: string;
  adminIds: string[];
  members: GroupMember[];
  isPrivate: boolean;
  createdAt: number;
  updatedAt: number;
  epochVersion: number;
  lastMessage?: string;
  lastMessageAt?: number;
  unreadCount?: number;
  isMuted?: boolean;
  memberCount?: number;
}

export interface GroupInvitePayload {
  type: 'linkup-group-invite';
  groupId: string;
  name: string;
  description: string;
  avatar: string;
  ownerId: string;
  epochVersion: number;
  createdAt: number;
}

export interface GroupMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName?: string;
  senderAvatar?: string;
  text?: string;
  content?: string;
  type: 'text' | 'image' | 'file' | 'audio' | 'system';
  attachment?: {
    filePath?: string;
    fileName?: string;
    fileSize?: number;
    mimeType?: string;
    duration?: number;
  };
  timestamp: number;
  status: 'sending' | 'queued' | 'sent' | 'delivered' | 'failed';
  isOutgoing: boolean;
  replyToMessageId?: string;
}

export interface GroupCallParticipant {
  userId: string;
  displayName: string;
  avatar?: string;
  joinedAt: number;
  leftAt?: number;
  isMuted?: boolean;
  isCameraOn?: boolean;
}

export interface GroupCallSession {
  callId: string;
  groupId: string;
  callType: 'audio' | 'video';
  initiatorId: string;
  participants: GroupCallParticipant[];
  startedAt: number;
  endedAt?: number;
  durationSeconds?: number;
  status: 'ringing' | 'connecting' | 'active' | 'ended' | 'failed';
}

export interface GroupCallHistoryItem {
  callId: string;
  groupId: string;
  groupName: string;
  groupAvatar?: string;
  callType: 'audio' | 'video';
  initiatorId: string;
  initiatorName: string;
  participantCount: number;
  startedAt: number;
  durationSeconds: number;
  status: string;
}
