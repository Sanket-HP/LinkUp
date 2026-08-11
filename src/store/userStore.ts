import { create } from 'zustand';
import { User, DeviceIdentity } from '../models/types';
import identityService from '../services/IdentityService';
import storageService from '../services/StorageService';
import { logger } from '../utils/logger';

interface UserState {
  currentUser: User | null;
  user: User | null;
  identity: DeviceIdentity | null;
  device: DeviceIdentity | null;
  profile: User | null;
  loading: boolean;
  isLoading: boolean;

  initializeUser: () => Promise<void>;
  loadIdentity: () => Promise<void>;
  updateProfile: (updates: Partial<Omit<User, 'id' | 'createdAt'>>) => Promise<User>;
  setProfile: (name: string, username: string, bio: string, avatar: string) => Promise<User>;
  resetProfile: () => Promise<void>;
}

export const useUserStore = create<UserState>((set, get) => ({
  currentUser: null,
  user: null,
  identity: null,
  device: null,
  profile: null,
  loading: true,
  isLoading: true,

  initializeUser: async () => {
    set({ loading: true, isLoading: true });
    try {
      const { user, identity } = await identityService.getOrInitializeIdentity();
      set({
        currentUser: user,
        user,
        profile: user,
        identity,
        device: identity,
        loading: false,
        isLoading: false,
      });
      logger.info('UserStore', `Initialized user profile: ${user.displayName} (${user.id})`);
    } catch (error) {
      logger.error('UserStore', 'Failed to initialize user store:', error);
      set({ loading: false, isLoading: false });
    }
  },

  loadIdentity: async () => {
    await get().initializeUser();
  },

  updateProfile: async (updates) => {
    try {
      const updatedUser = await identityService.updateProfile(updates);
      set({
        currentUser: updatedUser,
        user: updatedUser,
        profile: updatedUser,
      });
      logger.info('UserStore', `Updated user profile: ${updatedUser.displayName}`);
      return updatedUser;
    } catch (error) {
      logger.error('UserStore', 'Failed to update profile:', error);
      throw error;
    }
  },

  setProfile: async (name, username, bio, avatar) => {
    const formattedUsername = username.startsWith('@') ? username : `@${username}`;
    return await get().updateProfile({
      name,
      displayName: name,
      username: formattedUsername,
      bio,
      avatar,
    });
  },

  resetProfile: async () => {
    try {
      await storageService.clearAllData();
      await get().initializeUser();
      logger.info('UserStore', 'Reset profile state');
    } catch (error) {
      logger.error('UserStore', 'Failed to reset profile:', error);
    }
  },
}));
