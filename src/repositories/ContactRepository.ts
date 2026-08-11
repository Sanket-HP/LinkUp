import localDatabaseService from '../services/LocalDatabaseService';
import { Contact } from '../models/types';
import { logger } from '../utils/logger';

export class ContactRepository {
  async saveContact(contact: Contact): Promise<void> {
    const sql = `INSERT OR REPLACE INTO contacts (id, user_id, device_id, display_name, username, avatar_path, status, blocked, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      contact.id,
      contact.userId,
      contact.deviceId,
      contact.displayName,
      contact.username,
      contact.avatarPath || '',
      contact.status || 'connected',
      contact.blocked ? 1 : 0,
      contact.createdAt || Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('ContactRepository', `Persisted contact: ${contact.displayName} (${contact.deviceId})`);
  }

  async getContacts(): Promise<Contact[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM contacts WHERE blocked = 0');
    return rows.map((row) => ({
      id: row[0] || row.id,
      userId: row[1] || row.user_id,
      deviceId: row[2] || row.device_id,
      displayName: row[3] || row.display_name,
      username: row[4] || row.username,
      avatarPath: row[5] || row.avatar_path,
      status: row[6] || row.status || 'connected',
      blocked: Boolean(row[7] || row.blocked),
      createdAt: row[8] || Date.now(),
      updatedAt: row[9] || Date.now(),
    }));
  }

  async getContact(userId: string): Promise<Contact | null> {
    const rows = await localDatabaseService.query<any>(`SELECT * FROM contacts WHERE user_id = ? OR device_id = ? LIMIT 1`, [userId, userId]);
    if (!rows || rows.length === 0) return null;
    const row = rows[0];
    return {
      id: row[0] || row.id,
      userId: row[1] || row.user_id,
      deviceId: row[2] || row.device_id,
      displayName: row[3] || row.display_name,
      username: row[4] || row.username,
      avatarPath: row[5] || row.avatar_path,
      status: row[6] || row.status || 'connected',
      blocked: Boolean(row[7] || row.blocked),
      createdAt: row[8] || Date.now(),
      updatedAt: row[9] || Date.now(),
    };
  }

  async deleteContact(contactId: string): Promise<void> {
    await localDatabaseService.execute('DELETE FROM contacts WHERE id = ? OR device_id = ?', [contactId, contactId]);
    logger.info('ContactRepository', `Deleted contact: ${contactId}`);
  }
}

export const contactRepository = new ContactRepository();
export default contactRepository;
