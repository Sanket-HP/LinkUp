import { create } from 'zustand';
import storageService from '../services/StorageService';
import { logger } from '../utils/logger';

interface AppState {
  isInitialized: boolean;
  hasCompletedOnboarding: boolean;
  onboardingCompleted: boolean;
  setupCompleted: boolean;
  isFirstLaunch: boolean;

  setOnboardingCompleted: (completed: boolean) => Promise<void>;
  setSetupCompleted: (completed: boolean) => Promise<void>;
  initializeApp: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  isInitialized: false,
  hasCompletedOnboarding: false,
  onboardingCompleted: false,
  setupCompleted: false,
  isFirstLaunch: true,

  setOnboardingCompleted: async (completed: boolean) => {
    set({
      onboardingCompleted: completed,
      hasCompletedOnboarding: completed,
    });
    const currentSetup = get().setupCompleted;
    await storageService.saveAppState({
      onboardingCompleted: completed,
      setupCompleted: currentSetup,
    });
  },

  setSetupCompleted: async (completed: boolean) => {
    set({ setupCompleted: completed });
    const currentOnboarding = get().onboardingCompleted;
    await storageService.saveAppState({
      onboardingCompleted: currentOnboarding,
      setupCompleted: completed,
    });
  },

  initializeApp: async () => {
    logger.info('App', 'Initializing application state');
    try {
      const savedState = await storageService.getAppState();
      if (savedState) {
        set({
          onboardingCompleted: savedState.onboardingCompleted,
          hasCompletedOnboarding: savedState.onboardingCompleted,
          setupCompleted: savedState.setupCompleted,
          isFirstLaunch: !savedState.onboardingCompleted,
          isInitialized: true,
        });
      } else {
        set({ isInitialized: true, isFirstLaunch: true });
      }
    } catch (error) {
      logger.error('App', 'Failed to initialize app store state:', error);
      set({ isInitialized: true });
    }
  },
}));
