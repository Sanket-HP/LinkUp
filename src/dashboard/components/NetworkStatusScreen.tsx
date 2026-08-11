import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import routingTable from '../../mesh/RoutingTable';
import relayQueue from '../../mesh/RelayQueue';
import { realNearbyTransport } from '../../transports/RealNearbyTransport';
import { usePeerStore } from '../../store/peerStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface NetworkStatusScreenProps {
  onClose: () => void;
}

export const NetworkStatusScreen: React.FC<NetworkStatusScreenProps> = ({ onClose }) => {
  const [activeRoutesCount, setActiveRoutesCount] = useState(0);
  const [relayCount, setRelayCount] = useState(0);
  const [transportState, setTransportState] = useState('Disconnected');

  const peers = usePeerStore((s) => s.peers);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const refreshState = () => {
    const routes = routingTable.getAllRoutes();
    const relay = relayQueue.getQueueCount();
    setActiveRoutesCount(routes.length);
    setRelayCount(relay);

    if (realNearbyTransport.getIsDiscovering() || peers.length > 0) {
      setTransportState(peers.length > 0 ? 'Connected / Nearby' : 'Discovering Nearby');
    } else {
      setTransportState('Offline / Idle');
    }
  };

  useEffect(() => {
    refreshState();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Network Topology Status
        </AppText>
        <TouchableOpacity onPress={refreshState}>
          <Icon name="refresh" size={20} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status Box */}
        <View style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="md" weight="bold" colorKey="primary">
            📡 LinkUp Offline P2P Mesh
          </AppText>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              TRANSPORT STATE
            </AppText>
            <AppText variant="xs" weight="bold" colorKey="online">
              {transportState}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              DISCOVERED NEARBY PEERS
            </AppText>
            <AppText variant="sm" weight="bold">
              {peers.length}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              ACTIVE MESH ROUTES
            </AppText>
            <AppText variant="sm" weight="bold">
              {activeRoutesCount}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              STORE-AND-FORWARD RELAY QUEUE
            </AppText>
            <AppText variant="sm" weight="bold">
              {relayCount} / 50 Packets
            </AppText>
          </View>
        </View>

        {/* Nearby Peers Breakdown */}
        <AppText variant="sm" weight="bold" style={{ marginTop: spacing.lg, marginBottom: spacing.xs }}>
          Nearby Reachable Nodes ({peers.length})
        </AppText>

        {peers.length > 0 ? (
          peers.map((peer) => (
            <View key={peer.id} style={[styles.peerRow, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <View style={{ flex: 1 }}>
                <AppText variant="sm" weight="bold">
                  {peer.displayName || peer.name}
                </AppText>
                <AppText variant="xs" colorKey="textMuted">
                  ID: {peer.id} · {peer.distanceMeters}m away
                </AppText>
              </View>
              <View style={styles.statusBadge}>
                <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
                  REACHABLE
                </AppText>
              </View>
            </View>
          ))
        ) : (
          <View style={[styles.emptyBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <AppText variant="xs" colorKey="textMuted" align="center">
              No LinkUp peers currently reachable nearby.
            </AppText>
          </View>
        )}

        <AppButton
          title="Done"
          onPress={onClose}
          variant="primary"
          style={{ marginTop: spacing.xl }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  card: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.lg,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  peerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: radius.xs,
  },
  emptyBox: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
  },
});
