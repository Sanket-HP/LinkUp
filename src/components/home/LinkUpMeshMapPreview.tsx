import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText } from '../common/AppText';
import { AppAvatar } from '../common/AppAvatar';
import { Icon } from '../common/Icon';
import { NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useUserStore } from '../../store/userStore';
import { triggerHaptic } from '../../utils/haptics';

interface LinkUpMeshMapPreviewProps {
  peers: NearbyPeer[];
  isScanning: boolean;
  onOpenLiveMap: () => void;
}

export const LinkUpMeshMapPreview: React.FC<LinkUpMeshMapPreviewProps> = ({
  peers,
  isScanning,
  onOpenLiveMap,
}) => {
  const user = useUserStore((s) => s.user);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const displayPeers = peers.slice(0, 4);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <View style={styles.titleBox}>
          <Icon name="map" size={18} color={themeColors.primary} style={{ marginRight: 6 }} />
          <AppText variant="sm" weight="bold">
            Nearby P2P Mesh
          </AppText>
        </View>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => {
            triggerHaptic('light');
            onOpenLiveMap();
          }}
          accessibilityLabel="View Live Map"
        >
          <AppText variant="xs" weight="bold" colorKey="primary">
            View Live Map →
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Mini Mesh Diagram Canvas */}
      <View style={[styles.meshCanvas, { backgroundColor: isDark ? 'rgba(9, 13, 22, 0.6)' : 'rgba(241, 245, 249, 0.8)' }]}>
        {/* Central User Node */}
        <View style={styles.centerNode}>
          <AppAvatar name={user?.name || 'YOU'} uri={user?.avatar} size={36} />
        </View>

        {/* Orbiting Nearby Peer Nodes */}
        {displayPeers.length > 0 ? (
          displayPeers.map((peer, idx) => {
            const angle = (2 * Math.PI * idx) / displayPeers.length - Math.PI / 2;
            const radiusPx = 64;
            const x = 110 + radiusPx * Math.cos(angle) - 16;
            const y = 55 + radiusPx * Math.sin(angle) - 16;
            const isConnected = peer.status === 'connected' || peer.status === 'nearby';

            return (
              <React.Fragment key={peer.id}>
                {/* Connection Line */}
                <View
                  style={[
                    styles.line,
                    {
                      left: 110,
                      top: 55,
                      width: radiusPx,
                      transform: [{ rotate: `${angle}rad` }],
                      borderColor: isConnected ? '#10B981' : '#94A3B8',
                    },
                  ]}
                />
                {/* Peer Node */}
                <View style={[styles.peerNode, { left: x, top: y }]}>
                  <AppAvatar name={peer.name} uri={peer.avatar} status={peer.status} size={30} />
                </View>
              </React.Fragment>
            );
          })
        ) : (
          <View style={styles.emptyPreview}>
            <Icon name="nearby" size={24} color={themeColors.primary} />
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 4 }}>
              {isScanning ? 'Scanning for nearby mesh devices...' : 'P2P mesh idle'}
            </AppText>
          </View>
        )}
      </View>

      {/* Status Footer */}
      <View style={styles.footerRow}>
        <View style={styles.statusBox}>
          <View
            style={[
              styles.dot,
              { backgroundColor: peers.length > 0 ? '#10B981' : isScanning ? '#F59E0B' : '#94A3B8' },
            ]}
          />
          <AppText variant="xs" colorKey="textSecondary" weight="medium">
            {peers.length > 0
              ? `${peers.length} active P2P node${peers.length > 1 ? 's' : ''} connected`
              : 'No nearby devices connected'}
          </AppText>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  titleBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  meshCanvas: {
    height: 110,
    borderRadius: radius.md,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  centerNode: {
    position: 'absolute',
    left: 110 - 18,
    top: 55 - 18,
    zIndex: 10,
  },
  peerNode: {
    position: 'absolute',
    zIndex: 10,
  },
  line: {
    position: 'absolute',
    height: 0,
    borderTopWidth: 1.5,
    transformOrigin: 'top left',
  },
  emptyPreview: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerRow: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
});
