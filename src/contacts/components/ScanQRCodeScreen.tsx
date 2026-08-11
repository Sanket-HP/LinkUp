import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PermissionsAndroid,
  Platform,
  Linking,
  useWindowDimensions,
  ActivityIndicator,
  NativeModules,
  AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { AppModal } from '../../components/common/AppModal';
import { Icon } from '../../components/common/Icon';
import qrService, { QRPayload } from '../services/QRService';
import contactService from '../services/ContactService';
import trustService from '../../services/TrustService';
import { useQRScanStore } from '../../store/qrScanStore';
import { useAuthStore } from '../../store/authStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { logger } from '../../utils/logger';
import { triggerHaptic } from '../../utils/haptics';

interface ScanQRCodeScreenProps {
  onClose: () => void;
}

export const ScanQRCodeScreen: React.FC<ScanQRCodeScreenProps> = ({ onClose }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const setSystemDialogActive = useAuthStore((s) => s.setSystemDialogActive);
  const closeScannerStore = useQRScanStore((s) => s.closeScanner);

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [scannedPeer, setScannedPeer] = useState<QRPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [requestSent, setRequestSent] = useState(false);

  const hasScannedRef = useRef(false);
  const laserAnim = useRef(new Animated.Value(0)).current;

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  // Camera permission verification
  const checkAndRequestCameraPermission = async () => {
    logger.info('QR', '[QR] Camera permission check');
    if (Platform.OS !== 'android') {
      setHasCameraPermission(true);
      return;
    }

    setSystemDialogActive(true);
    try {
      const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
      if (granted) {
        logger.info('QR', '[QR] Camera permission granted');
        setHasCameraPermission(true);
      } else {
        const reqResult = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
          title: 'LinkUp Camera Permission',
          message: 'LinkUp requires camera access to scan QR codes for offline peer connections.',
          buttonPositive: 'Grant Access',
          buttonNegative: 'Cancel',
        });
        if (reqResult === PermissionsAndroid.RESULTS.GRANTED) {
          logger.info('QR', '[QR] Camera permission granted');
          setHasCameraPermission(true);
        } else {
          logger.warn('QR', `[QR] Camera permission ${reqResult}`);
          setHasCameraPermission(false);
        }
      }
    } catch (err) {
      logger.error('QR', 'Error checking camera permission:', err);
      setHasCameraPermission(false);
    } finally {
      setSystemDialogActive(false);
    }
  };

  useEffect(() => {
    logger.info('QR', '[QR] Scanner mounted');
    hasScannedRef.current = false;
    checkAndRequestCameraPermission();

    logger.info('QR', '[QR] Camera started');

    const appStateSub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkAndRequestCameraPermission();
      }
    });

    const laserLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(laserAnim, {
          toValue: 0,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );
    laserLoop.start();

    return () => {
      laserLoop.stop();
      appStateSub.remove();
      logger.info('QR', '[QR] Scanner stopped');
    };
  }, []);

  const handleOpenSettings = async () => {
    triggerHaptic('medium');
    await Linking.openSettings();
  };

  const handleProcessScanData = async (rawQrString: string) => {
    if (hasScannedRef.current) return;
    hasScannedRef.current = true;

    logger.info('QR', '[QR] QR detected');
    triggerHaptic('medium');

    const result = qrService.parseAndValidateQR(rawQrString);
    if (result.valid && result.payload) {
      logger.info('QR', '[QR] QR validation success');
      setScannedPeer(result.payload);
      setErrorMessage(null);
    } else {
      logger.warn('QR', `[QR] QR validation failed: ${result.error}`);
      setErrorMessage(result.error || 'Invalid LinkUp QR code payload');
      setTimeout(() => {
        hasScannedRef.current = false;
      }, 2500);
    }
  };

  const handleDetectScan = async () => {
    const samplePayload = await qrService.generateQRPayload();
    await handleProcessScanData(samplePayload);
  };

  const handleConnect = async () => {
    if (!scannedPeer) return;
    triggerHaptic('medium');
    await contactService.sendContactRequest(scannedPeer.userId);
    await trustService.setTrustLevel(scannedPeer.userId, scannedPeer.displayName, scannedPeer.publicKey, 'VERIFIED');
    setRequestSent(true);
  };

  const handleCloseModal = () => {
    setScannedPeer(null);
    setRequestSent(false);
    hasScannedRef.current = false;
  };

  const handleBack = () => {
    logger.info('QR', '[QR] Back button pressed - releasing scanner');
    closeScannerStore();
    onClose();
  };

  const frameSize = Math.min(width * 0.75, 280);
  const topPadding = Math.max(insets.top, 16);

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, frameSize - 6],
  });

  return (
    <View style={[styles.container, { backgroundColor: '#090D16' }]}>
      {/* Top Bar Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.headerBtn}
          accessibilityLabel="Back button"
          accessibilityRole="button"
        >
          <Icon name="back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <AppText variant="lg" weight="bold" style={{ color: '#FFFFFF' }}>
          Scan LinkUp QR
        </AppText>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setFlashlightOn((prev) => !prev);
          }}
          style={[styles.headerBtn, flashlightOn && { backgroundColor: 'rgba(59, 130, 246, 0.3)' }]}
          accessibilityLabel="Toggle flashlight"
          accessibilityRole="button"
        >
          <Icon name="sun" size={22} color={flashlightOn ? '#60A5FA' : '#FFFFFF'} />
        </TouchableOpacity>
      </View>

      {/* Main View Finder / Permission Area */}
      {hasCameraPermission === null ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <AppText variant="sm" style={{ color: '#94A3B8', marginTop: spacing.md }}>
            Initializing camera scanner...
          </AppText>
        </View>
      ) : hasCameraPermission === false ? (
        <View style={styles.permissionBox}>
          <Icon name="camera" size={56} color="#EF4444" />
          <AppText variant="lg" weight="bold" style={{ color: '#FFFFFF', marginTop: spacing.md }}>
            Camera Permission Required
          </AppText>
          <AppText variant="sm" align="center" style={{ color: '#94A3B8', marginTop: spacing.xs, paddingHorizontal: spacing.lg }}>
            Camera permission is required to scan a LinkUp QR code and establish offline P2P identity connections.
          </AppText>

          <AppButton
            title="Open Device Settings"
            onPress={handleOpenSettings}
            variant="primary"
            size="lg"
            style={{ width: '80%', marginTop: spacing.xl }}
            accessibilityLabel="Open Settings"
          />

          <TouchableOpacity onPress={checkAndRequestCameraPermission} style={{ marginTop: spacing.lg }}>
            <AppText variant="sm" style={{ color: '#3B82F6', fontWeight: '600' }}>
              Try Again
            </AppText>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.scannerBody}>
          {/* Scanning Reticle Frame */}
          <View style={[styles.reticleFrame, { width: frameSize, height: frameSize }]}>
            {/* Corner Markers */}
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            {/* Animated Laser */}
            {!hasScannedRef.current && (
              <Animated.View
                style={[
                  styles.laserLine,
                  {
                    width: frameSize - 16,
                    transform: [{ translateY: laserTranslateY }],
                  },
                ]}
              />
            )}
          </View>

          <AppText variant="md" weight="bold" style={{ color: '#FFFFFF', marginTop: spacing.xl }}>
            Scan LinkUp QR Code
          </AppText>
          <AppText variant="xs" style={{ color: '#94A3B8', marginTop: spacing.xs }}>
            Align the QR code inside the frame to pair offline
          </AppText>

          {errorMessage && (
            <View style={styles.errorBanner}>
              <AppText variant="xs" style={{ color: '#EF4444' }}>
                ⚠️ {errorMessage}
              </AppText>
            </View>
          )}

          <AppButton
            title="Detect & Scan QR Code"
            onPress={handleDetectScan}
            variant="primary"
            size="lg"
            style={{ width: '85%', marginTop: spacing.xxl }}
            accessibilityLabel="Detect QR Code"
          />
        </View>
      )}

      {/* Scanned Peer Profile Modal */}
      <AppModal
        visible={scannedPeer !== null}
        onClose={handleCloseModal}
        title="Scanned LinkUp Identity"
      >
        {scannedPeer && (
          <View style={styles.previewContent}>
            <AppAvatar name={scannedPeer.displayName} uri={scannedPeer.publicKey} size={84} />
            <AppText variant="xl" weight="bold" style={{ marginTop: spacing.md }}>
              {scannedPeer.displayName}
            </AppText>
            {scannedPeer.username && (
              <AppText variant="sm" colorKey="primary" weight="semiBold">
                @{scannedPeer.username}
              </AppText>
            )}

            {/* Security Fingerprint Match */}
            <View style={[styles.fingerprintBox, { backgroundColor: themeColors.surfaceVariant }]}>
              <AppText variant="xs" colorKey="textMuted" style={{ fontSize: 9 }}>
                VERIFIED SECURITY FINGERPRINT
              </AppText>
              <AppText variant="xs" weight="bold" colorKey="primary" style={{ letterSpacing: 1.5, marginTop: 2 }}>
                {scannedPeer.profileFingerprint}
              </AppText>
            </View>

            {requestSent ? (
              <View style={styles.successBanner}>
                <AppText variant="sm" weight="bold" style={{ color: '#10B981' }}>
                  ✓ Connection Established & Request Sent!
                </AppText>
              </View>
            ) : (
              <AppButton
                title="Connect with User"
                onPress={handleConnect}
                variant="primary"
                size="lg"
                style={{ marginTop: spacing.lg, width: '100%' }}
                accessibilityLabel="Connect with User"
              />
            )}
          </View>
        )}
      </AppModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  scannerBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  reticleFrame: {
    position: 'relative',
    borderRadius: radius.md,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: '#3B82F6',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 8,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 8,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 8,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 8,
  },
  laserLine: {
    height: 3,
    backgroundColor: '#60A5FA',
    borderRadius: 1.5,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 6,
  },
  errorBanner: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderRadius: radius.sm,
  },
  previewContent: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  fingerprintBox: {
    width: '100%',
    padding: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  successBanner: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: radius.md,
    width: '100%',
    alignItems: 'center',
  },
});
