import React from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { ToggleRow } from '../../components/settings/ToggleRow';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import routingTable from '../../mesh/RoutingTable';
import relayQueue from '../../mesh/RelayQueue';

type Props = NativeStackScreenProps<RootStackParamList, 'Privacy'>;

export const PrivacyScreen: React.FC<Props> = ({ navigation }) => {
  const { privacySettings, updatePrivacySettings, themeMode } = useSettingsStore();

  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const activeRoutesCount = routingTable.getAllRoutes().length;
  const relayQueueCount = relayQueue.getQueueCount();

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Privacy & Mesh Settings
        </AppText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
          P2P DISCOVERY & VISIBILITY
        </AppText>

        <ToggleRow
          icon="nearby"
          title="Appear to Nearby Users"
          subtitle="Allow your node to be visible during P2P discovery scans"
          value={privacySettings.appearToNearby}
          onValueChange={(val) => updatePrivacySettings({ appearToNearby: val })}
        />

        <ToggleRow
          icon="user"
          title="Allow Connection Requests"
          subtitle="Accept incoming connection requests from nearby peers"
          value={privacySettings.allowConnectionRequests}
          onValueChange={(val) => updatePrivacySettings({ allowConnectionRequests: val })}
        />

        <ToggleRow
          icon="signal"
          title="Show Estimated Distance"
          subtitle="Broadcast relative signal proximity to nearby peers"
          value={privacySettings.showDistance}
          onValueChange={(val) => updatePrivacySettings({ showDistance: val })}
        />

        <ToggleRow
          icon="check"
          title="Show Online / P2P Status"
          subtitle="Disclose active connection status to discovered peers"
          value={privacySettings.showOnlineStatus}
          onValueChange={(val) => updatePrivacySettings({ showOnlineStatus: val })}
        />

        {/* Multi-Hop Mesh Controls */}
        <AppText variant="xs" weight="bold" colorKey="textMuted" style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
          OFFLINE MULTI-HOP MESH RELAYING
        </AppText>

        <ToggleRow
          icon="nearby"
          title="Allow Multi-Hop Mesh Relay"
          subtitle="Forward encrypted packets for unreachable nearby devices (E2E protected)"
          value={privacySettings.discoverable}
          onValueChange={(val) => updatePrivacySettings({ discoverable: val })}
        />

        <View style={[styles.meshCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ letterSpacing: 0.5, marginBottom: spacing.xs }}>
            ACTIVE MESH TOPOLOGY STATUS
          </AppText>
          <View style={styles.meshStatRow}>
            <View style={styles.statBox}>
              <AppText variant="xl" weight="bold" colorKey="primary">
                {activeRoutesCount}
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                Known Routes
              </AppText>
            </View>

            <View style={styles.statBox}>
              <AppText variant="xl" weight="bold" colorKey="accent">
                {relayQueueCount} / 50
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                Relay Packets Stored
              </AppText>
            </View>
          </View>
        </View>

        <View style={[styles.infoBanner, { backgroundColor: themeColors.surfaceVariant }]}>
          <Icon name="shield" size={20} color={themeColors.primary} style={{ marginRight: spacing.md }} />
          <AppText variant="xs" colorKey="textSecondary" style={{ flex: 1, lineHeight: 18 }}>
            Multi-hop relays process ONLY encrypted outer envelopes. Your device can NEVER read or tamper with third-party message plaintext.
          </AppText>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('BlockedUsers')}
          style={[styles.blockedRow, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
        >
          <Icon name="shield" size={20} color="#EF4444" style={{ marginRight: spacing.md }} />
          <View style={{ flex: 1 }}>
            <AppText variant="md" weight="bold">
              Blocked Users
            </AppText>
            <AppText variant="xs" colorKey="textMuted">
              Manage contacts blocked from messaging and calling
            </AppText>
          </View>
          <Icon name="chevron-right" size={16} color={themeColors.textMuted} />
        </TouchableOpacity>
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
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  sectionTitle: {
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  meshCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: spacing.sm,
  },
  meshStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: spacing.xs,
  },
  statBox: {
    alignItems: 'center',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});
