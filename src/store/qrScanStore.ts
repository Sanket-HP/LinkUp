import { create } from 'zustand';
import authService from '../services/AuthService';
import { useAuthStore } from './authStore';
import { logger } from '../utils/logger';

export type QRAuthenticationState =
  | 'IDLE'
  | 'AUTHENTICATING'
  | 'AUTHENTICATED'
  | 'SCANNING'
  | 'COMPLETED'
  | 'FAILED';

interface QRScanState {
  qrState: QRAuthenticationState;
  isScannerVisible: boolean;
  
  setQRState: (state: QRAuthenticationState) => void;
  openScannerWithBiometric: () => Promise<boolean>;
  closeScanner: () => void;
  resetQRState: () => void;
}

export const useQRScanStore = create<QRScanState>((set, get) => ({
  qrState: 'IDLE',
  isScannerVisible: false,

  setQRState: (qrState) => {
    logger.info('QR', `QR authentication state -> ${qrState}`);
    set({ qrState });
  },

  openScannerWithBiometric: async (): Promise<boolean> => {
    const current = get();

    // Prevent double authentication if already AUTHENTICATED or AUTHENTICATING
    if (current.qrState === 'AUTHENTICATED' || current.qrState === 'SCANNING') {
      logger.info('QR', '[QR] Authentication already completed - skipping duplicate authentication');
      set({ isScannerVisible: true, qrState: 'SCANNING' });
      return true;
    }

    if (current.qrState === 'AUTHENTICATING') {
      logger.warn('QR', '[QR] Authentication already in progress - dropping duplicate trigger');
      return false;
    }

    logger.info('QR', '[QR] Scan button pressed');
    logger.info('QR', '[QR] Authentication started');
    set({ qrState: 'AUTHENTICATING' });

    // Mark system dialog active to prevent brief OS prompt AppState locks
    useAuthStore.getState().setSystemDialogActive(true);

    try {
      const authenticated = await authService.authenticateWithBiometric(
        'Scan LinkUp QR Code',
        'Verify your identity to open the camera scanner'
      );

      useAuthStore.getState().setSystemDialogActive(false);

      if (authenticated) {
        logger.info('QR', '[QR] Authentication success');
        set({
          qrState: 'AUTHENTICATED',
          isScannerVisible: true,
        });
        return true;
      } else {
        logger.warn('QR', '[QR] Biometric authentication cancelled or failed');
        set({
          qrState: 'FAILED',
          isScannerVisible: false,
        });
        return false;
      }
    } catch (err) {
      useAuthStore.getState().setSystemDialogActive(false);
      logger.error('QR', '[QR] Error during biometric prompt:', err);
      set({
        qrState: 'FAILED',
        isScannerVisible: false,
      });
      return false;
    }
  },

  closeScanner: () => {
    logger.info('QR', '[QR] Scanner stopped');
    set({
      isScannerVisible: false,
      qrState: 'IDLE',
    });
  },

  resetQRState: () => {
    set({
      qrState: 'IDLE',
      isScannerVisible: false,
    });
  },
}));
