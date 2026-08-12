import permissionService, { PermissionCheckResult } from './PermissionService';
import linkUpStorageService from './LinkUpStorageService';
import linkUpFileService from './LinkUpFileService';
import localDatabaseService from './LocalDatabaseService';
import identityService from './IdentityService';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import messagingService from './MessagingService';
import callService from '../calls/services/CallService';
import { logger } from '../utils/logger';

export type AppInitializationState =
  | 'checking_permissions'
  | 'requesting_permissions'
  | 'initializing_storage'
  | 'initializing_database'
  | 'initializing_identity'
  | 'initializing_p2p'
  | 'initializing_services'
  | 'ready'
  | 'failed';

export interface InitializationStepProgress {
  state: AppInitializationState;
  message: string;
  stepIndex: number;
  totalSteps: number;
}

type StepCallback = (progress: InitializationStepProgress) => void;

class AppInitializationService {
  private currentState: AppInitializationState = 'checking_permissions';
  private lastError: string | null = null;

  getState(): AppInitializationState {
    return this.currentState;
  }

  getLastError(): string | null {
    return this.lastError;
  }

  async startInitializationSequence(onProgress?: StepCallback): Promise<boolean> {
    const totalSteps = 7;

    const notify = (state: AppInitializationState, message: string, stepIndex: number) => {
      this.currentState = state;
      logger.info('AppInit', `[Step ${stepIndex}/${totalSteps}] ${state}: ${message}`);
      if (onProgress) {
        onProgress({ state, message, stepIndex, totalSteps });
      }
    };

    try {
      // Step 1: Check Permissions
      notify('checking_permissions', 'Checking Android runtime permissions...', 1);
      const checkRes: PermissionCheckResult = await permissionService.checkStartupPermissions();

      if (!checkRes.isCriticalGranted) {
        notify('requesting_permissions', 'Requesting required permissions...', 2);
        const reqRes = await permissionService.requestStartupPermissions();
        if (!reqRes.isCriticalGranted) {
          this.lastError = 'Critical Android permissions (Nearby Devices / Media Storage) not granted.';
          notify('failed', this.lastError, 2);
          return false;
        }
      }

      // Step 2: Initialize Local Storage
      notify('initializing_storage', 'Building LinkUp app storage hierarchy...', 3);
      await linkUpStorageService.initialize();
      await linkUpFileService.initialize();

      // Step 3: Initialize SQLite Database
      notify('initializing_database', 'Opening SQLite database & running migrations...', 4);
      await localDatabaseService.initialize();

      // Step 4: Initialize Identity
      notify('initializing_identity', 'Loading local cryptographic identity...', 5);
      await identityService.getOrInitializeIdentity();

      // Step 5: Initialize Nearby P2P Transport
      notify('initializing_p2p', 'Starting Google Nearby Connections P2P engine...', 6);
      await realNearbyTransport.initialize();

      // Step 6: Initialize Application Services
      notify('initializing_services', 'Activating messaging and call services...', 7);
      await messagingService.initialize(
        () => {},
        () => {},
        () => {}
      );

      notify('ready', 'LinkUp offline network is ready.', 7);
      return true;
    } catch (err: any) {
      this.lastError = err?.message || 'Initialization failed.';
      logger.error('AppInit', 'Initialization pipeline error:', err);
      this.currentState = 'failed';
      if (onProgress) {
        onProgress({ state: 'failed', message: this.lastError || '', stepIndex: 0, totalSteps });
      }
      return false;
    }
  }
}

export const appInitializationService = new AppInitializationService();
export default appInitializationService;
