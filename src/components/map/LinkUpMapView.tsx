import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  useWindowDimensions,
  TextInput,
} from 'react-native';
import { AppText } from '../common/AppText';
import { AppAvatar } from '../common/AppAvatar';
import { Icon } from '../common/Icon';
import { NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { formatDistance, formatSignalStrength } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

interface LinkUpMapViewProps {
  userLocationName?: string;
  peers: NearbyPeer[];
  onPeerSelect: (peer: NearbyPeer) => void;
  onRefreshScanner: () => void;
  isScanning: boolean;
}

export const LinkUpMapView: React.FC<LinkUpMapViewProps> = ({
  userLocationName = 'My Device Node',
  peers,
  onPeerSelect,
  onRefreshScanner,
  isScanning,
}) => {
  const { width, height } = useWindowDimensions();
  const [zoomLevel, setZoomLevel] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeer, setSelectedPeer] = useState<NearbyPeer | null>(null);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const radarAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Radar sweep rotation
    const radarLoop = Animated.loop(
      Animated.timing(radarAnim, {
        toValue: 1,
        duration: 4000,
        useNativeDriver: true,
      })
    );

    // Pulse ring scale animation
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.25,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );

    radarLoop.start();
    pulseLoop.start();

    return () => {
      radarLoop.stop();
      pulseLoop.stop();
    };
  }, []);

  const radarSpin = radarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const filteredPeers = peers.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.username.toLowerCase().includes(q);
  });

  const mapCenterY = height * 0.42;
  const mapCenterX = width * 0.5;

  // Polar coordinate placement for nearby peers around user center node
  const calculatePeerPosition = (index: number, total: number, distanceMeters = 10) => {
    const angle = (2 * Math.PI * index) / Math.max(total, 1) - Math.PI / 2;
    const radiusPx = Math.min(width, height) * 0.28 * zoomLevel;
    const x = mapCenterX + radiusPx * Math.cos(angle) - 28;
    const y = mapCenterY + radiusPx * Math.sin(angle) - 28;
    return { x, y };
  };

  const handleZoomIn = () => {
    triggerHaptic('light');
    setZoomLevel((z) => Math.min(z + 0.2, 1.6));
  };

  const handleZoomOut = () => {
    triggerHaptic('light');
    setZoomLevel((z) => Math.max(z - 0.2, 0.6));
  };

  const handleRecenter = () => {
    triggerHaptic('medium');
    setZoomLevel(1);
    setSelectedPeer(null);
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#090D16' : '#F1F5F9' }]}>
      {/* Search Header Overlay */}
      <View style={styles.searchOverlay}>
        <View style={[styles.searchBar, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <Icon name="search" size={18} color={themeColors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search nearby mesh nodes..."
            placeholderTextColor={themeColors.textMuted}
            style={[styles.searchInput, { color: themeColors.text }]}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="close" size={16} color={themeColors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Map Canvas & Radar Circles */}
      <View style={styles.mapCanvas}>
        {/* Concentric Proximity Distance Rings */}
        <View
          style={[
            styles.proximityRing,
            {
              width: Math.min(width, height) * 0.72 * zoomLevel,
              height: Math.min(width, height) * 0.72 * zoomLevel,
              borderRadius: (Math.min(width, height) * 0.72 * zoomLevel) / 2,
              borderColor: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.2)',
              left: mapCenterX - (Math.min(width, height) * 0.72 * zoomLevel) / 2,
              top: mapCenterY - (Math.min(width, height) * 0.72 * zoomLevel) / 2,
            },
          ]}
        />
        <View
          style={[
            styles.proximityRing,
            {
              width: Math.min(width, height) * 0.44 * zoomLevel,
              height: Math.min(width, height) * 0.44 * zoomLevel,
              borderRadius: (Math.min(width, height) * 0.44 * zoomLevel) / 2,
              borderColor: isDark ? 'rgba(59, 130, 246, 0.25)' : 'rgba(59, 130, 246, 0.3)',
              left: mapCenterX - (Math.min(width, height) * 0.44 * zoomLevel) / 2,
              top: mapCenterY - (Math.min(width, height) * 0.44 * zoomLevel) / 2,
            },
          ]}
        />

        {/* Animated Radar Sweep */}
        {isScanning && (
          <Animated.View
            style={[
              styles.radarSweep,
              {
                width: Math.min(width, height) * 0.72 * zoomLevel,
                height: Math.min(width, height) * 0.72 * zoomLevel,
                borderRadius: (Math.min(width, height) * 0.72 * zoomLevel) / 2,
                left: mapCenterX - (Math.min(width, height) * 0.72 * zoomLevel) / 2,
                top: mapCenterY - (Math.min(width, height) * 0.72 * zoomLevel) / 2,
                transform: [{ rotate: radarSpin }],
              },
            ]}
          />
        )}

        {/* Center User Location Marker */}
        <View style={[styles.userCenterMarker, { left: mapCenterX - 24, top: mapCenterY - 24 }]}>
          <Animated.View
            style={[
              styles.userPulseRing,
              {
                borderColor: '#3B82F6',
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <View style={styles.userDot}>
            <Icon name="user" size={20} color="#FFFFFF" />
          </View>
        </View>

        {/* Nearby Peer Avatar Markers */}
        {filteredPeers.map((peer, idx) => {
          const pos = calculatePeerPosition(idx, filteredPeers.length, peer.distanceMeters);
          const isSelected = selectedPeer?.id === peer.id;

          return (
            <TouchableOpacity
              key={peer.id}
              activeOpacity={0.8}
              onPress={() => {
                triggerHaptic('light');
                setSelectedPeer(peer);
                onPeerSelect(peer);
              }}
              accessibilityLabel={`Map marker for ${peer.name}`}
              style={[
                styles.peerMarkerContainer,
                { left: pos.x, top: pos.y },
                isSelected && styles.selectedMarkerContainer,
              ]}
            >
              <AppAvatar name={peer.name} uri={peer.avatar} status={peer.status} size={48} />
              <View style={[styles.markerBadge, { backgroundColor: themeColors.surface }]}>
                <AppText variant="xs" weight="bold" numberOfLines={1} style={{ fontSize: 10 }}>
                  {peer.name.split(' ')[0]}
                </AppText>
                <AppText variant="xs" colorKey="primary" style={{ fontSize: 8 }}>
                  {formatDistance(peer.distanceMeters)}
                </AppText>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Map Control Buttons */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          onPress={handleRecenter}
          style={[styles.controlBtn, { backgroundColor: themeColors.surface }]}
          accessibilityLabel="Recenter map"
        >
          <Icon name="nearby" size={20} color={themeColors.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleZoomIn}
          style={[styles.controlBtn, { backgroundColor: themeColors.surface, marginTop: spacing.xs }]}
          accessibilityLabel="Zoom in map"
        >
          <Icon name="plus" size={20} color={themeColors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleZoomOut}
          style={[styles.controlBtn, { backgroundColor: themeColors.surface, marginTop: spacing.xs }]}
          accessibilityLabel="Zoom out map"
        >
          <Icon name="close" size={16} color={themeColors.text} />
        </TouchableOpacity>
      </View>

      {/* Selected Peer Preview Popup Card */}
      {selectedPeer && (
        <View style={[styles.selectedCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <TouchableOpacity onPress={() => setSelectedPeer(null)} style={styles.closeCardBtn}>
            <Icon name="close" size={18} color={themeColors.textMuted} />
          </TouchableOpacity>

          <View style={styles.cardHeaderRow}>
            <AppAvatar name={selectedPeer.name} uri={selectedPeer.avatar} status={selectedPeer.status} size={52} />
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <AppText variant="md" weight="bold">
                {selectedPeer.name}
              </AppText>
              <AppText variant="xs" colorKey="primary">
                {selectedPeer.username}
              </AppText>
              <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                {formatDistance(selectedPeer.distanceMeters)} away • {formatSignalStrength(selectedPeer.signalStrength)}
              </AppText>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => onPeerSelect(selectedPeer)}
            style={[styles.connectActionBtn, { backgroundColor: themeColors.primary }]}
          >
            <AppText variant="sm" weight="bold" style={{ color: '#FFFFFF' }}>
              View Profile & Message
            </AppText>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  searchOverlay: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    height: 46,
    borderRadius: radius.full,
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: 14,
  },
  mapCanvas: {
    ...StyleSheet.absoluteFill,
  },
  proximityRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  radarSweep: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    borderTopColor: '#3B82F6',
  },
  userCenterMarker: {
    position: 'absolute',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userPulseRing: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    opacity: 0.6,
  },
  userDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  peerMarkerContainer: {
    position: 'absolute',
    alignItems: 'center',
  },
  selectedMarkerContainer: {
    transform: [{ scale: 1.15 }],
    zIndex: 5,
  },
  markerBadge: {
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
    alignItems: 'center',
    elevation: 2,
  },
  controlsContainer: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.xxl,
    zIndex: 10,
  },
  controlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  selectedCard: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    zIndex: 10,
    elevation: 6,
  },
  closeCardBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectActionBtn: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
