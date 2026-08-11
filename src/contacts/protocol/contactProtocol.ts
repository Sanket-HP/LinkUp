import { LinkUpProfile } from '../models/LinkUpContact';

export interface ContactRequestPayload {
  requestId: string;
  senderProfile: LinkUpProfile;
  senderPublicKey: string;
  timestamp: number;
}

export interface ContactAcceptPayload {
  requestId: string;
  responderProfile: LinkUpProfile;
  responderPublicKey: string;
  timestamp: number;
}

export interface ContactDeclinePayload {
  requestId: string;
  reason?: string;
  timestamp: number;
}

export interface ContactBlockPayload {
  userId: string;
  timestamp: number;
}

export interface ProfileUpdatePayload {
  profile: LinkUpProfile;
  signature: string;
  timestamp: number;
}
