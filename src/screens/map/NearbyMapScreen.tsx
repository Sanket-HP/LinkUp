import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  useWindowDimensions,
  TextInput,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { usePeerStore } from '../../store/peerStore';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useConversationStore } from '../../store/conversationStore';
import contactService from '../../contacts/services/ContactService';
import callService from '../../calls/services/CallService';
import { formatDistance, formatSignalStrength, formatTimestamp } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'NearbyMap'>;

export const NearbyMapScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const user = useUserStore((s) => s.user);
  const { peers, isScanning, startScanning } = usePeerStore();
  const getOrCreateConversation = useConversationStore((s) => s.getOrCreateConversation);
  const setActiveConversationId = useConversationStore((s) => s.setActiveConversationId);

  const [zoomLevel, setZoomLevel] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeer, setSelectedPeer] = useState<NearbyPeer | null>(null);
  const [peerFriendStatus, setPeerFriendStatus] = useState<string>('none');

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const radarAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Animation lifecycle - stop when screen is unfocused to protect battery
  useFocusEffect(
    useCallback(() => {
      const radarLoop = Animated.loop(
        Animated.timing(radarAnim, {
          toValue: 1,
          duration: 3500,
          useNativeDriver: true,
        })
      );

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
    }, [])
  );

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

  const calculatePeerPosition = (index: number, total: number) => {
    const angle = (2 * Math.PI * index) / Math.max(total, 1) - Math.PI / 2;
    const radiusPx = Math.min(width, height) * 0.28 * zoomLevel;
    const x = mapCenterX + radiusPx * Math.cos(angle) - 28;
    const y = mapCenterY + radiusPx * Math.sin(angle) - 28;
    return { x, y };
  };

  const handleSelectPeerNode = (peer: NearbyPeer) => {
    triggerHaptic('light');
    setSelectedPeer(peer);
    const friendStatus = contactService.getFriendStatus(peer.id);
    setPeerFriendStatus(friendStatus);
  };

  const handleAddFriend = async () => {
    if (!selectedPeer) return;
    triggerHaptic('medium');
    try {
      await contactService.sendContactRequest(selectedPeer.id);
      Alert.alert('Friend Request Sent', `Sent friend request to ${selectedPeer.name}.`);
      setPeerFriendStatus('pending_outgoing');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send friend request');
    }
  };

  const handleOpenChat = () => {
    if (!selectedPeer) return;
    triggerHaptic('light');
    const conv = getOrCreateConversation(selectedPeer);
    setActiveConversationId(conv.id);
    setSelectedPeer(null);
    navigation.navigate('Chat', { conversationId: conv.id, peer: selectedPeer });
  };

  const handleVoiceCall = () => {
    if (!selectedPeer) return;
    triggerHaptic('medium');
    callService.startCall(selectedPeer.id, 'audio');
  };

  const handleVideoCall = () => {
    if (!selectedPeer) return;
    triggerHaptic('medium');
    callService.startVideoCall(selectedPeer.id);
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#090D16' : '#F1F5F9' }]}>
      {/* Header Overlay */}
      <View style={[styles.headerOverlay, { paddingTop: topPadding }]}>
        <View style={styles.topRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={[styles.circleBtn, { backgroundColor: themeColors.surface }]}
            accessibilityLabel="Back"
          >
            <Icon name="back" size={20} color={themeColors.text} />
          </TouchableOpacity>

          <View style={[styles.titleCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <Icon name="map" size={18} color={themeColors.primary} style={{ marginRight: 6 }} />
            <AppText variant="sm" weight="bold">
              Live P2P Mesh Map
            </AppText>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: peers.length > 0 ? '#10B981' : isScanning ? '#F59E0B' : '#94A3B8' },
              ]}
            />
          </View>

          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              startScanning();
            }}
            style={[styles.circleBtn, { backgroundColor: themeColors.primaryContainer }]}
            accessibilityLabel="Refresh scanner"
          >
            <Icon name="refresh" size={18} color={themeColors.primary} />
          </TouchableOpacity>
        </View>

        {/* Search Bar Overlay */}
        <View style={[styles.searchBar, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <Icon name="search" size={16} color={themeColors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search nearby mesh nodes..."
            placeholderTextColor={themeColors.textMuted}
            style={[styles.searchInput, { color: themeColors.text }]}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="close" size={14} color={themeColors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Map Topology Canvas */}
      <View style={styles.mapCanvas}>
        {/* Proximity Distance Rings */}
        <View
          style={[
            styles.proximityRing,
            {
              width: Math.min(width, height) * 0.72 * zoomLevel,
              height: Math.min(width, height) * 0.72 * zoomLevel,
              borderRadius: (Math.min(width, height) * 0.72 * zoomLevel) / 2,
              borderColor: isDark ? 'rgba(59, 130, 246, 0.18)' : 'rgba(59, 130, 246, 0.25)',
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
              borderColor: isDark ? 'rgba(59, 130, 246, 0.28)' : 'rgba(59, 130, 246, 0.35)',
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
          <AppAvatar name={user?.name || 'YOU'} uri={user?.avatar} size={42} />
        </View>

        {/* Connection topology lines and Peer Markers */}
        {filteredPeers.map((peer, idx) => {
          const pos = calculatePeerPosition(idx, filteredPeers.length);
          const isSelected = selectedPeer?.id === peer.id;
          const isConnected = peer.status === 'connected' || peer.status === 'nearby';

          return (
            <React.Fragment key={peer.id}>
              {/* Connection Line */}
              <View
                style={[
                  styles.connectionLine,
                  {
                    left: mapCenterX,
                    top: mapCenterY,
                    width: Math.sqrt(Math.pow(pos.x + 28 - mapCenterX, 2) + Math.pow(pos.y + 28 - mapCenterY, 2)),
                    transform: [
                      {
                        rotate: `${Math.atan2(pos.y + 28 - mapCenterY, pos.x + 28 - mapCenterX)}rad`,
                      },
                    ],
                    borderColor: isConnected ? '#10B981' : '#94A3B8',
                    borderStyle: isConnected ? 'solid' : 'dashed',
                  },
                ]}
              />

              {/* Peer Marker */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleSelectPeerNode(peer)}
                style={[
                  styles.peerMarkerContainer,
                  { left: pos.x, top: pos.y },
                  isSelected && styles.selectedMarkerContainer,
                ]}
              >
                <AppAvatar name={peer.name} uri={peer.avatar} status={peer.status} size={46} />
                <View style={[styles.markerBadge, { backgroundColor: themeColors.surface }]}>
                  <AppText variant="xs" weight="bold" numberOfLines={1} style={{ fontSize: 10 }}>
                    {peer.name.split(' ')[0]}
                  </AppText>
                  <AppText variant="xs" colorKey="primary" style={{ fontSize: 8 }}>
                    {formatDistance(peer.distanceMeters)}
                  </AppText>
                </View>
              </TouchableOpacity>
            </React.Fragment>
          );
        })}
      </View>

      {/* Map Control Buttons */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          onPress={() => setZoomLevel((z) => Math.min(z + 0.2, 1.6))}
          style={[styles.controlBtn, { backgroundColor: themeColors.surface }]}
          accessibilityLabel="Zoom in map"
        >
          <Icon name="plus" size={18} color={themeColors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setZoomLevel((z) => Math.max(z - 0.2, 0.6))}
          style={[styles.controlBtn, { backgroundColor: themeColors.surface, marginTop: spacing.xs }]}
          accessibilityLabel="Zoom out map"
        >
          <Icon name="close" size={14} color={themeColors.text} />
        </TouchableOpacity>
      </View>

      {/* Selected Peer Action Card */}
      {selectedPeer && (
        <View style={[styles.selectedCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <TouchableOpacity onPress={() => setSelectedPeer(null)} style={styles.closeCardBtn}>
            <Icon name="close" size={16} color={themeColors.textMuted} />
          </TouchableOpacity>

          <View style={styles.cardHeaderRow}>
            <AppAvatar name={selectedPeer.name} uri={selectedPeer.avatar} status={selectedPeer.status} size={52} />
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <AppText variant="md" weight="bold">
                {selectedPeer.name}
              </AppText>
              <AppText variant="xs" colorKey="primary" weight="semiBold">
                {selectedPeer.username}
              </AppText>
              <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                {formatDistance(selectedPeer.distanceMeters)} away • {formatSignalStrength(selectedPeer.signalStrength)}
              </AppText>
            </View>
          </View>

          {/* Action Row according to Friend Request rules */}
          {peerFriendStatus === 'accepted' ? (
            <View style={styles.actionRow}>
              <AppButton title="Message" onPress={handleOpenChat} variant="primary" size="md" style={{ flex: 0.32 }} />
              <AppButton title="Voice" onPress={handleVoiceCall} variant="secondary" size="md" style={{ flex: 0.31 }} />
              <AppButton title="Video" onPress={handleVideoCall} variant="secondary" size="md" style={{ flex: 0.31 }} />
            </View>
          ) : peerFriendStatus === 'pending_outgoing' ? (
            <View style={{ marginTop: spacing.sm }}>
              <AppButton title="Friend Request Sent (Pending)" onPress={() => {}} disabled variant="secondary" size="md" fullWidth />
            </View>
          ) : (
            <View style={{ marginTop: spacing.sm }}>
              <AppButton title="Add Friend" onPress={handleAddFriend} variant="primary" size="md" fullWidth />
            </View>
          )}
        </View>
      )}

      {/* Empty State Banner when no peers discovered */}
      {peers.length === 0 && (
        <View style={[styles.emptyBanner, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <Icon name="nearby" size={20} color={themeColors.primary} />
          <View style={{ marginLeft: spacing.sm, flex: 1 }}>
            <AppText variant="sm" weight="bold">
              Searching for nearby LinkUp devices...
            </AppText>
            <AppText variant="xs" colorKey="textMuted">
              Keep LinkUp open on nearby devices to establish offline P2P mesh connections.
            </AppText>
          </View>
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
  headerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  titleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    elevation: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    height: 42,
    borderRadius: radius.full,
    borderWidth: 1,
    marginTop: spacing.xs,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.xs,
    fontSize: 13,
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
    borderColor: 'rgba(59, 130, 246, 0.25)',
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
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    opacity: 0.6,
  },
  connectionLine: {
    position: 'absolute',
    height: 0,
    borderTopWidth: 1.5,
    transformOrigin: 'top left',
  },
  peerMarkerContainer: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 10,
  },
  selectedMarkerContainer: {
    transform: [{ scale: 1.15 }],
    zIndex: 15,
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
    zIndex: 20,
  },
  controlBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  selectedCard: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    zIndex: 25,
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
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  emptyBanner: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    elevation: 4,
  },
});
