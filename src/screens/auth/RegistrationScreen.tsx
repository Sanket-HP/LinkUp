import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';
import authService, { PasswordStrength } from '../../services/AuthService';
import { triggerHaptic } from '../../utils/haptics';

export const RegistrationScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const registerUser = useAuthStore((s) => s.registerUser);

  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const strengthInfo = authService.evaluatePasswordStrength(password);

  const getStrengthColor = (strength: PasswordStrength) => {
    switch (strength) {
      case 'weak':
        return '#EF4444';
      case 'fair':
        return '#F59E0B';
      case 'strong':
        return '#3B82F6';
      case 'very_strong':
        return '#10B981';
      default:
        return themeColors.textMuted;
    }
  };

  const handleRegister = async () => {
    setErrorMessage(null);
    const trimmedName = displayName.trim();

    if (!trimmedName) {
      setErrorMessage('Please enter a display name.');
      triggerHaptic('medium');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must contain at least 8 characters.');
      triggerHaptic('medium');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      triggerHaptic('medium');
      return;
    }

    triggerHaptic('light');
    setIsSubmitting(true);

    const success = await registerUser(trimmedName, password);
    setIsSubmitting(false);

    if (!success) {
      setErrorMessage('Failed to create account. Please try again.');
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
        <View style={styles.brandHeader}>
          <View style={[styles.logoBadge, { backgroundColor: themeColors.primaryContainer }]}>
            <Icon name="shield" size={32} color={themeColors.primary} />
          </View>
          <AppText variant="display" weight="bold" style={{ marginTop: spacing.md }}>
            Welcome to LinkUp
          </AppText>
          <AppText variant="sm" colorKey="textSecondary" align="center" style={{ marginTop: spacing.xs, paddingHorizontal: spacing.md }}>
            Private communication. Directly between your devices over encrypted P2P mesh.
          </AppText>
        </View>

        {/* Card Form */}
        <View style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="md" weight="bold" style={{ marginBottom: spacing.md }}>
            Create Your Local Identity
          </AppText>

          {/* Display Name Input */}
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.label}>
            DISPLAY NAME
          </AppText>
          <View style={[styles.inputBox, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
            <Icon name="contacts" size={18} color={themeColors.textMuted} style={{ marginRight: spacing.xs }} />
            <AppText
              variant="md"
              style={styles.inputText}
              numberOfLines={1}
            >
              {displayName}
            </AppText>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {}}
              style={{ flex: 1 }}
            >
              {/* Native TextInput */}
              <View style={styles.nativeInputWrap}>
                <React.Fragment>
                  <TextInputWrapper
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="e.g. Alex Rivera"
                    textColor={themeColors.text}
                    placeholderColor={themeColors.textMuted}
                  />
                </React.Fragment>
              </View>
            </TouchableOpacity>
          </View>

          {/* Password Input */}
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={[styles.label, { marginTop: spacing.md }]}>
            PASSWORD (MINIMUM 8 CHARACTERS)
          </AppText>
          <View style={[styles.inputBox, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
            <Icon name="lock" size={18} color={themeColors.textMuted} style={{ marginRight: spacing.xs }} />
            <TextInputWrapper
              value={password}
              onChangeText={setPassword}
              placeholder="Enter strong password"
              secureTextEntry={!showPassword}
              textColor={themeColors.text}
              placeholderColor={themeColors.textMuted}
            />
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeBtn}
            >
              <Icon name={showPassword ? 'sun' : 'moon'} size={18} color={themeColors.primary} />
            </TouchableOpacity>
          </View>

          {/* Password Strength Progress Bar */}
          {password.length > 0 && (
            <View style={styles.strengthContainer}>
              <View style={styles.strengthTrack}>
                <View
                  style={[
                    styles.strengthFill,
                    {
                      width: `${strengthInfo.scorePercent}%`,
                      backgroundColor: getStrengthColor(strengthInfo.strength),
                    },
                  ]}
                />
              </View>
              <AppText variant="xs" weight="bold" style={{ color: getStrengthColor(strengthInfo.strength), marginTop: 4 }}>
                Password strength: {strengthInfo.label}
              </AppText>
            </View>
          )}

          {/* Confirm Password Input */}
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={[styles.label, { marginTop: spacing.md }]}>
            CONFIRM PASSWORD
          </AppText>
          <View style={[styles.inputBox, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
            <Icon name="lock" size={18} color={themeColors.textMuted} style={{ marginRight: spacing.xs }} />
            <TextInputWrapper
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
              secureTextEntry={!showConfirmPassword}
              textColor={themeColors.text}
              placeholderColor={themeColors.textMuted}
            />
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              style={styles.eyeBtn}
            >
              <Icon name={showConfirmPassword ? 'sun' : 'moon'} size={18} color={themeColors.primary} />
            </TouchableOpacity>
          </View>

          {/* Validation Error Announcement */}
          {errorMessage && (
            <View style={styles.errorBox}>
              <AppText variant="xs" weight="semiBold" style={{ color: '#EF4444' }}>
                ⚠️ {errorMessage}
              </AppText>
            </View>
          )}

          {/* Submit Button */}
          <AppButton
            title={isSubmitting ? 'Creating Secure Account...' : 'Create Account & Continue'}
            onPress={handleRegister}
            disabled={isSubmitting}
            variant="primary"
            style={{ marginTop: spacing.xl }}
          />
        </View>

        <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginVertical: spacing.xl, paddingHorizontal: spacing.lg }}>
          🔒 Passwords are key-derived locally with salt & PBKDF2. Zero plaintext passwords or identity secrets leave your device.
        </AppText>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// Inline helper component for clean TextInput rendering
import { TextInput } from 'react-native';

const TextInputWrapper: React.FC<{
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
  textColor: string;
  placeholderColor: string;
}> = ({ value, onChangeText, placeholder, secureTextEntry, textColor, placeholderColor }) => (
  <TextInput
    value={value}
    onChangeText={onChangeText}
    placeholder={placeholder}
    placeholderTextColor={placeholderColor}
    secureTextEntry={secureTextEntry}
    autoCapitalize="none"
    autoCorrect={false}
    style={{
      flex: 1,
      color: textColor,
      fontSize: 14,
      paddingVertical: spacing.xs,
    }}
  />
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  brandHeader: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  label: {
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
  },
  inputText: {
    flex: 1,
  },
  nativeInputWrap: {
    flex: 1,
  },
  eyeBtn: {
    padding: spacing.xs,
  },
  strengthContainer: {
    marginTop: spacing.xs,
  },
  strengthTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: '100%',
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
  },
  errorBox: {
    marginTop: spacing.md,
    padding: spacing.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: radius.sm,
  },
});
