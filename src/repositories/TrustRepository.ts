import localDatabaseService from '../services/LocalDatabaseService';
import { TrustRecord } from '../models/types';
import { logger } from '../utils/logger';

export class TrustRepository {
  async saveTrustRecord(record: TrustRecord): Promise<void> {
    const sql = `INSERT OR REPLACE INTO trust_records (id, peer_id, fingerprint, trust_level, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`;
    const params = [
      record.id,
      record.peerId,
      record.fingerprint || '',
      record.trustLevel || 'UNVERIFIED',
      record.createdAt || Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('TrustRepository', `Persisted trust record for peer ${record.peerId}: ${record.trustLevel}`);
  }

  async getTrustRecords(): Promise<TrustRecord[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM trust_records');
    return rows.map((row) => ({
      id: row[0] || row.id,
      peerId: row[1] || row.peer_id,
      fingerprint: row[2] || row.fingerprint || '',
      trustLevel: row[3] || row.trust_level || 'UNVERIFIED',
      createdAt: Number(row[4] || row.created_at || Date.now()),
      updatedAt: Number(row[5] || row.updated_at || Date.now()),
    }));
  }
}

export const trustRepository = new TrustRepository();
export default trustRepository;
