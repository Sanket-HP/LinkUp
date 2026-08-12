import { Platform, PermissionsAndroid, Permission, Linking } from 'react-native';
import { logger } from '../utils/logger';

export type PermissionStatus = 'granted' | 'denied' | 'blocked' | 'unavailable';
export type PermissionResultState = PermissionStatus;

export interface PermissionGroupStatus {
  nearby: PermissionStatus;
  media: PermissionStatus;
  camera: PermissionStatus;
  microphone: PermissionStatus;
  notifications: PermissionStatus;
}

export interface PermissionCheckResult {
  status: PermissionGroupStatus;
  isAllGranted: boolean;
  isCriticalGranted: boolean; // Nearby + Media + Camera
}

class PermissionService {
  private getAndroidApiVersion(): number {
    if (Platform.OS !== 'android') return 0;
    return typeof Platform.Version === 'number'
      ? Platform.Version
      : parseInt(String(Platform.Version), 10) || 0;
  }

  private getNearbyPermissionsForVersion(apiLevel: number): Permission[] {
    if (apiLevel >= 33) {
      return [
        'android.permission.BLUETOOTH_SCAN' as Permission,
        'android.permission.BLUETOOTH_CONNECT' as Permission,
        'android.permission.BLUETOOTH_ADVERTISE' as Permission,
        'android.permission.NEARBY_WIFI_DEVICES' as Permission,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ];
    } else if (apiLevel >= 31) {
      return [
        'android.permission.BLUETOOTH_SCAN' as Permission,
        'android.permission.BLUETOOTH_CONNECT' as Permission,
        'android.permission.BLUETOOTH_ADVERTISE' as Permission,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ];
    } else {
      return [
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ];
    }
  }

  private getMediaPermissionsForVersion(apiLevel: number): Permission[] {
    if (apiLevel >= 33) {
      return [
        'android.permission.READ_MEDIA_IMAGES' as Permission,
        'android.permission.READ_MEDIA_VIDEO' as Permission,
        'android.permission.READ_MEDIA_AUDIO' as Permission,
      ];
    } else {
      const perms: Permission[] = [PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE];
      if (apiLevel <= 28) {
        perms.push(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
      }
      return perms;
    }
  }

  private mapGrantResult(granted: boolean, neverAskAgain?: boolean): PermissionStatus {
    if (granted) return 'granted';
    if (neverAskAgain) return 'blocked';
    return 'denied';
  }

  async checkPermissionList(permissions: Permission[]): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') return 'granted';
    if (!permissions || permissions.length === 0) return 'granted';

    try {
      let allGranted = true;
      for (const perm of permissions) {
        const isGranted = await PermissionsAndroid.check(perm);
        if (!isGranted) {
          allGranted = false;
          break;
        }
      }
      return allGranted ? 'granted' : 'denied';
    } catch (err) {
      logger.warn('PermissionService', 'Error checking permission list:', err);
      return 'unavailable';
    }
  }

  async requestPermissionList(permissions: Permission[]): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') return 'granted';
    if (!permissions || permissions.length === 0) return 'granted';

    try {
      const results = await PermissionsAndroid.requestMultiple(permissions);
      let allGranted = true;
      let anyBlocked = false;

      Object.keys(results).forEach((key) => {
        const res = results[key as Permission];
        if (res === PermissionsAndroid.RESULTS.GRANTED) {
          // Granted
        } else if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
          allGranted = false;
          anyBlocked = true;
        } else {
          allGranted = false;
        }
      });

