import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import permissionService, { PermissionCheckResult, PermissionStatus } from '../../services/PermissionService';
import appInitializationService, { InitializationStepProgress } from '../../services/AppInitializationService';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'PermissionSetup'>;

export const PermissionSetupScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const [permResult, setPermResult] = useState<PermissionCheckResult | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [progressInfo, setProgressInfo] = useState<InitializationStepProgress | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    const res = await permissionService.checkStartupPermissions();
    setPermResult(res);
  };

  const handleRequestPermissions = async () => {
    triggerHaptic('medium');
    const res = await permissionService.requestStartupPermissions();
    setPermResult(res);
    if (res.isCriticalGranted) {
      handleStartInitialization();
    }
  };

  const handleOpenSettings = async () => {
    triggerHaptic('light');
    await permissionService.openAppSettings();
  };

  const handleStartInitialization = async () => {
    triggerHaptic('medium');
    setIsInitializing(true);

    const success = await appInitializationService.startInitializationSequence((progress) => {
      setProgressInfo(progress);
    });

    setIsInitializing(false);

    if (success) {
      triggerHaptic('medium');
      navigation.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      });
    } else {
      triggerHaptic('medium');
      await checkPermissions();
    }
  };

  const renderStatusBadge = (status: PermissionStatus) => {
    let bgColor = '#EF4444';
    let label = 'Blocked';

    if (status === 'granted') {
      bgColor = '#10B981';
      label = 'Granted';
    } else if (status === 'denied') {
      bgColor = '#F59E0B';
      label = 'Denied';
    } else if (status === 'unavailable') {
      bgColor = '#94A3B8';
      label = 'Auto';
    }

    return (
      <View style={[styles.badge, { backgroundColor: bgColor }]}>
        <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', fontSize: 10 }}>
          {label}
        </AppText>
      </View>
    );
  };

  const topPadding = Math.max(insets.top, 24);

  return (
    <Animated.View style={[styles.container, { backgroundColor: isDark ? '#090D16' : '#F8FAFC', opacity: fadeAnim }]}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding, paddingBottom: insets.bottom + 24 }]}>
        {/* Header Branding */}
        <View style={styles.headerBox}>
          <View style={[styles.logoCircle, { backgroundColor: themeColors.primaryContainer }]}>
            <Icon name="nearby" size={36} color={themeColors.primary} />
          </View>
          <AppText variant="xl" weight="bold" style={{ marginTop: spacing.md, textAlign: 'center' }}>
            Set Up LinkUp
          </AppText>
          <AppText variant="sm" colorKey="textSecondary" style={{ textAlign: 'center', marginTop: 4 }}>
            Professional Offline P2P Mesh Communication
          </AppText>
        </View>

        {/* Initialization Progress Bar if active */}
        {isInitializing && progressInfo && (
          <View style={[styles.progressCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <ActivityIndicator size="small" color={themeColors.primary} style={{ marginRight: spacing.xs }} />
            <View style={{ flex: 1 }}>
              <AppText variant="sm" weight="bold">
                {progressInfo.message}
              </AppText>
              <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                Step {progressInfo.stepIndex} of {progressInfo.totalSteps}
              </AppText>
            </View>
          </View>
        )}

        {/* Permission Group Cards */}
        <View style={styles.sectionTitle}>
          <AppText variant="sm" weight="bold" colorKey="textMuted">
            ANDROID RUNTIME PERMISSIONS
          </AppText>
        </View>

        {/* 1. Nearby Devices / Bluetooth */}
        <View style={[styles.permCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={styles.permIconBox}>
            <Icon name="nearby" size={22} color={themeColors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="sm" weight="bold">Nearby & Bluetooth P2P</AppText>
              {renderStatusBadge(permResult?.status.nearby || 'denied')}
            </View>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              Required for offline P2P device discovery and encrypted mesh networking.
            </AppText>
          </View>
        </View>

        {/* 2. Photos, Videos & Files */}
        <View style={[styles.permCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={styles.permIconBox}>
            <Icon name="document" size={22} color={themeColors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="sm" weight="bold">Media & Local Storage</AppText>
              {renderStatusBadge(permResult?.status.media || 'denied')}
            </View>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              Required to save and transfer photos, videos, voice notes, and documents.
            </AppText>
          </View>
        </View>

        {/* 3. Camera */}
        <View style={[styles.permCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={styles.permIconBox}>
            <Icon name="camera" size={22} color={themeColors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="sm" weight="bold">Camera</AppText>
              {renderStatusBadge(permResult?.status.camera || 'denied')}
            </View>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              Required for QR code identity scanning and P2P video calls.
            </AppText>
          </View>
        </View>

        {/* 4. Microphone */}
        <View style={[styles.permCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={styles.permIconBox}>
            <Icon name="mic" size={22} color={themeColors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="sm" weight="bold">Microphone</AppText>
              {renderStatusBadge(permResult?.status.microphone || 'denied')}
            </View>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              Required for PCM voice notes, voice calls, and video call audio.
            </AppText>
          </View>
        </View>

        {/* 5. Notifications */}
        <View style={[styles.permCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <View style={styles.permIconBox}>
            <Icon name="lock" size={22} color={themeColors.primary} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <View style={styles.rowBetween}>
              <AppText variant="sm" weight="bold">Notifications</AppText>
              {renderStatusBadge(permResult?.status.notifications || 'denied')}
            </View>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              Alerts for incoming P2P messages, calls, and file transfers.
            </AppText>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionSection}>
          {permResult?.isAllGranted ? (
            <AppButton
              title="Continue to LinkUp"
              onPress={handleStartInitialization}
              variant="primary"
              size="lg"
              fullWidth
              disabled={isInitializing}
            />
          ) : (
            <>
              <AppButton
                title="Grant Required Permissions"
                onPress={handleRequestPermissions}
                variant="primary"
                size="lg"
                fullWidth
                disabled={isInitializing}
              />
              <TouchableOpacity onPress={handleOpenSettings} style={styles.settingsBtn}>
                <AppText variant="sm" weight="bold" colorKey="primary">
                  Open Application Settings
                </AppText>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
  },
  headerBox: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.xs,
    marginLeft: 4,
  },
  permCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.sm,
    elevation: 2,
  },
  permIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  actionSection: {
    marginTop: spacing.lg,
    alignItems: 'center',
  },
  settingsBtn: {
    marginTop: spacing.md,
    padding: spacing.xs,
  },
});
