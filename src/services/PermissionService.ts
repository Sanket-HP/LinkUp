import { PermissionsAndroid, Platform, Linking } from 'react-native';
import { logger } from '../utils/logger';

export interface PermissionStatusResult {
  granted: boolean;
  missingPermissions: string[];
}

export type PermissionResultState = 'GRANTED' | 'DENIED' | 'NEVER_ASK_AGAIN';

class PermissionService {
  async openSettings(): Promise<void> {
    try {
      await Linking.openSettings();
    } catch (err) {
      logger.error('Permissions', 'Failed to open application settings:', err);
    }
  }

  async checkCameraPermissionResult(): Promise<PermissionResultState> {
    if (Platform.OS !== 'android') return 'GRANTED';
    try {
      const hasPermission = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
      if (hasPermission) return 'GRANTED';

      const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
        title: 'Camera Permission Required',
        message: 'LinkUp needs access to your camera for QR scanning and video calling.',
        buttonPositive: 'Grant',
        buttonNegative: 'Cancel',
      });
      if (result === PermissionsAndroid.RESULTS.GRANTED) return 'GRANTED';
      if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'NEVER_ASK_AGAIN';
      return 'DENIED';
    } catch (err) {
      logger.error('Permissions', 'Error requesting camera permission:', err);
      return 'DENIED';
    }
  }

  async requestCameraPermission(): Promise<boolean> {
    const res = await this.checkCameraPermissionResult();
    return res === 'GRANTED';
  }

  async requestMicrophonePermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    try {
      const hasPermission = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      if (hasPermission) return true;

      const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
        title: 'Microphone Permission Required',
        message: 'LinkUp needs access to your microphone for voice messaging and audio/video calling.',
        buttonPositive: 'Grant',
        buttonNegative: 'Cancel',
      });
      const granted = result === PermissionsAndroid.RESULTS.GRANTED;
      logger.info('Permissions', `Microphone permission request: ${granted ? 'GRANTED' : 'DENIED'}`);
      return granted;
    } catch (err) {
      logger.error('Permissions', 'Error requesting microphone permission:', err);
      return false;
    }
  }

  async requestMediaPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    const apiLevel = Platform.Version as number;

    try {
      if (apiLevel >= 33) {
        const perms = [
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_AUDIO,
        ];
        const results = await PermissionsAndroid.requestMultiple(perms as any);
        const granted = Object.values(results).some((val) => val === PermissionsAndroid.RESULTS.GRANTED);
        logger.info('Permissions', `Media permissions (Android 13+): ${granted ? 'GRANTED' : 'DENIED'}`);
        return granted;
      } else {
        const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
        const granted = result === PermissionsAndroid.RESULTS.GRANTED;
        logger.info('Permissions', `Media storage permission: ${granted ? 'GRANTED' : 'DENIED'}`);
        return granted;
      }
    } catch (err) {
      logger.error('Permissions', 'Error requesting media permission:', err);
      return false;
    }
  }

  async requestNotificationPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') return true;
    const apiLevel = Platform.Version as number;
    if (apiLevel < 33) return true;

    try {
      const hasPermission = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      if (hasPermission) return true;

      const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      const granted = result === PermissionsAndroid.RESULTS.GRANTED;
      logger.info('Permissions', `Notification permission: ${granted ? 'GRANTED' : 'DENIED'}`);
      return granted;
    } catch (err) {
      logger.error('Permissions', 'Error requesting notification permission:', err);
      return false;
    }
  }

  async checkNearbyPermissions(): Promise<PermissionStatusResult> {
    if (Platform.OS !== 'android') {
      return { granted: true, missingPermissions: [] };
    }

    const apiLevel = Platform.Version as number;
    const permissionsToCheck: string[] = [];

    if (apiLevel >= 33) {
      permissionsToCheck.push(
        PermissionsAndroid.PERMISSIONS.NEARBY_WIFI_DEVICES,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE
      );
    } else if (apiLevel >= 31) {
      permissionsToCheck.push(
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
    } else {
      permissionsToCheck.push(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
      );
    }

    const missing: string[] = [];
    for (const perm of permissionsToCheck) {
      const hasPerm = await PermissionsAndroid.check(perm as any);
      if (!hasPerm) {
        missing.push(perm);
      }
    }

    const granted = missing.length === 0;
    logger.info('Permissions', `Checked nearby permissions: ${granted ? 'GRANTED' : 'MISSING (' + missing.length + ')'}`);
    return { granted, missingPermissions: missing };
  }

  async requestNearbyPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }

    const { granted, missingPermissions } = await this.checkNearbyPermissions();
    if (granted) return true;

    try {
      logger.info('Permissions', `Requesting permissions: ${missingPermissions.join(', ')}`);
      const results = await PermissionsAndroid.requestMultiple(missingPermissions as any);

      const allGranted = Object.values(results).every(
        (val) => val === PermissionsAndroid.RESULTS.GRANTED
      );

      logger.info('Permissions', `Permission request result: ${allGranted ? 'ALL GRANTED' : 'SOME DENIED'}`);
      return allGranted;
    } catch (error) {
      logger.error('Permissions', 'Error requesting permissions:', error);
      return false;
    }
  }
}

export const permissionService = new PermissionService();
export default permissionService;
