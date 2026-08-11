import localDatabaseService from '../services/LocalDatabaseService';
import { CallHistory } from '../models/types';
import { logger } from '../utils/logger';

export class CallHistoryRepository {
  async saveCall(call: CallHistory): Promise<void> {
    const sql = `INSERT OR REPLACE INTO call_history (id, peer_id, type, direction, start_time, end_time, duration, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      call.id,
      call.peerId,
      call.type,
      call.direction,
      call.startTime,
      call.endTime || call.startTime + call.duration * 1000,
      call.duration || 0,
      call.status,
      call.createdAt || Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('CallHistoryRepository', `Persisted call history item: ${call.id} (${call.type})`);
  }

  async getCallHistory(): Promise<CallHistory[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM call_history ORDER BY start_time DESC');
    return rows.map((row) => ({
      id: row[0] || row.id,
      peerId: row[1] || row.peer_id,
      type: row[2] || row.type || 'audio',
      direction: row[3] || row.direction || 'outgoing',
      startTime: Number(row[4] || row.start_time || Date.now()),
      endTime: Number(row[5] || row.end_time || Date.now()),
      duration: Number(row[6] || row.duration || 0),
      status: row[7] || row.status || 'completed',
      createdAt: Number(row[8] || row.created_at || Date.now()),
    }));
  }

  async clearCallHistory(): Promise<void> {
    await localDatabaseService.execute('DELETE FROM call_history');
    logger.info('CallHistoryRepository', 'Cleared call history from SQLite');
  }
}

export const callHistoryRepository = new CallHistoryRepository();
export default callHistoryRepository;
