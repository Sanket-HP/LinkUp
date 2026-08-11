export type TrustLevel = 'UNKNOWN' | 'UNVERIFIED' | 'VERIFIED' | 'TRUSTED' | 'BLOCKED';

export interface TrustRecord {
  userId: string;
  deviceId: string;
  displayName: string;
  publicKey: string;
  fingerprint: string;
  trustLevel: TrustLevel;
  verificationCode?: string;
  verifiedAt?: number;
  blockedAt?: number;
  updatedAt: number;
}
