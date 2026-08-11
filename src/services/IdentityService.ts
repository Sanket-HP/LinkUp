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
        name: 'Android Device Node',
        model: 'LinkUp P2P Mesh',
        platform: 'android',
        supportedTransports: ['Mock', 'BLE', 'WiFi-Direct'],
      };
      await storageService.saveIdentity(storedIdentity);
      logger.info('Identity', `Generated new device identity: ${storedIdentity.id}`);
    } else {
      logger.info('Identity', `Loaded existing device identity: ${storedIdentity.id}`);
    }

    if (!storedUser) {
      const newUserId = `linkup_user_${generateUUID().slice(0, 8)}`;
      const now = Date.now();
      storedUser = {
        id: newUserId,
        displayName: 'Sanket',
        name: 'Sanket',
        username: '@sanket',
        bio: 'Building the future.',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        deviceId: storedIdentity.id,
        createdAt: now,
        updatedAt: now,
      };
      await storageService.saveUser(storedUser);
      logger.info('Identity', `Generated default user profile: ${storedUser.id} (${storedUser.displayName})`);
    } else {
      logger.info('Identity', `Loaded existing user profile: ${storedUser.id} (${storedUser.displayName})`);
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
    logger.info('Identity', `Updated profile for ${updatedUser.id}`);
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
