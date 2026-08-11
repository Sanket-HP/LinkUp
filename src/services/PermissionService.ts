import { PermissionsAndroid, Platform } from 'react-native';
import { logger } from '../utils/logger';

export interface PermissionStatusResult {
  granted: boolean;
  missingPermissions: string[];
}

class PermissionService {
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
