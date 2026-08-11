import { create } from 'zustand';
import { PrivacySettings, AppSettings, ThemeModeSetting } from '../models/types';
import storageService from '../services/StorageService';
import { logger } from '../utils/logger';

interface SettingsState {
  theme: ThemeModeSetting;
  themeMode: ThemeModeSetting;
  notifications: boolean;
  privacy: PrivacySettings;
  discoveryVisibility: boolean;
  showDistance: boolean;
  showOnlineStatus: boolean;
  privacySettings: PrivacySettings;
  appSettings: AppSettings;
  loading: boolean;
  isLoading: boolean;

  loadSettings: () => Promise<void>;
  setThemeMode: (mode: ThemeModeSetting) => Promise<void>;
  updatePrivacySettings: (updates: Partial<PrivacySettings>) => Promise<void>;
  updateAppSettings: (updates: Partial<AppSettings>) => Promise<void>;
}

const DEFAULT_PRIVACY: PrivacySettings = {
  discoverable: true,
  appearToNearby: true,
  allowConnections: true,
  allowConnectionRequests: true,
  showDistance: true,
  showOnlineStatus: true,
  blockedUserIds: [],
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'system',
  transportMode: 'mock',
  autoConnect: true,
  notificationsEnabled: true,
  soundEnabled: true,
  vibrationEnabled: true,
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  theme: 'system',
  themeMode: 'system',
  notifications: true,
  privacy: DEFAULT_PRIVACY,
  discoveryVisibility: true,
  showDistance: true,
  showOnlineStatus: true,
  privacySettings: DEFAULT_PRIVACY,
  appSettings: DEFAULT_APP_SETTINGS,
  loading: true,
  isLoading: true,

  loadSettings: async () => {
    set({ loading: true, isLoading: true });
    try {
      const savedPrivacy = await storageService.getPrivacySettings();
      const savedAppSettings = await storageService.getSettings();

      const privacy = savedPrivacy || DEFAULT_PRIVACY;
      const appSettings = savedAppSettings || DEFAULT_APP_SETTINGS;

      set({
        privacySettings: privacy,
        privacy: privacy,
        appSettings: appSettings,
        theme: appSettings.theme,
        themeMode: appSettings.theme,
        notifications: appSettings.notificationsEnabled,
        discoveryVisibility: privacy.discoverable || privacy.appearToNearby,
        showDistance: privacy.showDistance,
        showOnlineStatus: privacy.showOnlineStatus,
        loading: false,
        isLoading: false,
      });
      logger.info('Settings', 'Loaded settings and privacy state from local storage');
    } catch (error) {
      logger.error('Settings', 'Failed to load settings:', error);
      set({ loading: false, isLoading: false });
    }
  },

  setThemeMode: async (mode: ThemeModeSetting) => {
    set({ theme: mode, themeMode: mode });
    await get().updateAppSettings({ theme: mode });
    logger.info('Settings', `Changed theme mode to ${mode}`);
  },

  updatePrivacySettings: async (updates) => {
    set((state) => {
      const updatedPrivacy: PrivacySettings = {
        ...state.privacySettings,
        ...updates,
        discoverable: updates.discoverable ?? updates.appearToNearby ?? state.privacySettings.discoverable,
        appearToNearby: updates.appearToNearby ?? updates.discoverable ?? state.privacySettings.appearToNearby,
        allowConnections: updates.allowConnections ?? updates.allowConnectionRequests ?? state.privacySettings.allowConnections,
        allowConnectionRequests: updates.allowConnectionRequests ?? updates.allowConnections ?? state.privacySettings.allowConnectionRequests,
      };

      storageService.savePrivacySettings(updatedPrivacy);
      return {
        privacySettings: updatedPrivacy,
        privacy: updatedPrivacy,
        discoveryVisibility: updatedPrivacy.discoverable || updatedPrivacy.appearToNearby,
        showDistance: updatedPrivacy.showDistance,
        showOnlineStatus: updatedPrivacy.showOnlineStatus,
      };
    });
    logger.info('Settings', 'Updated privacy settings');
  },

  updateAppSettings: async (updates) => {
    set((state) => {
      const updated = { ...state.appSettings, ...updates };
      storageService.saveSettings(updated);
      return {
        appSettings: updated,
        theme: updated.theme,
        themeMode: updated.theme,
        notifications: updated.notificationsEnabled,
      };
    });
    logger.info('Settings', 'Updated app settings');
  },
}));
