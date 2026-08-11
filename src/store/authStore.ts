import { create } from 'zustand';
import { AppState, AppStateStatus } from 'react-native';
import storageService from '../services/StorageService';
import authService, { BiometricAvailability } from '../services/AuthService';
import identityService from '../services/IdentityService';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

export type AuthStatus =
  | 'INITIALIZING'
  | 'REGISTERING'
  | 'BIOMETRIC_ENROLLMENT'
  | 'AUTH_REQUIRED'
  | 'LOCKED'
  | 'AUTHENTICATED'
  | 'ERROR';

export type LockTimeout = 'immediately' | '1m' | '5m' | '15m' | 'never';

interface AuthState {
  authStatus: AuthStatus;
  biometricEnabled: boolean;
  biometricAvailability: BiometricAvailability;
  lockTimeout: LockTimeout;
  protectPreview: boolean;
  isSystemDialogActive: boolean;
  userDisplayName: string;
  userAvatar: string | undefined;

  setSystemDialogActive: (active: boolean) => void;

  initializeAuth: () => Promise<void>;
  registerUser: (displayName: string, password: string, avatar?: string) => Promise<boolean>;
  setBiometricEnabled: (enabled: boolean) => Promise<void>;
  authenticateWithPassword: (password: string) => Promise<boolean>;
  authenticateWithBiometric: () => Promise<boolean>;
  lockApp: () => void;
  updateSecuritySettings: (settings: {
    biometricEnabled?: boolean;
    lockTimeout?: LockTimeout;
    protectPreview?: boolean;
  }) => Promise<void>;
}

