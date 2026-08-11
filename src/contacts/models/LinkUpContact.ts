export interface LinkUpProfile {
  userId: string;
  deviceId: string;
  displayName: string;
  username?: string;
  avatarUri?: string;
  bio?: string;
  createdAt: number;
  updatedAt: number;
}

export type ContactState =
  | 'discovered'
  | 'requested'
  | 'incoming_request'
  | 'pending'
  | 'trusted'
  | 'blocked';

export type ContactVerificationState =
  | 'unverified'
  | 'verified'
  | 'mismatch';

export interface LinkUpContact {
  userId: string;
  deviceId: string;
  profile: LinkUpProfile;
  publicKey: string;
  state: ContactState;
  verificationState: ContactVerificationState;
  addedAt?: number;
  lastSeenAt?: number;
  verifiedAt?: number;
  favorite?: boolean;
}

export type RequestStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'expired'
  | 'blocked';

export interface ContactRequest {
  id: string;
  senderId: string;
  receiverId: string;
  profile: LinkUpProfile;
  status: RequestStatus;
  createdAt: number;
  expiresAt?: number;
}
