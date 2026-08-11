import localDatabaseService from '../services/LocalDatabaseService';
import { BlockedContact } from '../models/types';
import { logger } from '../utils/logger';

export class BlockRepository {
  async blockUser(userId: string, reason = 'User blocked'): Promise<void> {
    const id = `blk_${userId}`;
    const sql = `INSERT OR REPLACE INTO blocked_contacts (id, user_id, reason, created_at) VALUES (?, ?, ?, ?)`;
    await localDatabaseService.execute(sql, [id, userId, reason, Date.now()]);
    await localDatabaseService.execute('UPDATE contacts SET blocked = 1 WHERE user_id = ? OR device_id = ?', [userId, userId]);
    logger.info('BlockRepository', `Blocked user ${userId} in SQLite blocked_contacts`);
  }

  async unblockUser(userId: string): Promise<void> {
    await localDatabaseService.execute('DELETE FROM blocked_contacts WHERE user_id = ? OR id = ?', [userId, `blk_${userId}`]);
    await localDatabaseService.execute('UPDATE contacts SET blocked = 0 WHERE user_id = ? OR device_id = ?', [userId, userId]);
    logger.info('BlockRepository', `Unblocked user ${userId} in SQLite blocked_contacts`);
  }

  async getBlockedUsers(): Promise<BlockedContact[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM blocked_contacts');
    return rows.map((row) => ({
      id: row[0] || row.id,
      userId: row[1] || row.user_id,
      reason: row[2] || row.reason || '',
      createdAt: Number(row[3] || row.created_at || Date.now()),
    }));
  }

  async isUserBlocked(userId: string): Promise<boolean> {
    const rows = await localDatabaseService.query<any>('SELECT user_id FROM blocked_contacts WHERE user_id = ? LIMIT 1', [userId]);
    return rows && rows.length > 0;
  }
}

export const blockRepository = new BlockRepository();
export default blockRepository;
