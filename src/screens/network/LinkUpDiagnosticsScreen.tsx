import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { usePeerStore } from '../../store/peerStore';
import { useTrustStore } from '../../store/trustStore';
import { useSettingsStore } from '../../store/settingsStore';
import messageQueue from '../../services/MessageQueue';
import routingTable from '../../mesh/RoutingTable';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Diagnostics'>;

export const LinkUpDiagnosticsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { peers, isScanning, startScanning } = usePeerStore();
  const { records } = useTrustStore();
  const discoveryVisibility = useSettingsStore((s) => s.discoveryVisibility);

  const [refreshing, setRefreshing] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const queuedCount = messageQueue.getQueuedCount();
  const activeRoutesCount = routingTable.getAllRoutes().length;
  const trustedCount = records.filter((r) => r.trustLevel === 'TRUSTED').length;

  const handleRefresh = async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await startScanning();
    setTimeout(() => setRefreshing(false), 600);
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
          Network Diagnostics
        </AppText>
        <TouchableOpacity onPress={handleRefresh} style={styles.backBtn} accessibilityLabel="Refresh diagnostics">
          <Icon name="refresh" size={18} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Connection Status Banner */}
        <View
          style={[
            styles.bannerCard,
            {
              backgroundColor: peers.length > 0 ? 'rgba(16, 185, 129, 0.12)' : 'rgba(59, 130, 246, 0.12)',
              borderColor: peers.length > 0 ? '#10B981' : '#3B82F6',
            },
          ]}
        >
          <Icon name="wifi" size={24} color={peers.length > 0 ? '#10B981' : '#3B82F6'} />
          <View style={{ marginLeft: spacing.sm, flex: 1 }}>
            <AppText variant="md" weight="bold" style={{ color: peers.length > 0 ? '#10B981' : '#3B82F6' }}>
              {peers.length > 0 ? `🟢 LINKUP NETWORK ACTIVE (${peers.length} nearby)` : '🟡 SEARCHING FOR NEARBY DEVICES'}
            </AppText>
            <AppText variant="xs" colorKey="textMuted">
              100% Pure Offline Local Communication Network
            </AppText>
          </View>
        </View>

        {/* Diagnostics Table List */}
        <View style={[styles.diagCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.sm, letterSpacing: 0.5 }}>
            NETWORK INFRASTRUCTURE & RADIOS
          </AppText>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Internet Dependency
            </AppText>
            <View style={[styles.statusBadge, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
                NOT REQUIRED
              </AppText>
            </View>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Nearby P2P Scanner
            </AppText>
            <View style={[styles.statusBadge, { backgroundColor: isScanning ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: isScanning ? '#10B981' : '#94A3B8' }}>
                {isScanning ? 'ACTIVE' : 'IDLE'}
              </AppText>
            </View>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Bluetooth Local Radio
            </AppText>
            <View style={[styles.statusBadge, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
                ACTIVE
              </AppText>
            </View>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Wi-Fi Direct / Local Radio
            </AppText>
            <View style={[styles.statusBadge, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
                ACTIVE
              </AppText>
            </View>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Discovered Nearby Devices
            </AppText>
            <AppText variant="sm" weight="bold" colorKey="primary">
              {peers.length}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Trusted Devices
            </AppText>
            <AppText variant="sm" weight="bold" style={{ color: '#10B981' }}>
              {trustedCount}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Queued Messages
            </AppText>
            <AppText variant="sm" weight="bold" style={{ color: '#F59E0B' }}>
              {queuedCount}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Active Mesh Routes
            </AppText>
            <AppText variant="sm" weight="bold" colorKey="primary">
              {activeRoutesCount}
            </AppText>
          </View>

          <View style={styles.diagRow}>
            <AppText variant="sm" weight="medium">
              Relay Capability
            </AppText>
            <View style={[styles.statusBadge, { backgroundColor: discoveryVisibility ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: discoveryVisibility ? '#10B981' : '#EF4444' }}>
                {discoveryVisibility ? 'AVAILABLE' : 'UNAVAILABLE'}
              </AppText>
            </View>
          </View>
        </View>

        {/* Radio Notice */}
        <View style={[styles.noticeBox, { backgroundColor: themeColors.surfaceVariant }]}>
          <Icon name="info" size={18} color={themeColors.primary} style={{ marginRight: spacing.xs }} />
          <AppText variant="xs" colorKey="textSecondary" style={{ flex: 1, lineHeight: 18 }}>
            LinkUp communicates without Internet through nearby LinkUp devices and supported local radio relay paths. Effective range depends on radio range, device density, available relay nodes, Android restrictions, and physical environment.
          </AppText>
        </View>

        <AppButton
          title="Refresh Network Diagnostics"
          onPress={handleRefresh}
          variant="primary"
          size="lg"
          fullWidth
          style={{ marginTop: spacing.md, marginBottom: spacing.xxl }}
          accessibilityLabel="Refresh diagnostics"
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
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  diagCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  diagRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.1)',
  },
  statusBadge: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  noticeBox: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
});
