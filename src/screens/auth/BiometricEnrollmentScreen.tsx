import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';
import { triggerHaptic } from '../../utils/haptics';

export const BiometricEnrollmentScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const setBiometricEnabled = useAuthStore((s) => s.setBiometricEnabled);
  const bioAvailability = useAuthStore((s) => s.biometricAvailability);
  const authenticateWithBiometric = useAuthStore((s) => s.authenticateWithBiometric);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const handleEnableBiometrics = async () => {
    triggerHaptic('light');
    if (!bioAvailability.available) {
      // Hardware not available or biometrics not enrolled
      setBiometricEnabled(false);
      return;
    }

    const success = await authenticateWithBiometric();
    if (success) {
      setBiometricEnabled(true);
    }
  };

  const handleSkip = async () => {
    triggerHaptic('light');
    setBiometricEnabled(false);
  };

  const topPadding = Math.max(insets.top, 24);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background, paddingTop: topPadding }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Main Card */}
        <View style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={[styles.iconBox, { backgroundColor: themeColors.primaryContainer }]}>
            <Icon name="shield" size={42} color={themeColors.primary} />
          </View>

          <AppText variant="display" weight="bold" align="center" style={{ marginTop: spacing.lg }}>
            Secure Your LinkUp Account
          </AppText>

          <AppText variant="sm" colorKey="textSecondary" align="center" style={{ marginTop: spacing.xs }}>
            Use your device biometric (Fingerprint, Face, or PIN) to unlock LinkUp faster and securely.
          </AppText>

          {/* Status Message based on Android Hardware Query */}
          {!bioAvailability.available ? (
            <View style={styles.warningBanner}>
              <AppText variant="xs" align="center" style={{ color: '#F59E0B' }}>
                ⚠️ {bioAvailability.status === 'NO_HARDWARE'
                  ? 'Biometric hardware is not available on this device.'
                  : bioAvailability.status === 'NONE_ENROLLED'
                  ? 'No biometrics are enrolled on your Android device. You can set them up in Android Settings anytime.'
                  : 'Biometric authentication is not currently available.'}
              </AppText>
            </View>
          ) : (
            <View style={styles.featureBox}>
              <View style={styles.featureRow}>
                <Icon name="shield" size={18} color={themeColors.primary} style={{ marginRight: spacing.xs }} />
                <AppText variant="xs" colorKey="textSecondary" style={{ flex: 1 }}>
                  Biometrics remain strictly inside Android KeyStore security chips. Zero fingerprint data is stored by LinkUp.
                </AppText>
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <AppButton
            title={bioAvailability.available ? 'Enable Biometric Unlock' : 'Continue with Password Only'}
            onPress={handleEnableBiometrics}
            variant="primary"
            style={{ marginTop: spacing.xl, width: '100%' }}
          />

          {bioAvailability.available && (
            <AppButton
              title="Not Now"
              onPress={handleSkip}
              variant="ghost"
              style={{ marginTop: spacing.sm, width: '100%' }}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xl,
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningBanner: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderRadius: radius.md,
    width: '100%',
  },
  featureBox: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    borderRadius: radius.md,
    width: '100%',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
