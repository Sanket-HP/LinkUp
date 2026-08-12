import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  Image,
  Animated,
  useWindowDimensions,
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
import { BRAND_ASSETS } from '../../constants/assets';

export const AuthLockScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();

    if (biometricEnabled && biometricAvailability.available && !usePasswordMode) {
      handleBiometricUnlock();
    }
  }, []);

  const handleBiometricUnlock = async () => {
    triggerHaptic('light');
    setErrorMessage(null);
    const success = await authenticateWithBiometric();
    if (!success) {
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
      style={[styles.container, { backgroundColor: isDark ? '#090D16' : '#F8FAFC' }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPadding, paddingBottom: insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          style={[
            styles.animatedWrapper,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Logo Header */}
          <View style={styles.headerBox}>
            <View style={[styles.logoCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <Image
                source={BRAND_ASSETS.appLogo}
                style={styles.brandLogoImage}
                resizeMode="contain"
              />
            </View>
            <AppText variant="huge" weight="bold" style={{ marginTop: spacing.md, textAlign: 'center' }}>
              Welcome Back
            </AppText>
            <AppText variant="sm" colorKey="textSecondary" align="center" style={{ marginTop: 6, maxWidth: 300 }}>
              Your LinkUp offline P2P vault is encrypted and protected.
            </AppText>
          </View>

          {/* User Identity Card */}
          <View style={[styles.userCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <AppAvatar name={userDisplayName || 'LinkUp User'} uri={userAvatar} size={72} />
            <AppText variant="lg" weight="bold" style={{ marginTop: spacing.md }}>
              {userDisplayName || 'LinkUp User'}
            </AppText>

            {/* Primary Action Section */}
            {!usePasswordMode && biometricAvailability.available ? (
              <View style={styles.actionBlock}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleBiometricUnlock}
                  style={[styles.biometricBtn, { backgroundColor: themeColors.primaryContainer, borderColor: themeColors.primary }]}
                >
                  <Icon name="shield" size={36} color={themeColors.primary} />
                  <AppText variant="sm" weight="bold" colorKey="primary" style={{ marginTop: spacing.xs }}>
                    Unlock LinkUp
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                    Tap to trigger Android Biometrics
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    triggerHaptic('light');
                    setUsePasswordMode(true);
                  }}
                  style={styles.secActionBtn}
                >
                  <AppText variant="xs" weight="bold" colorKey="primary">
                    Use password instead
                  </AppText>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.actionBlock}>
                <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.label}>
                  ENTER PASSWORD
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
                    <AppText variant="xs" weight="bold" style={{ color: '#EF4444' }}>
                      ⚠️ {errorMessage}
                    </AppText>
                  </View>
                )}

                <AppButton
                  title={isVerifying ? 'Verifying...' : 'Unlock LinkUp'}
                  onPress={handlePasswordUnlock}
                  disabled={isVerifying}
                  variant="primary"
                  size="lg"
                  fullWidth
                  style={{ marginTop: spacing.lg }}
                />

                {biometricAvailability.available && (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      triggerHaptic('light');
                      setUsePasswordMode(false);
                      handleBiometricUnlock();
                    }}
                    style={styles.secActionBtn}
                  >
                    <AppText variant="xs" weight="bold" colorKey="primary">
                      Use Android Biometrics
                    </AppText>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* Privacy Footnote */}
          <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginTop: spacing.xl, paddingHorizontal: spacing.lg }}>
            🔒 Local Salted Key Derivation. Zero secrets leave your device.
          </AppText>
        </Animated.View>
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
  },
  animatedWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  headerBox: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  logoCard: {
    width: 80,
    height: 80,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    padding: 8,
  },
  brandLogoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
  },
  userCard: {
    width: '100%',
    padding: spacing.xl,
    borderRadius: radius.xl,
    borderWidth: 1,
    alignItems: 'center',
    elevation: 2,
  },
  actionBlock: {
    width: '100%',
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  biometricBtn: {
    width: '100%',
    paddingVertical: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 110,
  },
  secActionBtn: {
    marginTop: spacing.lg,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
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
    minHeight: 50,
    width: '100%',
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: spacing.xs,
  },
  eyeBtn: {
    padding: spacing.xs,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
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