      if (allGranted) return 'granted';
      if (anyBlocked) return 'blocked';
      return 'denied';
    } catch (err) {
      logger.error('PermissionService', 'Error requesting permissions:', err);
      return 'unavailable';
    }
  }

  async checkStartupPermissions(): Promise<PermissionCheckResult> {
    if (Platform.OS !== 'android') {
      const dummyStatus: PermissionGroupStatus = {
        nearby: 'granted',
        media: 'granted',
        camera: 'granted',
        microphone: 'granted',
        notifications: 'granted',
      };
      return { status: dummyStatus, isAllGranted: true, isCriticalGranted: true };
    }

    const apiLevel = this.getAndroidApiVersion();

    const nearbyStatus = await this.checkPermissionList(this.getNearbyPermissionsForVersion(apiLevel));
    const mediaStatus = await this.checkPermissionList(this.getMediaPermissionsForVersion(apiLevel));
    const cameraStatus = await this.checkPermissionList([PermissionsAndroid.PERMISSIONS.CAMERA]);
    const micStatus = await this.checkPermissionList([PermissionsAndroid.PERMISSIONS.RECORD_AUDIO]);

    let notificationStatus: PermissionStatus = 'granted';
    if (apiLevel >= 33) {
      notificationStatus = await this.checkPermissionList(['android.permission.POST_NOTIFICATIONS' as Permission]);
    }

    const status: PermissionGroupStatus = {
      nearby: nearbyStatus,
      media: mediaStatus,
      camera: cameraStatus,
      microphone: micStatus,
      notifications: notificationStatus,
    };

    const isCriticalGranted = nearbyStatus === 'granted' && mediaStatus === 'granted';
    const isAllGranted =
      nearbyStatus === 'granted' &&
      mediaStatus === 'granted' &&
      cameraStatus === 'granted' &&
      micStatus === 'granted' &&
      (apiLevel < 33 || notificationStatus === 'granted');

    return { status, isAllGranted, isCriticalGranted };
  }

  async requestStartupPermissions(): Promise<PermissionCheckResult> {
    if (Platform.OS !== 'android') {
      return this.checkStartupPermissions();
    }

    const apiLevel = this.getAndroidApiVersion();

    logger.info('PermissionService', `Requesting startup permissions for Android API ${apiLevel}`);

    // Request Nearby & Media first (critical for offline P2P and files)
    const nearbyStatus = await this.requestPermissionList(this.getNearbyPermissionsForVersion(apiLevel));
    const mediaStatus = await this.requestPermissionList(this.getMediaPermissionsForVersion(apiLevel));
    const cameraStatus = await this.requestPermissionList([PermissionsAndroid.PERMISSIONS.CAMERA]);
    const micStatus = await this.requestPermissionList([PermissionsAndroid.PERMISSIONS.RECORD_AUDIO]);

    let notificationStatus: PermissionStatus = 'granted';
    if (apiLevel >= 33) {
      notificationStatus = await this.requestPermissionList(['android.permission.POST_NOTIFICATIONS' as Permission]);
    }

    const status: PermissionGroupStatus = {
      nearby: nearbyStatus,
      media: mediaStatus,
      camera: cameraStatus,
      microphone: micStatus,
      notifications: notificationStatus,
    };

    const isCriticalGranted = nearbyStatus === 'granted' && mediaStatus === 'granted';
    const isAllGranted =
      nearbyStatus === 'granted' &&
      mediaStatus === 'granted' &&
      cameraStatus === 'granted' &&
      micStatus === 'granted' &&
      (apiLevel < 33 || notificationStatus === 'granted');

    return { status, isAllGranted, isCriticalGranted };
  }

  async openAppSettings(): Promise<void> {
    try {
      await Linking.openSettings();
    } catch (err) {
      logger.error('PermissionService', 'Failed to open application settings:', err);
    }
  }

  async openSettings(): Promise<void> {
    return this.openAppSettings();
  }

  async checkCameraPermissionResult(): Promise<PermissionStatus> {
    return this.checkPermissionList([PermissionsAndroid.PERMISSIONS.CAMERA]);
  }

  async checkCameraPermission(): Promise<boolean> {
    const res = await this.checkPermissionList([PermissionsAndroid.PERMISSIONS.CAMERA]);
    return res === 'granted';
  }

  async checkMicrophonePermission(): Promise<boolean> {
    const res = await this.checkPermissionList([PermissionsAndroid.PERMISSIONS.RECORD_AUDIO]);
    return res === 'granted';
  }

  async checkNearbyPermission(): Promise<boolean> {
    const res = await this.checkPermissionList(this.getNearbyPermissionsForVersion(this.getAndroidApiVersion()));
    return res === 'granted';
  }

  async checkNotificationPermission(): Promise<boolean> {
    const apiLevel = this.getAndroidApiVersion();
    if (apiLevel < 33) return true;
    const res = await this.checkPermissionList(['android.permission.POST_NOTIFICATIONS' as Permission]);
    return res === 'granted';
  }

  async checkMediaPermission(): Promise<boolean> {
    const res = await this.checkPermissionList(this.getMediaPermissionsForVersion(this.getAndroidApiVersion()));
    return res === 'granted';
  }

  async requestCameraPermission(): Promise<boolean> {
    const res = await this.requestPermissionList([PermissionsAndroid.PERMISSIONS.CAMERA]);
    return res === 'granted';
  }

  async requestMicrophonePermission(): Promise<boolean> {
    const res = await this.requestPermissionList([PermissionsAndroid.PERMISSIONS.RECORD_AUDIO]);
    return res === 'granted';
  }

  async requestMediaPermission(): Promise<boolean> {
    const res = await this.requestPermissionList(this.getMediaPermissionsForVersion(this.getAndroidApiVersion()));
    return res === 'granted';
  }

  async requestNotificationPermission(): Promise<boolean> {
    const apiLevel = this.getAndroidApiVersion();
    if (apiLevel < 33) return true;
    const res = await this.requestPermissionList(['android.permission.POST_NOTIFICATIONS' as Permission]);
    return res === 'granted';
  }

  async requestNearbyPermissions(): Promise<boolean> {
    const res = await this.requestPermissionList(this.getNearbyPermissionsForVersion(this.getAndroidApiVersion()));
    return res === 'granted';
  }
}

export const permissionService = new PermissionService();
export default permissionService;
