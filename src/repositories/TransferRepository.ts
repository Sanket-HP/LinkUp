import localDatabaseService from '../services/LocalDatabaseService';
import { TransferRecord } from '../models/types';
import { logger } from '../utils/logger';

export class TransferRepository {
  async saveTransfer(tr: TransferRecord): Promise<void> {
    const sql = `INSERT OR REPLACE INTO transfers (id, message_id, peer_id, file_name, mime_type, file_size, bytes_transferred, sha256, local_path, direction, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      tr.id,
      tr.messageId || '',
      tr.peerId,
      tr.fileName,
      tr.mimeType,
      tr.fileSize,
      tr.bytesTransferred || 0,
      tr.sha256 || '',
      tr.localPath || '',
      tr.direction,
      tr.status,
      tr.createdAt || Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('TransferRepository', `Persisted transfer record: ${tr.id} (${tr.fileName})`);
  }

  async getTransfers(): Promise<TransferRecord[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM transfers ORDER BY created_at DESC');
    return rows.map((row) => ({
      id: row[0] || row.id,
      messageId: row[1] || row.message_id,
      peerId: row[2] || row.peer_id,
      fileName: row[3] || row.file_name,
      mimeType: row[4] || row.mime_type,
      fileSize: Number(row[5] || row.file_size || 0),
      bytesTransferred: Number(row[6] || row.bytes_transferred || 0),
      sha256: row[7] || row.sha256,
      localPath: row[8] || row.local_path,
      direction: row[9] || row.direction || 'outgoing',
      status: row[10] || row.status || 'queued',
      createdAt: row[11] || Date.now(),
      updatedAt: row[12] || Date.now(),
    }));
  }

  async updateProgress(transferId: string, bytesTransferred: number, status: string): Promise<void> {
    await localDatabaseService.execute(
      'UPDATE transfers SET bytes_transferred = ?, status = ?, updated_at = ? WHERE id = ?',
      [bytesTransferred, status, Date.now(), transferId]
    );
  }
}

export const transferRepository = new TransferRepository();
export default transferRepository;
