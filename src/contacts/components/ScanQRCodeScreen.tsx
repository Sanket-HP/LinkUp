import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Linking,
  useWindowDimensions,
  ActivityIndicator,
  AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { AppModal } from '../../components/common/AppModal';
import { Icon } from '../../components/common/Icon';
import { LinkUpQRScannerNativeView } from './LinkUpQRScannerNativeView';
import qrService, { QRPayload } from '../services/QRService';
import contactService from '../services/ContactService';
import trustService from '../../services/TrustService';
import permissionService, { PermissionResultState } from '../../services/PermissionService';
import { useQRScanStore } from '../../store/qrScanStore';
import { useAuthStore } from '../../store/authStore';
import { useConversationStore } from '../../store/conversationStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { logger } from '../../utils/logger';
import { triggerHaptic } from '../../utils/haptics';

type ScannerState =
  | 'INITIALIZING'
  | 'PERMISSION_REQUIRED'
  | 'PERMISSION_DENIED'
  | 'CAMERA_READY'
  | 'SCANNING'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'INVALID_QR'
  | 'ERROR';

interface ScanQRCodeScreenProps {
  onClose: () => void;
  navigation?: any;
}

export const ScanQRCodeScreen: React.FC<ScanQRCodeScreenProps> = ({ onClose, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const setSystemDialogActive = useAuthStore((s) => s.setSystemDialogActive);
  const closeScannerStore = useQRScanStore((s) => s.closeScanner);

  const getOrCreateConversation = useConversationStore((s) => s.getOrCreateConversation);
  const setActiveConversationId = useConversationStore((s) => s.setActiveConversationId);

  const [scannerState, setScannerState] = useState<ScannerState>('INITIALIZING');
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [scannedPeer, setScannedPeer] = useState<QRPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [connectionSuccess, setConnectionSuccess] = useState(false);

  const scanLockedRef = useRef(false);
  const laserAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const screenFadeAnim = useRef(new Animated.Value(0)).current;

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const checkCameraPermissions = async () => {
    logger.info('QRScanner', 'Checking camera permissions');
    setScannerState('INITIALIZING');
    setSystemDialogActive(true);

    try {
      const permResult: PermissionResultState = await permissionService.checkCameraPermissionResult();
      setSystemDialogActive(false);

      if (permResult === 'GRANTED') {
        logger.info('QRScanner', 'Camera permission granted');
        setScannerState('CAMERA_READY');
        setTimeout(() => {
          setScannerState('SCANNING');
          logger.info('QRScanner', 'Camera initialized & scanning active');
        }, 300);
      } else if (permResult === 'NEVER_ASK_AGAIN') {
        logger.warn('QRScanner', 'Camera permission restricted (NEVER_ASK_AGAIN)');
        setScannerState('PERMISSION_DENIED');
      } else {
        logger.warn('QRScanner', 'Camera permission denied');
        setScannerState('PERMISSION_REQUIRED');
      }
    } catch (err) {
      setSystemDialogActive(false);
      logger.error('QRScanner', 'Camera initialization failed:', err);
      setScannerState('ERROR');
      setErrorMessage('Failed to initialize camera module.');
    }
  };

  useEffect(() => {
    logger.info('QRScanner', 'ScanQRCodeScreen mounted');
    scanLockedRef.current = false;

    Animated.timing(screenFadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();

    checkCameraPermissions();

    const appStateSub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkCameraPermissions();
      } else if (nextAppState === 'background' || nextAppState === 'inactive') {
        logger.info('QRScanner', 'App backgrounded - pausing camera session');
        scanLockedRef.current = true;
      }
    });

    // Laser loop animation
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

    // Pulse loop animation
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    return () => {
      laserLoop.stop();
      pulseLoop.stop();
      appStateSub.remove();
      logger.info('QRScanner', 'ScanQRCodeScreen unmounted - camera released');
    };
  }, []);

  const handleOpenSettings = async () => {
    triggerHaptic('medium');
    await permissionService.openSettings();
  };

  const handleProcessScanData = async (rawQrString: string) => {
    if (scanLockedRef.current) return;
    scanLockedRef.current = true;

    logger.info('QRScanner', 'QR detected');
    triggerHaptic('medium');
    setScannerState('PROCESSING');

    const result = qrService.parseAndValidateQR(rawQrString);
    if (result.valid && result.payload) {
      logger.info('QRScanner', 'QR payload validated');
      setScannedPeer(result.payload);
      setErrorMessage(null);
      setScannerState('SUCCESS');
    } else {
      logger.warn('QRScanner', `QR validation failed: ${result.error}`);
      triggerHaptic('warning');
      setErrorMessage(result.error || 'Invalid LinkUp QR Code');
      setScannerState('INVALID_QR');
    }
  };

  const handleRetry = () => {
    triggerHaptic('light');
    scanLockedRef.current = false;
    setErrorMessage(null);
    setScannedPeer(null);
    setConnectionSuccess(false);
    setScannerState('SCANNING');
  };

  const handleNativeScan = (event: { nativeEvent: { qrData: string } }) => {
    const rawQr = event.nativeEvent.qrData;
    if (rawQr) {
      handleProcessScanData(rawQr);
    }
  };

  const handleNativeError = (event: { nativeEvent: { error: string } }) => {
    logger.error('QRScanner', 'Camera native error:', event.nativeEvent.error);
    setScannerState('ERROR');
    setErrorMessage('Camera error: ' + event.nativeEvent.error);
  };

  const handleConnect = async () => {
    if (!scannedPeer) return;
    triggerHaptic('medium');
    setScannerState('PROCESSING');

    try {
      await contactService.sendContactRequest(scannedPeer.userId);
      await trustService.setTrustLevel(
        scannedPeer.userId,
        scannedPeer.displayName,
        scannedPeer.publicKey,
        'VERIFIED'
      );

      logger.info('QRScanner', `Peer added successfully: ${scannedPeer.displayName}`);
      setConnectionSuccess(true);
      setScannerState('SUCCESS');
    } catch (err) {
      logger.error('QRScanner', 'Failed to connect scanned peer:', err);
      setErrorMessage('Failed to establish identity link with peer.');
      setScannerState('ERROR');
    }
  };

  const handleStartChat = () => {
    if (!scannedPeer) return;
    triggerHaptic('medium');

    const peerObj = {
      id: scannedPeer.userId,
      deviceId: scannedPeer.deviceId,
      name: scannedPeer.displayName,
      username: scannedPeer.username || scannedPeer.displayName,
      avatar: '',
      bio: 'LinkUp verified QR identity',
      distanceMeters: 1,
      status: 'connected' as const,
      signalStrength: 'good' as const,
      rssi: -50,
      lastSeen: Date.now(),
      publicKey: scannedPeer.publicKey,
    };

    const conv = getOrCreateConversation(peerObj);
    setActiveConversationId(conv.id);

    handleBack();
    if (navigation) {
      navigation.navigate('Chat', { conversationId: conv.id, peer: peerObj });
    }
  };

  const handleCloseModal = () => {
    setScannedPeer(null);
    setConnectionSuccess(false);
    handleRetry();
  };

  const handleBack = () => {
    logger.info('QRScanner', 'Closing QR scanner');
    scanLockedRef.current = true;
    closeScannerStore();
    onClose();
  };

  const isLandscape = width > height;
  const topPadding = Math.max(insets.top, 16);
  const bottomPadding = Math.max(insets.bottom, 20);

  const availableHeight = height - topPadding - bottomPadding - 160;
  const maxFrame = isLandscape ? Math.min(availableHeight, width * 0.45) : Math.min(width * 0.75, availableHeight);
  const frameSize = Math.max(200, Math.floor(Math.min(maxFrame, 320)));

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, frameSize - 8],
  });

  return (
    <Animated.View style={[styles.container, { opacity: screenFadeAnim }]}>
      {/* Top Bar Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.headerBtn}
          accessibilityLabel="Close scanner"
          accessibilityRole="button"
        >
          <Icon name="back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <AppText variant="lg" weight="bold" style={{ color: '#FFFFFF' }}>
          Scan QR Code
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

      {/* Camera / Permission / Error Content */}
      <View style={styles.contentBody}>
        {scannerState === 'INITIALIZING' ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#3B82F6" />
            <AppText variant="sm" style={{ color: '#94A3B8', marginTop: spacing.md }}>
              Initializing camera scanner...
            </AppText>
          </View>
        ) : scannerState === 'PERMISSION_DENIED' || scannerState === 'PERMISSION_REQUIRED' ? (
          <View style={styles.permissionBox}>
            <Icon name="camera" size={56} color="#EF4444" />
            <AppText variant="lg" weight="bold" style={{ color: '#FFFFFF', marginTop: spacing.md }}>
              Camera Permission Required
            </AppText>
            <AppText variant="sm" align="center" style={{ color: '#94A3B8', marginTop: spacing.xs, paddingHorizontal: spacing.lg }}>
              Camera permission is required to scan a LinkUp QR code and establish offline P2P identity connections.
            </AppText>

            {scannerState === 'PERMISSION_DENIED' ? (
              <AppButton
                title="Open Device Settings"
                onPress={handleOpenSettings}
                variant="primary"
                size="lg"
                style={{ width: '80%', marginTop: spacing.xl }}
                accessibilityLabel="Open Settings"
              />
            ) : (
              <AppButton
                title="Grant Camera Access"
                onPress={checkCameraPermissions}
                variant="primary"
                size="lg"
                style={{ width: '80%', marginTop: spacing.xl }}
                accessibilityLabel="Grant Access"
              />
            )}
          </View>
        ) : (
          <View style={styles.scannerBody}>
            {/* Native Camera Preview & Reticle Overlay */}
            <View style={[styles.cameraContainer, { width: frameSize, height: frameSize }]}>
              {(scannerState === 'SCANNING' || scannerState === 'CAMERA_READY' || scannerState === 'PROCESSING') && (
                <LinkUpQRScannerNativeView
                  active={scannerState === 'SCANNING' || scannerState === 'CAMERA_READY'}
                  torch={flashlightOn}
                  onQRScanned={handleNativeScan}
                  onCameraError={handleNativeError}
                  style={StyleSheet.absoluteFill}
                />
              )}

              {/* Reticle Frame Corner Markers */}
              <Animated.View
                style={[
                  styles.reticleOverlay,
                  {
                    transform: [{ scale: pulseAnim }],
                    borderColor: scannerState === 'INVALID_QR' ? '#EF4444' : '#3B82F6',
                  },
                ]}
              >
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />

                {/* Vertical Laser Line */}
                {scannerState === 'SCANNING' && (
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
              </Animated.View>
            </View>

            {/* Instruction Text */}
            <AppText variant="md" weight="bold" style={{ color: '#FFFFFF', marginTop: spacing.xl }}>
              Point your camera at a LinkUp QR code
            </AppText>
            <AppText variant="xs" style={{ color: '#94A3B8', marginTop: spacing.xs, textAlign: 'center' }}>
              Align the code inside the frame to establish a verified offline link
            </AppText>

            {/* Inline Error Banner */}
            {scannerState === 'INVALID_QR' && (
              <View style={styles.errorBanner}>
                <AppText variant="xs" weight="bold" style={{ color: '#EF4444' }}>
                  ⚠️ {errorMessage || 'Invalid LinkUp QR Code'}
                </AppText>
              </View>
            )}

            {scannerState === 'PROCESSING' && (
              <View style={styles.processingBanner}>
                <ActivityIndicator size="small" color="#3B82F6" style={{ marginRight: 8 }} />
                <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>
                  Validating LinkUp QR Payload...
                </AppText>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Bottom Bar Action Controls */}
      <View style={[styles.footerBar, { paddingBottom: bottomPadding }]}>
        {scannerState === 'INVALID_QR' ? (
          <AppButton
            title="Tap to Retry Scan"
            onPress={handleRetry}
            variant="primary"
            size="lg"
            style={{ width: '85%' }}
            accessibilityLabel="Retry Scan"
          />
        ) : (
          <AppButton
            title="Cancel"
            onPress={handleBack}
            variant="outline"
            size="md"
            style={{ width: '60%' }}
            accessibilityLabel="Cancel Scanner"
          />
        )}
      </View>

      {/* Scanned Identity Modal */}
      <AppModal
        visible={scannedPeer !== null && (scannerState === 'SUCCESS' || connectionSuccess)}
        onClose={handleCloseModal}
        title="LinkUp Verified Identity"
      >
        {scannedPeer && (
          <View style={styles.previewContent}>
            <AppAvatar name={scannedPeer.displayName} size={84} />
            <AppText variant="xl" weight="bold" style={{ marginTop: spacing.md }}>
              Connected to {scannedPeer.displayName}
            </AppText>
            {scannedPeer.username && (
              <AppText variant="sm" colorKey="primary" weight="semiBold">
                @{scannedPeer.username}
              </AppText>
            )}

            {/* Fingerprint Badge */}
            <View style={[styles.fingerprintBox, { backgroundColor: themeColors.surfaceVariant }]}>
              <AppText variant="xs" colorKey="textMuted" style={{ fontSize: 9 }}>
                PUBLIC IDENTITY FINGERPRINT
              </AppText>
              <AppText variant="xs" weight="bold" colorKey="primary" style={{ letterSpacing: 1.5, marginTop: 2 }}>
                {scannedPeer.profileFingerprint}
              </AppText>
            </View>

            {connectionSuccess ? (
              <View style={{ width: '100%', alignItems: 'center' }}>
                <View style={styles.successBanner}>
                  <AppText variant="sm" weight="bold" style={{ color: '#10B981' }}>
                    ✓ Connected to LinkUp peer {scannedPeer.displayName}
                  </AppText>
                </View>

                <AppButton
                  title="Start Chat"
                  onPress={handleStartChat}
                  variant="primary"
                  size="lg"
                  style={{ marginTop: spacing.md, width: '100%' }}
                  accessibilityLabel="Start Chat"
                />
              </View>
            ) : (
              <AppButton
                title="Connect with Peer"
                onPress={handleConnect}
                variant="primary"
                size="lg"
                style={{ marginTop: spacing.lg, width: '100%' }}
                accessibilityLabel="Connect with Peer"
              />
            )}
          </View>
        )}
      </AppModal>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090D16',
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
  contentBody: {
    flex: 1,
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
  cameraContainer: {
    position: 'relative',
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: '#020617',
  },
  reticleOverlay: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.lg,
    borderWidth: 1,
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
    marginLeft: 8,
  },
  errorBanner: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderRadius: radius.md,
  },
  processingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: radius.md,
  },
  footerBar: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xs,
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
    marginBottom: spacing.md,
  },
  successBanner: {
    padding: spacing.md,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: radius.md,
    width: '100%',
    alignItems: 'center',
  },
});
