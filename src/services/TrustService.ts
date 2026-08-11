import trustRepository from '../repositories/TrustRepository';
import { TrustLevel, TrustRecord } from '../models/trustTypes';
import cryptoService from './CryptoService';
import contactService from '../contacts/services/ContactService';
import { logger } from '../utils/logger';

class TrustService {
  private trustRecords: Map<string, TrustRecord> = new Map();

  async loadTrustRecords(): Promise<TrustRecord[]> {
    try {
      const records = await trustRepository.getTrustRecords();
      this.trustRecords.clear();
      records.forEach((r: any) => {
        const tr: TrustRecord = {
          userId: r.peerId || r.userId,
          deviceId: r.deviceId || `dev_${(r.peerId || r.userId || '').slice(-6)}`,
          displayName: r.displayName || `Peer ${(r.peerId || '').slice(-4)}`,
          publicKey: r.publicKey || '',
          fingerprint: r.fingerprint || '',
          trustLevel: (r.trustLevel as TrustLevel) || 'UNVERIFIED',
          verificationCode: r.verificationCode || this.computeVerificationCode(r.peerId || ''),
          verifiedAt: r.verifiedAt || r.updatedAt,
          blockedAt: r.blockedAt,
          updatedAt: r.updatedAt || Date.now(),
        };
        this.trustRecords.set(tr.userId, tr);
      });
      logger.info('TrustService', `Loaded ${this.trustRecords.size} trust records from SQLite database`);
      return Array.from(this.trustRecords.values());
    } catch (err) {
      logger.error('TrustService', 'Failed to load trust records from SQLite:', err);
      return Array.from(this.trustRecords.values());
    }
  }

  async getAllRecords(): Promise<TrustRecord[]> {
    return this.loadTrustRecords();
  }

  computeVerificationCode(myPubKey: string, peerPubKey?: string): string {
    const combined = myPubKey + '::' + (peerPubKey || '');
    return Math.abs(cryptoService.sha256Sync(combined).split('').reduce((a, b) => a + b.charCodeAt(0), 0) % 900000 + 100000).toString();
  }

  getTrustLevel(userId: string): TrustLevel {
    return this.trustRecords.get(userId)?.trustLevel || 'UNVERIFIED';
  }

  getTrustRecord(userId: string): TrustRecord | undefined {
    return this.trustRecords.get(userId);
  }

  async setTrustLevel(
    userId: string,
    displayName: string,
    publicKey: string,
    trustLevel: Exclude<TrustLevel, 'UNKNOWN'>
  ): Promise<TrustRecord> {
    const existing = this.trustRecords.get(userId);
    const fingerprint = await cryptoService.computeFingerprint(publicKey);

    const updatedRecord: TrustRecord = {
      userId,
      deviceId: existing?.deviceId || `dev_${userId.slice(-6)}`,
      displayName,
      publicKey,
      fingerprint,
      trustLevel,
      verificationCode: existing?.verificationCode || this.computeVerificationCode(userId, publicKey),
      verifiedAt: trustLevel === 'VERIFIED' ? Date.now() : existing?.verifiedAt,
      blockedAt: trustLevel === 'BLOCKED' ? Date.now() : existing?.blockedAt,
      updatedAt: Date.now(),
    };

    this.trustRecords.set(userId, updatedRecord);

    await trustRepository.saveTrustRecord({
      id: `tr_${userId}`,
      peerId: userId,
      fingerprint,
      trustLevel,
      createdAt: existing?.verifiedAt || Date.now(),
      updatedAt: Date.now(),
    });

    if (trustLevel === 'BLOCKED') {
      await contactService.blockContact(userId);
    } else if (trustLevel === 'UNVERIFIED' && existing?.trustLevel === 'BLOCKED') {
      await contactService.unblockContact(userId);
    }

    logger.info('TrustService', `Updated trust level for ${userId} to ${trustLevel} in SQLite`);
    return updatedRecord;
  }

  async verifyOutofBandFingerprint(userId: string, scannedFingerprint: string): Promise<boolean> {
    const record = this.trustRecords.get(userId);
    if (!record) {
      logger.warn('TrustService', `Cannot verify fingerprint: user ${userId} not found`);
      return false;
    }

    const isValid = record.fingerprint === scannedFingerprint;
    if (isValid) {
      await this.setTrustLevel(userId, record.displayName, record.publicKey, 'VERIFIED');
    }
    return isValid;
  }
}

export const trustService = new TrustService();
export default trustService;
