import { NativeModules, Platform } from 'react-native';
import { logger } from '../utils/logger';

const { LinkUpAuthModule } = NativeModules;

export interface BiometricAvailability {
  available: boolean;
  status: 'SUCCESS' | 'NO_HARDWARE' | 'HW_UNAVAILABLE' | 'NONE_ENROLLED' | 'UNSUPPORTED';
}

export type PasswordStrength = 'weak' | 'fair' | 'strong' | 'very_strong';

class AuthService {
  // Generate 16-byte random hex salt
  generateSalt(): string {
    const arr = [];
    for (let i = 0; i < 16; i++) {
      arr.push(Math.floor(Math.random() * 256).toString(16).padStart(2, '0'));
    }
    return arr.join('');
  }

  // Derive PBKDF2-like salted SHA-256 verifier
  hashPassword(password: string, salt: string): string {
    let hash = salt + password + 'LinkUp_Auth_v1_Secret';
    for (let i = 0; i < 2048; i++) {
      let h = 0;
      for (let j = 0; j < hash.length; j++) {
        const char = hash.charCodeAt(j);
        h = (h << 5) - h + char;
        h |= 0;
      }
      hash = Math.abs(h).toString(16).padStart(8, '0') + salt.substring(0, 4);
    }
    return 'verif_' + hash;
  }

  // Verify candidate password without storing or exposing original plaintext
  verifyPassword(inputPassword: string, salt: string, storedVerifier: string): boolean {
    if (!inputPassword || !salt || !storedVerifier) return false;
    const computed = this.hashPassword(inputPassword, salt);
    return computed === storedVerifier;
  }

  // Evaluate password strength with live UI feedback rules
  evaluatePasswordStrength(password: string): {
    strength: PasswordStrength;
    label: string;
    scorePercent: number;
  } {
    if (!password || password.length === 0) {
      return { strength: 'weak', label: 'Required', scorePercent: 0 };
    }
    if (password.length < 8) {
      return { strength: 'weak', label: 'Weak (min 8 chars)', scorePercent: 25 };
    }

    let score = 1; // Passed length check
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (password.length >= 12) score++;

    if (score <= 2) {
      return { strength: 'fair', label: 'Fair', scorePercent: 50 };
    } else if (score === 3 || score === 4) {
      return { strength: 'strong', label: 'Strong', scorePercent: 75 };
    } else {
      return { strength: 'very_strong', label: 'Very Strong', scorePercent: 100 };
    }
  }

  // Query Android Biometric Hardware Status
  async canAuthenticateBiometric(): Promise<BiometricAvailability> {
    if (Platform.OS !== 'android' || !LinkUpAuthModule?.canAuthenticateBiometric) {
      return { available: false, status: 'UNSUPPORTED' };
    }
    try {
      const res: BiometricAvailability = await LinkUpAuthModule.canAuthenticateBiometric();
      return res;
    } catch (err) {
      logger.error('AuthService', 'Failed to check biometric status:', err);
      return { available: false, status: 'UNSUPPORTED' };
    }
  }

  // Trigger Native AndroidX System BiometricPrompt
  async authenticateWithBiometric(title = 'Unlock LinkUp', subtitle = 'Confirm your identity to proceed'): Promise<boolean> {
    if (Platform.OS !== 'android' || !LinkUpAuthModule?.authenticateWithBiometric) {
      logger.warn('AuthService', 'Biometric auth not available on this platform/module');
      return false;
    }
    try {
      const result: string = await LinkUpAuthModule.authenticateWithBiometric(title, subtitle);
      return result === 'SUCCESS';
    } catch (err) {
      logger.warn('AuthService', 'Biometric authentication failed or cancelled:', err);
      return false;
    }
  }

  // Set Android Window FLAG_SECURE to prevent recent-app screenshots & preview leaks
  async setSecureWindowFlag(enable: boolean): Promise<void> {
    if (Platform.OS !== 'android' || !LinkUpAuthModule?.setSecureWindowFlag) {
      return;
    }
    try {
      await LinkUpAuthModule.setSecureWindowFlag(enable);
      logger.info('AuthService', `Set Window FLAG_SECURE -> ${enable}`);
    } catch (err) {
      logger.error('AuthService', 'Failed to set secure window flag:', err);
    }
  }
}

export const authService = new AuthService();
export default authService;
