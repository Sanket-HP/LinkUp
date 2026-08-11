import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Share,
  Alert,
  useWindowDimensions,
  ScrollView,
  NativeModules,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { QRCodeView } from '../../components/common/QRCodeView';
import { Icon } from '../../components/common/Icon';
import qrService from '../services/QRService';
import identityService from '../../services/IdentityService';
import cryptoService from '../../services/CryptoService';
import keyStoreService from '../../services/KeyStoreService';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';
import { logger } from '../../utils/logger';

interface MyQRCodeScreenProps {
  onClose: () => void;
}

export const MyQRCodeScreen: React.FC<MyQRCodeScreenProps> = ({ onClose }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [userName, setUserName] = useState('User');
  const [userAvatar, setUserAvatar] = useState<string | undefined>();
  const [linkupId, setLinkupId] = useState('');
  const [userId, setUserId] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [qrCodeData, setQrCodeData] = useState('');
  const [saveState, setSaveState] = useState<'IDLE' | 'SAVING' | 'SAVED' | 'FAILED'>('IDLE');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const loadIdentity = async () => {
    const { user, identity } = await identityService.getOrInitializeIdentity();
    setUserName(user.displayName || user.name);
    setUserAvatar(user.avatar);
    setUserId(user.id);
    setLinkupId(user.username || `@${user.id.slice(-6)}`);

    const pubKey = identity.publicKey || `lk_pub_${identity.id}`;
    const fingerprint = keyStoreService.getPublicKeyFingerprintSync() || 'UNVERIFIED';
    setFingerprint(fingerprint);

    const payload = await qrService.generateQRPayload();
    setQrCodeData(payload);
  };

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();

    loadIdentity();
  }, []);

  const handleRefresh = async () => {
    triggerHaptic('light');
    setSaveState('IDLE');
    setSaveMessage(null);
    await loadIdentity();
  };

  const handleShare = async () => {
    triggerHaptic('medium');
    try {
      await Share.share({
        title: 'Connect with me on LinkUp',
        message: `Connect with ${userName} (${linkupId}) on LinkUp offline P2P mesh!\nFingerprint: ${fingerprint}`,
      });
    } catch (err) {
      logger.warn('MyQR', 'Share error:', err);
    }
  };

  const handleSave = async () => {
    if (!qrCodeData) return;
    triggerHaptic('medium');
    setSaveState('SAVING');
    setSaveMessage('Saving QR...');

    try {
      const fileName = `LinkUp_QR_${userId.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}.png`;
      const resultUri = await NativeModules.LinkUpCallModule.saveQRPngToGallery(qrCodeData, fileName);
      
      setSaveState('SAVED');
      setSaveMessage('✓ QR saved successfully to Pictures/LinkUp!');
      logger.info('MyQR', `QR PNG image saved successfully: ${resultUri}`);
      
      setTimeout(() => {
        setSaveState('IDLE');
        setSaveMessage(null);
      }, 4000);
    } catch (err: any) {
      setSaveState('FAILED');
      setSaveMessage('Unable to save QR. Please try again.');
      logger.error('MyQR', 'Failed to save QR PNG to gallery:', err);
    }
  };

  const isLandscape = width > height;
  const maxQrDimension = isLandscape ? Math.min(height * 0.42, 220) : Math.min(width * 0.65, 260);
  const qrSize = Math.max(160, Math.floor(maxQrDimension));
  const cardWidth = isLandscape ? Math.min(width * 0.7, 500) : Math.min(width * 0.92, 420);
  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: topPadding, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeBtn}
          accessibilityLabel="Close My QR screen"
          accessibilityRole="button"
        >
          <Icon name="close" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          MY LINKUP QR
        </AppText>
        <TouchableOpacity onPress={handleRefresh} style={styles.closeBtn} accessibilityLabel="Refresh QR">
          <Icon name="refresh" size={20} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <AppText variant="xs" colorKey="textMuted" align="center" style={styles.subtitle}>
          Let someone scan this code to connect with you offline
        </AppText>

        {/* Animated Centered QR Card */}
        <Animated.View
          style={[
            styles.card,
            {
              width: cardWidth,
              backgroundColor: themeColors.surface,
              borderColor: themeColors.border,
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <AppAvatar name={userName} uri={userAvatar} size={76} />
          <AppText variant="xl" weight="bold" style={{ marginTop: spacing.sm }}>
            {userName}
          </AppText>
          <AppText variant="sm" colorKey="primary" weight="semiBold">
            {linkupId}
          </AppText>

          {/* QR Code Container */}
          <View style={styles.qrContainer}>
            {qrCodeData ? (
              <QRCodeView
                value={qrCodeData}
                size={qrSize}
                color={isDark ? '#FFFFFF' : '#0F172A'}
                backgroundColor={isDark ? '#1E293B' : '#F8FAFC'}
                userAvatar={userAvatar}
                userName={userName}
              />
            ) : (
              <View style={[styles.qrPlaceholder, { width: qrSize, height: qrSize }]}>
                <ActivityIndicator size="small" color={themeColors.primary} />
                <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 8 }}>
                  Generating QR...
                </AppText>
              </View>
            )}
          </View>

          <AppText variant="xs" colorKey="textMuted" style={{ marginTop: spacing.xs }}>
            Scan to Connect Offline
          </AppText>

          {/* Fingerprint Badge */}
          <View style={[styles.fingerprintBox, { backgroundColor: themeColors.surfaceVariant }]}>
            <AppText variant="xs" colorKey="textMuted" style={{ fontSize: 9 }}>
              PUBLIC IDENTITY FINGERPRINT
            </AppText>
            <AppText variant="xs" weight="bold" colorKey="primary" style={{ letterSpacing: 1.5, marginTop: 2 }}>
              {fingerprint || 'A7C4-91D2-38F1-72AB'}
            </AppText>
          </View>
        </Animated.View>

        {/* Save Status Banner */}
        {saveMessage && (
          <View style={[styles.statusBanner, { backgroundColor: saveState === 'SAVED' ? 'rgba(16, 185, 129, 0.15)' : saveState === 'FAILED' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)', width: cardWidth }]}>
            {saveState === 'SAVING' && <ActivityIndicator size="small" color="#3B82F6" style={{ marginRight: 8 }} />}
            <AppText
              variant="xs"
              weight="bold"
              style={{ color: saveState === 'SAVED' ? '#10B981' : saveState === 'FAILED' ? '#EF4444' : '#3B82F6' }}
            >
              {saveMessage}
            </AppText>
          </View>
        )}

        {/* Buttons Row */}
        <View style={[styles.buttonsRow, { width: cardWidth }]}>
          <AppButton
            title="Share"
            onPress={handleShare}
            variant="outline"
            size="md"
            style={{ flex: 1, marginRight: spacing.xs }}
            leftIcon={<Icon name="send" size={16} color={themeColors.text} />}
            accessibilityLabel="Share QR Code"
          />
          <AppButton
            title={saveState === 'SAVING' ? 'Saving...' : saveState === 'SAVED' ? 'Saved' : 'Save QR'}
            onPress={handleSave}
            variant="outline"
            size="md"
            style={{ flex: 1, marginLeft: spacing.xs }}
            leftIcon={<Icon name="check" size={16} color={saveState === 'SAVED' ? '#10B981' : themeColors.text} />}
            accessibilityLabel="Save QR Code"
          />
        </View>

        <AppButton
          title="Done"
          onPress={onClose}
          variant="primary"
          size="lg"
          style={{ width: cardWidth, marginTop: spacing.md, marginBottom: spacing.xl }}
          accessibilityLabel="Done"
        />
      </ScrollView>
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
    borderBottomWidth: 1,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  subtitle: {
    marginBottom: spacing.md,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  qrContainer: {
    marginVertical: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(148, 163, 184, 0.1)',
    borderRadius: radius.md,
  },
  fingerprintBox: {
    width: '100%',
    padding: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  buttonsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
});
