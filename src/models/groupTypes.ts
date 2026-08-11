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
