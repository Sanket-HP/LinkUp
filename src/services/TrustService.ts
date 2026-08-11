import AsyncStorage from '@react-native-async-storage/async-storage';
import { TrustLevel, TrustRecord } from '../models/trustTypes';
import cryptoService from './CryptoService';
import contactService from '../contacts/services/ContactService';
import { logger } from '../utils/logger';

const TRUST_STORAGE_KEY = 'linkup_trust_records_v1';

class TrustService {
  private trustRecords: Map<string, TrustRecord> = new Map();

  async loadTrustRecords(): Promise<TrustRecord[]> {
    try {
      const data = await AsyncStorage.getItem(TRUST_STORAGE_KEY);
      if (data) {
        const parsed: TrustRecord[] = JSON.parse(data);
        this.trustRecords.clear();
        parsed.forEach((r) => this.trustRecords.set(r.userId, r));
      }
      logger.info('TrustService', `Loaded ${this.trustRecords.size} trust records from local storage`);
      return Array.from(this.trustRecords.values());
    } catch (err) {
      logger.error('TrustService', 'Failed to load trust records:', err);
      return [];
    }
  }

  async saveTrustRecords(): Promise<void> {
    try {
      const records = Array.from(this.trustRecords.values());
      await AsyncStorage.setItem(TRUST_STORAGE_KEY, JSON.stringify(records));
    } catch (err) {
      logger.error('TrustService', 'Failed to save trust records:', err);
    }
  }

  getTrustRecord(userId: string): TrustRecord | undefined {
    return this.trustRecords.get(userId);
  }

  getTrustLevel(userId: string): TrustLevel {
    if (contactService.isBlocked(userId)) return 'BLOCKED';
    const record = this.trustRecords.get(userId);
    if (!record) return 'UNKNOWN';
    return record.trustLevel;
  }

  computeVerificationCode(myPubKey: string, peerPubKey: string): string {
    const combined = [myPubKey, peerPubKey].sort().join(':');
    const fp = cryptoService.computeFingerprint(combined);
    // Return 6-digit numeric SAS code
    let numeric = 0;
    for (let i = 0; i < fp.length; i++) {
      numeric = (numeric * 31 + fp.charCodeAt(i)) % 1000000;
    }
    return numeric.toString().padStart(6, '0');
  }

  async setTrustLevel(
    userId: string,
    displayName: string,
    publicKey: string,
    level: TrustLevel
  ): Promise<TrustRecord> {
    const fingerprint = cryptoService.computeFingerprint(publicKey || `lk_pub_${userId}`);
    const existing = this.trustRecords.get(userId);

    const record: TrustRecord = {
      userId,
      deviceId: existing?.deviceId || userId,
      displayName: displayName || existing?.displayName || 'Peer User',
      publicKey: publicKey || existing?.publicKey || '',
      fingerprint,
      trustLevel: level,
      verificationCode: existing?.verificationCode,
      verifiedAt: level === 'VERIFIED' || level === 'TRUSTED' ? Date.now() : existing?.verifiedAt,
      blockedAt: level === 'BLOCKED' ? Date.now() : undefined,
      updatedAt: Date.now(),
    };

    this.trustRecords.set(userId, record);
    await this.saveTrustRecords();

    if (level === 'BLOCKED') {
      await contactService.blockContact(userId);
    } else if (level === 'VERIFIED' || level === 'TRUSTED') {
      await contactService.markContactVerified(userId);
    }

    logger.info('TrustService', `Set trust level for ${displayName} (${userId}) -> ${level}`);
    return record;
  }

  getAllRecords(): TrustRecord[] {
    return Array.from(this.trustRecords.values());
  }

  getRecordsByLevel(level: TrustLevel): TrustRecord[] {
    return this.getAllRecords().filter((r) => r.trustLevel === level);
  }
}

export const trustService = new TrustService();
export default trustService;
