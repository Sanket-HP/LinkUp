import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import contactService from '../services/ContactService';
import cryptoService from '../../services/CryptoService';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface ContactSecurityScreenProps {
  userId: string;
  userName: string;
  userAvatar?: string;
  publicKey?: string;
  isVerified?: boolean;
  onClose: () => void;
}

export const ContactSecurityScreen: React.FC<ContactSecurityScreenProps> = ({
  userId,
  userName,
  userAvatar,
  publicKey,
  isVerified: initialVerified = false,
  onClose,
}) => {
  const [isVerified, setIsVerified] = useState(initialVerified);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const fingerprint = cryptoService.computeFingerprint(publicKey || `lk_pub_${userId}`);

  const handleVerify = async () => {
    await contactService.markContactVerified(userId);
    setIsVerified(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Contact Security Verification
        </AppText>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
        <AppAvatar name={userName} uri={userAvatar} size={80} />
        <AppText variant="lg" weight="bold" style={{ marginTop: spacing.md }}>
          {userName}
        </AppText>

        <View style={[styles.statusBadge, isVerified ? styles.verifiedBadge : styles.unverifiedBadge]}>
          <AppText variant="xs" weight="bold" style={{ color: isVerified ? '#10B981' : '#F59E0B' }}>
            {isVerified ? '🛡️ Verified Identity' : '⚠️ Unverified Contact'}
          </AppText>
        </View>

        {/* Security Fingerprint Box */}
        <View style={[styles.fingerprintBox, { backgroundColor: themeColors.surfaceVariant }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: 6 }}>
            PUBLIC KEY FINGERPRINT
          </AppText>
          <AppText variant="md" weight="bold" colorKey="primary" style={{ letterSpacing: 1.5 }}>
            {fingerprint}
          </AppText>
        </View>

        <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginTop: spacing.md }}>
          To verify identity out-of-band, compare this fingerprint with {userName}'s phone screen or scanned QR payload.
        </AppText>

        {!isVerified && (
          <AppButton
            title="Mark as Verified 🛡️"
            onPress={handleVerify}
            variant="primary"
            style={{ marginTop: spacing.lg, width: '100%' }}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  card: {
    marginTop: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
  },
  statusBadge: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    borderRadius: radius.xs,
  },
  verifiedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  unverifiedBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  fingerprintBox: {
    width: '100%',
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
});
