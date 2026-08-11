import localDatabaseService from '../services/LocalDatabaseService';
import { User, DeviceIdentity } from '../models/types';
import { logger } from '../utils/logger';

export class UserRepository {
  async saveUser(user: User): Promise<void> {
    const sql = `INSERT OR REPLACE INTO users (id, display_name, username, bio, avatar_path, public_key, fingerprint, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      user.id,
      user.displayName || user.name,
      user.username,
      user.bio,
      user.avatar || '',
      '',
      '',
      user.createdAt || Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('UserRepository', `Persisted user profile: ${user.displayName}`);
  }

  async getUser(): Promise<User | null> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM users LIMIT 1');
    if (!rows || rows.length === 0) return null;
    const row = rows[0];
    const isArr = Array.isArray(row);

    return {
      id: isArr ? row[0] : row.id || row[0],
      displayName: isArr ? row[1] : row.display_name || row.displayName,
      name: isArr ? row[1] : row.display_name || row.displayName,
      username: isArr ? row[2] : row.username,
      bio: isArr ? row[3] : row.bio || '',
      avatar: isArr ? row[4] : row.avatar_path || row.avatar,
      createdAt: isArr ? row[7] : row.created_at || row.createdAt || Date.now(),
      updatedAt: isArr ? row[8] : row.updated_at || row.updatedAt || Date.now(),
    };
  }

  async saveIdentity(identity: DeviceIdentity): Promise<void> {
    const sql = `INSERT OR REPLACE INTO devices (id, user_id, device_id, device_name, public_key, fingerprint, created_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      identity.id,
      '',
      identity.id,
      identity.name,
      identity.publicKey || '',
      '',
      Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('UserRepository', `Persisted device identity: ${identity.id}`);
  }

  async getIdentity(): Promise<DeviceIdentity | null> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM devices LIMIT 1');
    if (!rows || rows.length === 0) return null;
    const row = rows[0];
    const isArr = Array.isArray(row);

    return {
      id: isArr ? row[0] : row.id || row[0],
      name: isArr ? row[3] : row.device_name || row.name || 'Android Device Node',
      model: 'LinkUp P2P Mesh',
      platform: 'android',
      supportedTransports: ['Direct', 'BLE', 'WiFi'],
      publicKey: isArr ? row[4] : row.public_key || row.publicKey,
    };
  }
}

export const userRepository = new UserRepository();
export default userRepository;
