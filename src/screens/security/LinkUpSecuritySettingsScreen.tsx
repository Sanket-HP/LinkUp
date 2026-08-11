import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppInput } from '../../components/common/AppInput';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { LockTimeout, useAuthStore } from '../../store/authStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import authService from '../../services/AuthService';
import storageService from '../../services/StorageService';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'SecuritySettings'>;

export const LinkUpSecuritySettingsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const {
    biometricEnabled,
    biometricAvailability,
    lockTimeout,
    protectPreview,
    lockApp,
    updateSecuritySettings,
  } = useAuthStore();

  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const handleToggleBiometrics = async () => {
    triggerHaptic('medium');
    // Requiring successful authentication before toggling biometric settings!
    const authSuccess = await authService.authenticateWithBiometric(
      'Authenticate to Change Security Settings',
      'Confirm your identity to toggle biometric unlock'
    );
    if (authSuccess) {
      await updateSecuritySettings({ biometricEnabled: !biometricEnabled });
      Alert.alert('Security Updated', `Biometric authentication is now ${!biometricEnabled ? 'ENABLED' : 'DISABLED'}`);
    } else {
      Alert.alert('Authentication Required', 'Biometric authentication failed. Settings unchanged.');
    }
  };

  const handleToggleProtectPreview = async () => {
    triggerHaptic('light');
    await updateSecuritySettings({ protectPreview: !protectPreview });
  };

  const handleChangeLockTimeout = async (timeout: LockTimeout) => {
    triggerHaptic('light');
    await updateSecuritySettings({ lockTimeout: timeout });
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Validation Error', 'Please fill in all password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Validation Error', 'New passwords do not match.');
      return;
    }

    setLoading(true);
    triggerHaptic('medium');
    try {
      const cred = await storageService.getAuthCredential();
      if (!cred) {
        Alert.alert('Error', 'No credential record found.');
        return;
      }

      const isCurrentValid = await authService.verifyPassword(currentPassword, cred.salt, cred.verifier);
      if (!isCurrentValid) {
        Alert.alert('Security Error', 'Incorrect current password.');
        return;
      }

      // Generate new salt & verifier
      const newSalt = authService.generateSalt();
      const newVerifier = await authService.hashPassword(newPassword, newSalt);
      await storageService.saveAuthCredential({ salt: newSalt, verifier: newVerifier });

      Alert.alert('Password Changed', 'Your local LinkUp password has been updated securely.');
      setShowPasswordChangeModal(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      Alert.alert('Error', 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  const handleLockNow = () => {
    triggerHaptic('medium');
    lockApp();
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          LinkUp Security
        </AppText>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Biometrics Card */}
        <View style={[styles.sectionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.sm, letterSpacing: 0.5 }}>
            BIOMETRIC AUTHENTICATION
          </AppText>

          <TouchableOpacity onPress={handleToggleBiometrics} style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <AppText variant="sm" weight="bold">
                Device Biometrics (Fingerprint / Face)
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                {biometricAvailability.available
                  ? 'Unlock LinkUp identity with Android official BiometricPrompt'
                  : `Biometrics Unavailable (${biometricAvailability.status})`}
              </AppText>
            </View>
            <View style={[styles.switch, { backgroundColor: biometricEnabled ? themeColors.primary : themeColors.surfaceVariant }]}>
              <View style={[styles.knob, biometricEnabled && { alignSelf: 'flex-end' }]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Password Card */}
        <View style={[styles.sectionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.sm, letterSpacing: 0.5 }}>
            PASSWORD SECURITY
          </AppText>

          <TouchableOpacity onPress={() => setShowPasswordChangeModal(true)} style={styles.optionRow}>
            <Icon name="lock" size={18} color={themeColors.primary} style={{ marginRight: spacing.sm }} />
            <View style={{ flex: 1 }}>
              <AppText variant="sm" weight="bold">
                Change Local Password
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                PBKDF2 salted local credential verifier
              </AppText>
            </View>
            <Icon name="chevron-right" size={16} color={themeColors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Auto Lock & Privacy Card */}
        <View style={[styles.sectionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.sm, letterSpacing: 0.5 }}>
            AUTO LOCK & PRIVACY
          </AppText>

          <AppText variant="sm" weight="bold" style={{ marginBottom: spacing.xs }}>
            Auto Lock Timeout
          </AppText>
          <View style={styles.timeoutRow}>
            {(['immediately', '1m', '5m', '15m'] as LockTimeout[]).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => handleChangeLockTimeout(t)}
                style={[
                  styles.timeoutChip,
                  {
                    backgroundColor: lockTimeout === t ? themeColors.primary : themeColors.surfaceVariant,
                  },
                ]}
              >
                <AppText variant="xs" weight="bold" style={{ color: lockTimeout === t ? '#FFFFFF' : themeColors.textSecondary }}>
                  {t === 'immediately' ? 'Instant' : t}
                </AppText>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={handleToggleProtectPreview} style={[styles.toggleRow, { marginTop: spacing.md }]}>
            <View style={{ flex: 1 }}>
              <AppText variant="sm" weight="bold">
                Prevent Screenshots & Recents Preview (FLAG_SECURE)
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                Protect sensitive screen content from screen capture & recent apps preview
              </AppText>
            </View>
            <View style={[styles.switch, { backgroundColor: protectPreview ? themeColors.primary : themeColors.surfaceVariant }]}>
              <View style={[styles.knob, protectPreview && { alignSelf: 'flex-end' }]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Lock Now Button */}
        <AppButton
          title="Lock LinkUp Now"
          onPress={handleLockNow}
          variant="danger"
          size="lg"
          fullWidth
          style={{ marginTop: spacing.md, marginBottom: spacing.xxl }}
          accessibilityLabel="Lock LinkUp Now"
        />
      </ScrollView>

      {/* Change Password Modal */}
      <Modal visible={showPasswordChangeModal} animationType="slide">
        <View style={[styles.modalContainer, { backgroundColor: themeColors.background }]}>
          <View style={[styles.header, { paddingTop: topPadding, borderBottomColor: themeColors.border }]}>
            <TouchableOpacity onPress={() => setShowPasswordChangeModal(false)} style={styles.backBtn}>
              <Icon name="close" size={24} color={themeColors.text} />
            </TouchableOpacity>
            <AppText variant="lg" weight="bold">
              Change Local Password
            </AppText>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
            <AppInput
              label="Current Password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              placeholder="Current Password"
            />

            <AppInput
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              placeholder="New Strong Password"
            />

            <AppInput
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              placeholder="Confirm New Password"
            />

            <AppButton
              title="Update Password"
              onPress={handleChangePassword}
              loading={loading}
              variant="primary"
              size="lg"
              fullWidth
              style={{ marginTop: spacing.lg }}
            />
          </ScrollView>
        </View>
      </Modal>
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
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.md,
  },
  sectionCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  switch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  knob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  timeoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  timeoutChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  modalContainer: {
    flex: 1,
  },
});
