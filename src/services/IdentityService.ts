import { User, DeviceIdentity } from '../models/types';
import storageService from './StorageService';
import { generateUUID } from '../utils/idGenerator';
import { logger } from '../utils/logger';

class IdentityService {
  private user: User | null = null;
  private identity: DeviceIdentity | null = null;

  async getOrInitializeIdentity(): Promise<{ user: User; identity: DeviceIdentity }> {
    let storedUser = await storageService.getUser();
    let storedIdentity = await storageService.getIdentity();

    if (!storedIdentity) {
      const newDeviceId = `linkup_device_${generateUUID().slice(0, 8)}`;
      storedIdentity = {
        id: newDeviceId,
        name: 'LinkUp Android Node',
        model: 'LinkUp P2P Node',
        platform: 'android',
        supportedTransports: ['BLE', 'WiFi-Direct'],
      };
      await storageService.saveIdentity(storedIdentity);
      logger.info('Identity', `Generated & persisted new stable device identity: ${storedIdentity.id}`);
    } else {
      logger.info('Identity', `Loaded existing stable device identity: ${storedIdentity.id}`);
    }

    if (!storedUser) {
      const newUserId = `linkup_user_${generateUUID().slice(0, 8)}`;
      const now = Date.now();
      storedUser = {
        id: newUserId,
        displayName: 'LinkUp User',
        name: 'LinkUp User',
        username: `@user_${newUserId.slice(-6)}`,
        bio: 'LinkUp Offline P2P Node',
        avatar: '',
        deviceId: storedIdentity.id,
        createdAt: now,
        updatedAt: now,
      };
      await storageService.saveUser(storedUser);
      logger.info('Identity', `Generated and saved new user profile: ${storedUser.id}`);
    } else {
      logger.info('Identity', `Loaded existing user profile from SQLite: ${storedUser.id} (${storedUser.displayName})`);
    }

    this.user = storedUser;
    this.identity = storedIdentity;

    return { user: storedUser, identity: storedIdentity };
  }

  async updateProfile(updates: Partial<Omit<User, 'id' | 'createdAt'>>): Promise<User> {
    if (!this.user) {
      await this.getOrInitializeIdentity();
    }

    const nameValue = updates.displayName || updates.name || this.user!.displayName;

    const updatedUser: User = {
      ...this.user!,
      ...updates,
      displayName: nameValue,
      name: nameValue,
      updatedAt: Date.now(),
    };

    await storageService.saveUser(updatedUser);
    this.user = updatedUser;
    logger.info('Identity', `Updated profile for ${updatedUser.id} in SQLite`);
    return updatedUser;
  }

  getCurrentUser(): User | null {
    return this.user;
  }

  getCurrentIdentity(): DeviceIdentity | null {
    return this.identity;
  }
}

export const identityService = new IdentityService();
export default identityService;
