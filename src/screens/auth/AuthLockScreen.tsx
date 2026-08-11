import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';
import { triggerHaptic } from '../../utils/haptics';

export const AuthLockScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const userDisplayName = useAuthStore((s) => s.userDisplayName);
  const userAvatar = useAuthStore((s) => s.userAvatar);
  const biometricEnabled = useAuthStore((s) => s.biometricEnabled);
  const biometricAvailability = useAuthStore((s) => s.biometricAvailability);
  const authenticateWithBiometric = useAuthStore((s) => s.authenticateWithBiometric);
  const authenticateWithPassword = useAuthStore((s) => s.authenticateWithPassword);

  const [usePasswordMode, setUsePasswordMode] = useState(!biometricEnabled || !biometricAvailability.available);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  // Auto-trigger Android Biometric Prompt on launch if biometric is enabled
  useEffect(() => {
    if (biometricEnabled && biometricAvailability.available && !usePasswordMode) {
      handleBiometricUnlock();
    }
  }, []);

  const handleBiometricUnlock = async () => {
    triggerHaptic('light');
    setErrorMessage(null);
    const success = await authenticateWithBiometric();
    if (!success) {
      // If biometric prompt was cancelled or failed, reveal password option
      setUsePasswordMode(true);
    }
  };

  const handlePasswordUnlock = async () => {
    setErrorMessage(null);
    if (!password) {
      setErrorMessage('Please enter your password.');
      triggerHaptic('medium');
      return;
    }

    triggerHaptic('light');
    setIsVerifying(true);

    const success = await authenticateWithPassword(password);
    setIsVerifying(false);

    if (!success) {
      triggerHaptic('medium');
      setErrorMessage('Incorrect password.');
      setPassword('');
    }
  };

  const topPadding = Math.max(insets.top, 24);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: themeColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding }]} showsVerticalScrollIndicator={false}>
        {/* Brand Header */}
        <View style={styles.headerBox}>
          <View style={[styles.brandBadge, { backgroundColor: themeColors.primaryContainer }]}>
            <Icon name="shield" size={36} color={themeColors.primary} />
          </View>
          <AppText variant="display" weight="bold" style={{ marginTop: spacing.md }}>
            Welcome Back
          </AppText>
          <AppText variant="sm" colorKey="textSecondary" align="center" style={{ marginTop: 4 }}>
            LinkUp is locked for your privacy.
          </AppText>
        </View>

        {/* User Identity Card */}
        <View style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppAvatar name={userDisplayName} uri={userAvatar} size={72} />
          <AppText variant="lg" weight="bold" style={{ marginTop: spacing.md }}>
            {userDisplayName}
          </AppText>

          {/* Biometric Unlock Primary View */}
          {!usePasswordMode && biometricAvailability.available ? (
            <View style={styles.biometricSection}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleBiometricUnlock}
                accessibilityLabel="Unlock LinkUp with Biometrics"
                accessibilityRole="button"
                style={[styles.biometricBtn, { backgroundColor: themeColors.primaryContainer, borderColor: themeColors.primary }]}
              >
                <Icon name="shield" size={40} color={themeColors.primary} />
                <AppText variant="sm" weight="bold" colorKey="primary" style={{ marginTop: spacing.xs }}>
                  Unlock LinkUp
                </AppText>
                <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                  Tap to trigger Android Biometric
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  triggerHaptic('light');
                  setUsePasswordMode(true);
                }}
                style={{ marginTop: spacing.lg }}
              >
                <AppText variant="xs" weight="semiBold" colorKey="primary">
                  Use password instead
                </AppText>
              </TouchableOpacity>
            </View>
          ) : (
            /* Password Unlock View */
            <View style={styles.passwordSection}>
              <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.label}>
                ENTER PASSWORD TO UNLOCK
              </AppText>

              <View style={[styles.inputBox, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
                <Icon name="lock" size={18} color={themeColors.textMuted} style={{ marginRight: spacing.xs }} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter password"
                  placeholderTextColor={themeColors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  style={[styles.input, { color: themeColors.text }]}
                />
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeBtn}
                >
                  <Icon name={showPassword ? 'sun' : 'moon'} size={18} color={themeColors.primary} />
                </TouchableOpacity>
              </View>

              {errorMessage && (
                <View style={styles.errorBox}>
                  <AppText variant="xs" weight="semiBold" style={{ color: '#EF4444' }}>
                    ⚠️ {errorMessage}
                  </AppText>
                </View>
              )}

              <AppButton
                title={isVerifying ? 'Verifying Password...' : 'Unlock LinkUp'}
                onPress={handlePasswordUnlock}
                disabled={isVerifying}
                variant="primary"
                style={{ marginTop: spacing.lg, width: '100%' }}
              />

              {biometricAvailability.available && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    triggerHaptic('light');
                    setUsePasswordMode(false);
                    handleBiometricUnlock();
                  }}
                  style={{ marginTop: spacing.md }}
                >
                  <AppText variant="xs" weight="semiBold" colorKey="primary">
                    Use biometric unlock
                  </AppText>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginTop: spacing.xl, paddingHorizontal: spacing.lg }}>
          🔒 Passwords are key-derived locally with salt & PBKDF2. Zero plaintext passwords or identity secrets leave your device.
        </AppText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerBox: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  brandBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  biometricSection: {
    alignItems: 'center',
    width: '100%',
    marginTop: spacing.lg,
  },
  biometricBtn: {
    width: '100%',
    paddingVertical: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passwordSection: {
    width: '100%',
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  label: {
    alignSelf: 'flex-start',
    letterSpacing: 0.5,
    marginBottom: spacing.xxs,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    minHeight: 46,
    width: '100%',
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: spacing.xs,
  },
  eyeBtn: {
    padding: spacing.xs,
  },
  errorBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: radius.sm,
    width: '100%',
    alignItems: 'center',
  },
});
