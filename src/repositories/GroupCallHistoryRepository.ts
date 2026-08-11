import localDatabaseService from '../services/LocalDatabaseService';
import { GroupCallHistoryItem, GroupCallParticipant } from '../models/groupTypes';
import { logger } from '../utils/logger';

export class GroupCallHistoryRepository {
  async saveCallHistory(callItem: GroupCallHistoryItem, participants: GroupCallParticipant[] = []): Promise<void> {
    const sql = `INSERT OR REPLACE INTO group_call_history (id, group_id, type, initiator_id, started_at, ended_at, duration, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      callItem.callId,
      callItem.groupId,
      callItem.callType,
      callItem.initiatorId,
      callItem.startedAt,
      callItem.startedAt + callItem.durationSeconds * 1000,
      callItem.durationSeconds,
      callItem.status,
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);

    for (const p of participants) {
      const pSql = `INSERT OR REPLACE INTO group_call_participants (call_id, user_id, joined_at, left_at) VALUES (?, ?, ?, ?)`;
      await localDatabaseService.execute(pSql, [callItem.callId, p.userId, p.joinedAt, p.leftAt || Date.now()]);
    }

    logger.info('GroupCallHistoryRepository', `Saved group call history item ${callItem.callId} for group ${callItem.groupId}`);
  }

  async getGroupCallHistory(groupId: string): Promise<GroupCallHistoryItem[]> {
    const sql = `SELECT * FROM group_call_history WHERE group_id = ? ORDER BY started_at DESC`;
    const rows = await localDatabaseService.query<any>(sql, [groupId]);
    return rows.map((row) => ({
      callId: row[0] || row.id,
      groupId: row[1] || row.group_id,
      groupName: 'LinkUp Group',
      callType: (row[2] || row.type || 'audio') as any,
      initiatorId: row[3] || row.initiator_id,
      initiatorName: `User ${String(row[3] || row.initiator_id).slice(-4)}`,
      participantCount: 1,
      startedAt: row[4] || row.started_at || Date.now(),
      durationSeconds: row[6] || row.duration || 0,
      status: row[7] || row.status || 'completed',
    }));
  }

  async clearGroupCallHistory(groupId: string): Promise<void> {
    await localDatabaseService.execute(`DELETE FROM group_call_history WHERE group_id = ?`, [groupId]);
    logger.info('GroupCallHistoryRepository', `Cleared call history for group ${groupId}`);
  }
}

export const groupCallHistoryRepository = new GroupCallHistoryRepository();
export default groupCallHistoryRepository;
