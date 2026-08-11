import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  useWindowDimensions,
  ActivityIndicator,
  Modal,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { usePeerStore } from '../../store/peerStore';
import { useUserStore } from '../../store/userStore';
import { useTrustStore } from '../../store/trustStore';
import { useSettingsStore } from '../../store/settingsStore';
import { formatDistance, formatSignalStrength } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type RadarState =
  | 'INITIALIZING'
  | 'REQUESTING_PERMISSIONS'
  | 'STARTING_DISCOVERY'
  | 'SEARCHING'
  | 'DEVICES_FOUND'
  | 'NO_DEVICES_FOUND'
  | 'DISCOVERY_ERROR'
  | 'BLUETOOTH_DISABLED'
  | 'LOCATION_PERMISSION_REQUIRED'
  | 'NEARBY_PERMISSION_REQUIRED'
  | 'DISCOVERY_STOPPED'
  | 'USER_STOPPED';

interface LinkUpRadarScreenProps {
  onClose?: () => void;
  navigation?: any;
}

export const LinkUpRadarScreen: React.FC<LinkUpRadarScreenProps> = ({ onClose, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const user = useUserStore((s) => s.user);
  const { peers, isScanning, startScanning, stopScanning, connectPeer, disconnectPeer } = usePeerStore();
  const { records, loadTrustRecords, setTrustLevel, getTrustLevel } = useTrustStore();

  const [radarState, setRadarState] = useState<RadarState>('INITIALIZING');
  const [selectedPeer, setSelectedPeer] = useState<NearbyPeer | null>(null);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const radarSpinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadTrustRecords();

    // Check permissions and start real nearby discovery
    const initRadar = async () => {
      setRadarState('REQUESTING_PERMISSIONS');
      if (Platform.OS === 'android') {
        const hasLocation = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        if (!hasLocation) {
          const req = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
          if (req !== PermissionsAndroid.RESULTS.GRANTED) {
            setRadarState('LOCATION_PERMISSION_REQUIRED');
            return;
          }
        }
      }

      setRadarState('STARTING_DISCOVERY');
      try {
        await startScanning();
        setRadarState(peers.length > 0 ? 'DEVICES_FOUND' : 'SEARCHING');
      } catch (err) {
        setRadarState('DISCOVERY_ERROR');
      }
    };

    initRadar();

    // Radar animations
    const spinLoop = Animated.loop(
      Animated.timing(radarSpinAnim, {
        toValue: 1,
        duration: 4000,
        useNativeDriver: true,
      })
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.3,
          duration: 1600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          useNativeDriver: true,
        }),
      ])
    );

    spinLoop.start();
    pulseLoop.start();

    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, []);

  useEffect(() => {
    if (radarState === 'SEARCHING' || radarState === 'DEVICES_FOUND') {
      setRadarState(peers.length > 0 ? 'DEVICES_FOUND' : 'SEARCHING');
    }
  }, [peers.length]);

  const handleToggleDiscovery = async () => {
    triggerHaptic('medium');
    if (isScanning) {
      await stopScanning();
      setRadarState('USER_STOPPED');
    } else {
      setRadarState('STARTING_DISCOVERY');
      await startScanning();
      setRadarState(peers.length > 0 ? 'DEVICES_FOUND' : 'SEARCHING');
    }
  };

  const spin = radarSpinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const mapCenterX = width * 0.5;
  const mapCenterY = height * 0.44;

  const calculateNodePosition = (index: number, total: number) => {
    const angle = (2 * Math.PI * index) / Math.max(total, 1) - Math.PI / 2;
    const radiusPx = Math.min(width, height) * 0.28;
    const x = mapCenterX + radiusPx * Math.cos(angle) - 28;
    const y = mapCenterY + radiusPx * Math.sin(angle) - 28;
    return { x, y };
  };

  const getTrustBadgeColor = (level: string) => {
    switch (level) {
      case 'TRUSTED':
        return '#10B981';
      case 'VERIFIED':
        return '#3B82F6';
      case 'UNVERIFIED':
        return '#F59E0B';
      case 'BLOCKED':
        return '#EF4444';
      case 'UNKNOWN':
      default:
        return '#94A3B8';
    }
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#090D16' : '#F1F5F9' }]}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <TouchableOpacity
          onPress={() => (onClose ? onClose() : navigation?.goBack())}
          style={styles.headerBtn}
          accessibilityLabel="Close Radar"
        >
          <Icon name="back" size={24} color={isDark ? '#FFFFFF' : '#0F172A'} />
        </TouchableOpacity>

        <View style={{ alignItems: 'center' }}>
          <AppText variant="lg" weight="bold" style={{ color: isDark ? '#FFFFFF' : '#0F172A' }}>
            LinkUp Radar
          </AppText>
          <AppText variant="xs" style={{ color: '#94A3B8' }}>
            Discover LinkUp devices nearby
          </AppText>
        </View>

        <TouchableOpacity
          onPress={handleToggleDiscovery}
          style={[styles.headerBtn, { backgroundColor: isScanning ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.2)' }]}
          accessibilityLabel="Toggle Discovery"
        >
          <Icon name="wifi" size={20} color={isScanning ? '#10B981' : '#94A3B8'} />
        </TouchableOpacity>
      </View>

      {/* Radar Canvas Body */}
      <View style={styles.canvas}>
        {/* Concentric Proximity Rings */}
        <View
          style={[
            styles.radarRing,
            {
              width: Math.min(width, height) * 0.72,
              height: Math.min(width, height) * 0.72,
              borderRadius: (Math.min(width, height) * 0.72) / 2,
              left: mapCenterX - (Math.min(width, height) * 0.72) / 2,
              top: mapCenterY - (Math.min(width, height) * 0.72) / 2,
            },
          ]}
        />
        <View
          style={[
            styles.radarRing,
            {
              width: Math.min(width, height) * 0.44,
              height: Math.min(width, height) * 0.44,
              borderRadius: (Math.min(width, height) * 0.44) / 2,
              left: mapCenterX - (Math.min(width, height) * 0.44) / 2,
              top: mapCenterY - (Math.min(width, height) * 0.44) / 2,
            },
          ]}
        />

        {/* Animated Radar Sweep Rotation */}
        {isScanning && (
          <Animated.View
            style={[
              styles.sweep,
              {
                width: Math.min(width, height) * 0.72,
                height: Math.min(width, height) * 0.72,
                borderRadius: (Math.min(width, height) * 0.72) / 2,
                left: mapCenterX - (Math.min(width, height) * 0.72) / 2,
                top: mapCenterY - (Math.min(width, height) * 0.72) / 2,
                transform: [{ rotate: spin }],
              },
            ]}
          />
        )}

        {/* Center Node (YOU) */}
        <View style={[styles.centerUserNode, { left: mapCenterX - 28, top: mapCenterY - 28 }]}>
          <Animated.View
            style={[
              styles.centerPulse,
              {
                borderColor: '#3B82F6',
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <AppAvatar name={user?.name || 'YOU'} uri={user?.avatar} size={56} />
          <View style={styles.youBadge}>
            <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', fontSize: 9 }}>
              YOU
            </AppText>
          </View>
        </View>

        {/* Discovered Peer Nodes */}
        {peers.map((peer, idx) => {
          const pos = calculateNodePosition(idx, peers.length);
          const trust = getTrustLevel(peer.id);
          const badgeColor = getTrustBadgeColor(trust);

          return (
            <TouchableOpacity
              key={peer.id}
              activeOpacity={0.8}
              onPress={() => {
                triggerHaptic('light');
                setSelectedPeer(peer);
              }}
              accessibilityLabel={`Discovered device ${peer.name}`}
              style={[styles.peerNode, { left: pos.x, top: pos.y }]}
            >
              <AppAvatar name={peer.name} uri={peer.avatar} status={peer.status} size={52} />
              <View style={[styles.trustDot, { backgroundColor: badgeColor }]} />
              <AppText variant="xs" weight="bold" numberOfLines={1} style={{ marginTop: 2, color: isDark ? '#FFFFFF' : '#0F172A', fontSize: 10 }}>
                {peer.name.split(' ')[0]}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Radar State Status Bar */}
      <View style={[styles.statusBar, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
        {isScanning ? (
          <ActivityIndicator size="small" color="#3B82F6" style={{ marginRight: spacing.xs }} />
        ) : (
          <Icon name="nearby" size={16} color={themeColors.textMuted} style={{ marginRight: spacing.xs }} />
        )}
        <AppText variant="xs" weight="semiBold" colorKey="text">
          {radarState === 'SEARCHING'
            ? 'Searching for LinkUp P2P mesh nodes...'
            : radarState === 'DEVICES_FOUND'
            ? `${peers.length} LinkUp device(s) discovered nearby`
            : radarState === 'USER_STOPPED'
            ? 'Radar discovery paused by user'
            : `Status: ${radarState}`}
        </AppText>
      </View>

      {/* Peer Details Modal */}
      <Modal visible={selectedPeer !== null} transparent animationType="slide" onRequestClose={() => setSelectedPeer(null)}>
        <View style={styles.modalOverlay}>
          {selectedPeer && (
            <View style={[styles.detailsCard, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', paddingBottom: Math.max(insets.bottom + spacing.md, spacing.xl) }]}>
              <TouchableOpacity onPress={() => setSelectedPeer(null)} style={styles.closeCardBtn}>
                <Icon name="close" size={20} color={themeColors.textMuted} />
              </TouchableOpacity>

              <AppAvatar name={selectedPeer.name} uri={selectedPeer.avatar} status={selectedPeer.status} size={76} />
              <AppText variant="xl" weight="bold" style={{ marginTop: spacing.sm }}>
                {selectedPeer.name}
              </AppText>
              <AppText variant="sm" colorKey="primary" weight="semiBold">
                {selectedPeer.username}
              </AppText>

              {/* Status Row */}
              <View style={styles.statusDetailsRow}>
                <View style={[styles.statusPill, { backgroundColor: 'rgba(59, 130, 246, 0.12)' }]}>
                  <AppText variant="xs" weight="bold" colorKey="primary">
                    {formatDistance(selectedPeer.distanceMeters)} away
                  </AppText>
                </View>
                <View style={[styles.statusPill, { backgroundColor: 'rgba(16, 185, 129, 0.12)', marginLeft: spacing.xs }]}>
                  <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
                    {formatSignalStrength(selectedPeer.signalStrength)}
                  </AppText>
                </View>
                <View style={[styles.statusPill, { backgroundColor: `${getTrustBadgeColor(getTrustLevel(selectedPeer.id))}20`, marginLeft: spacing.xs }]}>
                  <AppText variant="xs" weight="bold" style={{ color: getTrustBadgeColor(getTrustLevel(selectedPeer.id)) }}>
                    {getTrustLevel(selectedPeer.id)}
                  </AppText>
                </View>
              </View>

              {/* Actions Grid */}
              <View style={styles.actionsGrid}>
                <AppButton
                  title={selectedPeer.status === 'connected' ? 'Disconnect' : 'Connect'}
                  onPress={async () => {
                    triggerHaptic('medium');
                    if (selectedPeer.status === 'connected') {
                      await disconnectPeer(selectedPeer.id);
                    } else {
                      await connectPeer(selectedPeer.id);
                    }
                    setSelectedPeer(null);
                  }}
                  variant={selectedPeer.status === 'connected' ? 'secondary' : 'primary'}
                  style={{ flex: 1, marginRight: spacing.xs }}
                  accessibilityLabel="Connect action"
                />
                <AppButton
                  title="View Profile"
                  onPress={() => {
                    const target = selectedPeer;
                    setSelectedPeer(null);
                    if (navigation) navigation.navigate('UserProfile', { peer: target });
                  }}
                  variant="outline"
                  style={{ flex: 1, marginLeft: spacing.xs }}
                  accessibilityLabel="View Profile"
                />
              </View>

              <View style={{ flexDirection: 'row', marginTop: spacing.sm, width: '100%' }}>
                <AppButton
                  title="Trust Device"
                  onPress={async () => {
                    triggerHaptic('medium');
                    await setTrustLevel(selectedPeer.id, selectedPeer.name, selectedPeer.deviceId, 'TRUSTED');
                    setSelectedPeer(null);
                  }}
                  variant="outline"
                  size="sm"
                  style={{ flex: 1, marginRight: spacing.xs }}
                  accessibilityLabel="Trust user"
                />
                <AppButton
                  title={getTrustLevel(selectedPeer.id) === 'BLOCKED' ? 'Unblock' : 'Block Device'}
                  onPress={async () => {
                    triggerHaptic('medium');
                    const isB = getTrustLevel(selectedPeer.id) === 'BLOCKED';
                    await setTrustLevel(selectedPeer.id, selectedPeer.name, selectedPeer.deviceId, isB ? 'UNKNOWN' : 'BLOCKED');
                    setSelectedPeer(null);
                  }}
                  variant="danger"
                  size="sm"
                  style={{ flex: 1, marginLeft: spacing.xs }}
                  accessibilityLabel="Block user"
                />
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    zIndex: 10,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvas: {
    ...StyleSheet.absoluteFill,
  },
  radarRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(59, 130, 246, 0.25)',
    borderStyle: 'dashed',
  },
  sweep: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(59, 130, 246, 0.15)',
    borderTopColor: '#3B82F6',
  },
  centerUserNode: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPulse: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    opacity: 0.5,
  },
  youBadge: {
    position: 'absolute',
    bottom: -4,
    backgroundColor: '#3B82F6',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  peerNode: {
    position: 'absolute',
    alignItems: 'center',
  },
  trustDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  statusBar: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    elevation: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  detailsCard: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
  },
  closeCardBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 4,
  },
  statusDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.xs,
  },
  actionsGrid: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    width: '100%',
  },
});
