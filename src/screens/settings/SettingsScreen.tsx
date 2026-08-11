import React from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { SettingsItem } from '../../components/settings/SettingsItem';
import { ToggleRow } from '../../components/settings/ToggleRow';
import { colors, radius, spacing } from '../../theme';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useAuthStore, LockTimeout } from '../../store/authStore';
import { triggerHaptic } from '../../utils/haptics';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Settings'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const user = useUserStore((s) => s.user);
  const {
    themeMode,
    setThemeMode,
    privacySettings,
    updatePrivacySettings,
  } = useSettingsStore();

  const {
    biometricEnabled,
    biometricAvailability,
    lockTimeout,
    protectPreview,
    updateSecuritySettings,
    lockApp,
  } = useAuthStore();

  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const cycleTheme = () => {
    triggerHaptic('light');
    if (themeMode === 'system') setThemeMode('light');
    else if (themeMode === 'light') setThemeMode('dark');
    else setThemeMode('system');
  };

  const cycleLockTimeout = () => {
    triggerHaptic('light');
    const options: LockTimeout[] = ['immediately', '1m', '5m', '15m', 'never'];
    const currentIndex = options.indexOf(lockTimeout);
    const nextTimeout = options[(currentIndex + 1) % options.length];
    updateSecuritySettings({ lockTimeout: nextTimeout });
  };

  const handleLockNow = () => {
    triggerHaptic('medium');
    lockApp();
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header with Safe Area Inset */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPadding,
            backgroundColor: themeColors.surface,
            borderBottomColor: themeColors.border,
          },
        ]}
      >
        <AppText variant="xl" weight="bold">
          Settings
        </AppText>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* User Card */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            triggerHaptic('light');
            navigation.navigate('EditProfile');
          }}
          accessibilityLabel="Edit Profile"
          accessibilityRole="button"
          style={[styles.profileCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}
        >
          <AppAvatar name={user?.name || 'User'} uri={user?.avatar} size={54} />
          <View style={styles.profileTextInfo}>
            <AppText variant="md" weight="bold" numberOfLines={1} ellipsizeMode="tail">
              {user?.name || 'Friend'}
            </AppText>
            <AppText variant="xs" colorKey="textSecondary" numberOfLines={1} ellipsizeMode="tail">
              {user?.username || '@peer'}
            </AppText>
            <AppText variant="xs" colorKey="primary" style={{ marginTop: 2 }}>
              Edit Profile & Bio →
            </AppText>
          </View>
        </TouchableOpacity>

        {/* Section: Security & Authentication */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            SECURITY & AUTHENTICATION
          </AppText>
        </View>

        <ToggleRow
          icon="lock"
          title="Biometric Unlock"
          subtitle={
            biometricAvailability.available
              ? 'Use Android Biometric / Fingerprint to unlock app'
              : 'Biometric hardware unavailable on this device'
          }
          value={biometricEnabled && biometricAvailability.available}
          disabled={!biometricAvailability.available}
          onValueChange={(val) => updateSecuritySettings({ biometricEnabled: val })}
        />

        <SettingsItem
          icon="shield"
          title="LinkUp Security & Biometrics"
          subtitle="Biometrics, password, auto lock, FLAG_SECURE"
          onPress={() => navigation.navigate('SecuritySettings')}
        />

        <SettingsItem
          icon="signal"
          title="Network Diagnostics"
          subtitle="Check local radios, active P2P mesh routes & queue"
          onPress={() => navigation.navigate('Diagnostics')}
        />

        <SettingsItem
          icon="clock"
          title="Auto-Lock Timeout"
          subtitle="Lock LinkUp when in background"
          value={
            lockTimeout === 'immediately'
              ? 'IMMEDIATELY'
              : lockTimeout === 'never'
              ? 'NEVER'
              : `${lockTimeout.toUpperCase()}`
          }
          onPress={cycleLockTimeout}
        />

        <ToggleRow
          icon="shield"
          title="Protect App Preview"
          subtitle="Hide conversation contents in recent-apps previews"
          value={protectPreview}
          onValueChange={(val) => updateSecuritySettings({ protectPreview: val })}
        />

        <View style={{ marginTop: spacing.xs, marginBottom: spacing.md }}>
          <AppButton
            title="Lock LinkUp Now"
            onPress={handleLockNow}
            variant="outline"
          />
        </View>

        {/* Section: Appearance */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            APPEARANCE & THEME
          </AppText>
        </View>

        <SettingsItem
          icon={themeMode === 'dark' ? 'moon' : 'sun'}
          title="App Theme"
          subtitle="Toggle between Light, Dark, or System mode"
          value={themeMode.toUpperCase()}
          onPress={cycleTheme}
        />

        {/* Section: Privacy & Security */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            PRIVACY & COMMUNICATION
          </AppText>
        </View>

        <SettingsItem
          icon="shield"
          title="Privacy Settings"
          subtitle="Visibility, distance disclosure, online status"
          onPress={() => navigation.navigate('Privacy')}
        />

        <ToggleRow
          icon="nearby"
          title="Nearby Discovery Active"
          subtitle="Allow other LinkUp nodes to scan your device"
          value={privacySettings.appearToNearby}
          onValueChange={(val) => updatePrivacySettings({ appearToNearby: val })}
        />

        {/* Section: Storage & Data */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            STORAGE & DATA
          </AppText>
        </View>

        <SettingsItem
          icon="storage"
          title="Storage Usage & Data"
          subtitle="Manage messages, conversations, and cache"
          onPress={() => navigation.navigate('Storage')}
        />

        {/* Section: About */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            ABOUT APPLICATION
          </AppText>
        </View>

        <SettingsItem
          icon="info"
          title="About LinkUp"
          subtitle="Version 1.0.0 · Offline P2P Mesh Architecture"
          onPress={() => navigation.navigate('About')}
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
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  scrollContent: {
    padding: spacing.md,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  profileTextInfo: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  sectionHeader: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  sectionTitle: {
    letterSpacing: 0.5,
  },
});