let appStateSubscription: any = null;
let lastBackgroundTimestamp: number | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  authStatus: 'INITIALIZING',
  biometricEnabled: true,
  biometricAvailability: { available: false, status: 'UNSUPPORTED' },
  lockTimeout: 'immediately',
  protectPreview: true,
  isSystemDialogActive: false,
  userDisplayName: 'Friend',
  userAvatar: undefined,

  setSystemDialogActive: (active: boolean) => {
    logger.info('AuthStore', `System dialog active -> ${active}`);
    set({ isSystemDialogActive: active });
  },

  initializeAuth: async () => {
    logger.info('AuthStore', 'Initializing root authentication manager');
    
    // Step 1: Storage check
    try {
      await storageService.initialize();
      logger.info('Startup', 'step=storage status=success');
    } catch (err) {
      logger.error('Startup', 'step=storage status=failure', err);
    }

    try {
      // 1. Check biometric hardware availability
      const bioAvail = await authService.canAuthenticateBiometric();
      set({ biometricAvailability: bioAvail });

      // 2. Check saved security settings
      const settings = await storageService.getAuthSettings();
      if (settings) {
        set({
          biometricEnabled: settings.biometricEnabled,
          lockTimeout: settings.lockTimeout,
          protectPreview: settings.protectPreview,
        });
        await authService.setSecureWindowFlag(settings.protectPreview);
      } else {
        await authService.setSecureWindowFlag(true);
      }
      logger.info('Startup', 'step=auth status=success');

      // 3. Check existing user profile & identity
      try {
        const user = await storageService.getUser();
        if (user) {
          set({ userDisplayName: user.displayName || user.name, userAvatar: user.avatar });
        }
        logger.info('Startup', 'step=identity status=success');
      } catch (idErr) {
        logger.error('Startup', 'step=identity status=failure', idErr);
      }

      // 4. Check if password verifier credential exists
      const credential = await storageService.getAuthCredential();
      if (!credential) {
        logger.info('AuthStore', 'No registration credentials found -> Entering REGISTERING state');
        set({ authStatus: 'REGISTERING' });
      } else {
        logger.info('AuthStore', 'Registration credential verifier found -> Requiring AUTH_REQUIRED gate');
        set({ authStatus: 'AUTH_REQUIRED' });
      }

      // 5. Setup AppState background lock listener if not already active
      if (!appStateSubscription) {
        appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
          if (nextAppState === 'background' || nextAppState === 'inactive') {
            lastBackgroundTimestamp = Date.now();
          } else if (nextAppState === 'active') {
            const currentStatus = get().authStatus;
            const isDialogActive = get().isSystemDialogActive;

            if (currentStatus === 'AUTHENTICATED' && lastBackgroundTimestamp !== null) {
              const elapsedMs = Date.now() - lastBackgroundTimestamp;
              const timeoutSec = getTimeoutSeconds(get().lockTimeout);

              // Ignore brief background transitions (< 3 sec) caused by native Android Biometric/Camera system dialogs
              if (!isDialogActive && timeoutSec !== null && elapsedMs > 3000 && elapsedMs >= timeoutSec * 1000) {
                logger.info('AuthStore', `Background lock timeout elapsed (${Math.round(elapsedMs / 1000)}s) -> Locking app`);
                set({ authStatus: 'LOCKED' });
              } else if (isDialogActive) {
                logger.info('AuthStore', 'System dialog active during background transition -> Preserving AUTHENTICATED session');
              }
            }
            lastBackgroundTimestamp = null;
          }
        });
      }
    } catch (err) {
      logger.error('Startup', 'step=auth status=failure', err);
      logger.error('AuthStore', 'Failed to initialize authentication state:', err);
      set({ authStatus: 'ERROR' });
    }
  },

  registerUser: async (displayName: string, password: string, avatar?: string) => {
    try {
      const trimmedName = displayName.trim();
      const salt = authService.generateSalt();
      const verifier = authService.hashPassword(password, salt);

      // Save secure credential verifier
      await storageService.saveAuthCredential({ salt, verifier });

      // Save user profile & initialize cryptographic P2P device identity
      const userId = generateId('usr');
      const cleanUsername = '@' + trimmedName.toLowerCase().replace(/\s+/g, '_');
      const newUser = {
        id: userId,
        name: trimmedName,
        displayName: trimmedName,
        username: cleanUsername,
        avatar,
        bio: 'LinkUp P2P node',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await storageService.saveUser(newUser);
      await identityService.getOrInitializeIdentity();

      set({
        userDisplayName: trimmedName,
        userAvatar: avatar,
      });

      // Check if biometric enrollment can be suggested
      const bioAvail = await authService.canAuthenticateBiometric();
      set({ biometricAvailability: bioAvail });

      if (bioAvail.available) {
        logger.info('AuthStore', 'Registration successful -> Prompting for Biometric enrollment');
        set({ authStatus: 'BIOMETRIC_ENROLLMENT' });
      } else {
        logger.info('AuthStore', 'Registration successful -> Authenticating directly');
        set({ authStatus: 'AUTHENTICATED' });
      }
      return true;
    } catch (err) {
      logger.error('AuthStore', 'Registration failed:', err);
      return false;
    }
  },

  setBiometricEnabled: async (enabled: boolean) => {
    const current = get();
    const newSettings = {
      biometricEnabled: enabled,
      lockTimeout: current.lockTimeout,
      protectPreview: current.protectPreview,
    };
    await storageService.saveAuthSettings(newSettings);
    set({
      biometricEnabled: enabled,
      authStatus: 'AUTHENTICATED',
    });
  },

  authenticateWithPassword: async (password: string) => {
    try {
      const cred = await storageService.getAuthCredential();
      if (!cred) return false;

      const isValid = authService.verifyPassword(password, cred.salt, cred.verifier);
      if (isValid) {
        logger.info('AuthStore', 'Password authentication succeeded -> Unlocking LinkUp');
        set({ authStatus: 'AUTHENTICATED' });
        return true;
      } else {
        logger.warn('AuthStore', 'Password authentication failed: Incorrect verifier match');
        return false;
      }
    } catch (err) {
      logger.error('AuthStore', 'Error verifying password:', err);
      return false;
    }
  },

  authenticateWithBiometric: async () => {
    try {
      const success = await authService.authenticateWithBiometric(
        'Unlock LinkUp',
        'Verify your fingerprint or biometric credential'
      );
      if (success) {
        logger.info('AuthStore', 'Biometric authentication succeeded -> Unlocking LinkUp');
        set({ authStatus: 'AUTHENTICATED' });
        return true;
      }
      return false;
    } catch (err) {
      logger.warn('AuthStore', 'Biometric prompt cancelled or failed:', err);
      return false;
    }
  },

  lockApp: () => {
    logger.info('AuthStore', 'Manual lock triggered');
    set({ authStatus: 'LOCKED' });
  },

  updateSecuritySettings: async (updated) => {
    const current = get();
    const nextSettings = {
      biometricEnabled: updated.biometricEnabled ?? current.biometricEnabled,
      lockTimeout: updated.lockTimeout ?? current.lockTimeout,
      protectPreview: updated.protectPreview ?? current.protectPreview,
    };

    await storageService.saveAuthSettings(nextSettings);
    if (updated.protectPreview !== undefined) {
      await authService.setSecureWindowFlag(updated.protectPreview);
    }

    set({
      biometricEnabled: nextSettings.biometricEnabled,
      lockTimeout: nextSettings.lockTimeout,
      protectPreview: nextSettings.protectPreview,
    });
  },
}));

function getTimeoutSeconds(timeout: LockTimeout): number | null {
  switch (timeout) {
    case 'immediately':
      return 0;
    case '1m':
      return 60;
    case '5m':
      return 300;
    case '15m':
      return 900;
    case 'never':
      return null;
    default:
      return 0;
  }
}
