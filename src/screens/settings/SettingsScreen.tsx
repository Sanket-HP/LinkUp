import React from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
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
import { usePeerStore } from '../../store/peerStore';
import { useAuthStore, LockTimeout } from '../../store/authStore';
import { triggerHaptic } from '../../utils/haptics';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Settings'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const SettingsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const user = useUserStore((s) => s.user);
  const { peers, isScanning } = usePeerStore();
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
      {/* Header */}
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
          Settings & Preferences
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

        {/* 1. SECURITY SECTION */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            SECURITY & AUTHENTICATION
          </AppText>
        </View>

        <ToggleRow
          icon="fingerprint"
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
          title="LinkUp Security & Key Store"
          subtitle="Salted KDF, E2EE keys, FLAG_SECURE protection"
          onPress={() => navigation.navigate('SecuritySettings')}
        />

        <SettingsItem
          icon="lock"
          title="Auto-Lock Timeout"
          subtitle="Lock LinkUp when inactive in background"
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
          icon="shield-check"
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

        {/* 2. NETWORK SECTION */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            OFFLINE P2P NETWORK & DIAGNOSTICS
          </AppText>
        </View>

        <SettingsItem
          icon="activity"
          title="Network Diagnostics"
          subtitle="Check Bluetooth, Nearby P2P mesh routes & transfer queue"
          onPress={() => navigation.navigate('Diagnostics')}
        />

        <SettingsItem
          icon="bluetooth"
          title="Nearby Devices & Map"
          subtitle="View active P2P nodes and mesh network topology"
          value={`${peers.length} PEERS`}
          onPress={() => navigation.navigate('NearbyMap')}
        />

        <SettingsItem
          icon="signal"
          title="Nearby Mesh Status"
          subtitle={isScanning ? 'Scanner Active — Advertising & Discovering' : 'P2P Scanner Paused'}
          value={isScanning ? 'ACTIVE' : 'IDLE'}
          onPress={() => navigation.navigate('Diagnostics')}
        />

        {/* 3. PRIVACY SECTION */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            PRIVACY & MESH VISIBILITY
          </AppText>
        </View>

        <SettingsItem
          icon="shield"
          title="Privacy Settings"
          subtitle="Control mesh visibility, read receipts & status"
          onPress={() => navigation.navigate('Privacy')}
        />

        {/* 4. APPEARANCE SECTION */}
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

        {/* 5. STORAGE SECTION */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            STORAGE & APP DATA
          </AppText>
        </View>

        <SettingsItem
          icon="storage"
          title="Storage Usage & App Data"
          subtitle="View message database, media files, and cache statistics"
          onPress={() => navigation.navigate('Storage')}
        />

        {/* 6. ABOUT SECTION */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            ABOUT LINKUP
          </AppText>
        </View>

        <SettingsItem
          icon="info"
          title="About LinkUp"
          subtitle="Version 1.0.0 · Offline-First P2P Mesh Communication"
          onPress={() => navigation.navigate('About')}
        />

        {/* 7. DANGER ZONE */}
        <View style={styles.sectionHeader}>
          <AppText variant="xs" weight="bold" style={[styles.sectionTitle, { color: '#EF4444' }]}>
            DANGER ZONE
          </AppText>
        </View>

        <SettingsItem
          icon="trash"
          title="Delete LinkUp Account"
          subtitle="Permanently erase local identity, E2EE keys, messages, and files"
          onPress={() => {
            triggerHaptic('medium');
            Alert.alert(
              'Delete LinkUp Account?',
              'This operation is permanent and irreversible. All identity keys, private conversations, messages, media files, and contacts will be permanently erased.',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Permanently Delete Account',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      const accountDeletionService = (await import('../../services/AccountDeletionService')).default;
                      await accountDeletionService.deleteAccount();
                      Alert.alert('Account Deleted', 'Your LinkUp identity and local storage have been completely removed.', [
                        {
                          text: 'OK',
                          onPress: () => {
                            (navigation as any).reset({
                              index: 0,
                              routes: [{ name: 'Splash' }],
                            });
                          },
                        },
                      ]);
                    } catch (err) {
                      Alert.alert('Error', 'Failed to complete account deletion. Please try again.');
                    }
                  },
                },
              ]
            );
          }}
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
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginVertical: spacing.md,
  },
  profileTextInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  sectionHeader: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    marginLeft: spacing.xxs,
  },
  sectionTitle: {
    letterSpacing: 0.8,
  },
});
