import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Image,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { NearbyUserCard } from '../../components/home/NearbyUserCard';
import { LinkUpMeshMapPreview } from '../../components/home/LinkUpMeshMapPreview';
import { EmptyState } from '../../components/common/EmptyState';
import { NearbyPeer, Conversation } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useUserStore } from '../../store/userStore';
import { usePeerStore } from '../../store/peerStore';
import { useConversationStore } from '../../store/conversationStore';
import { useSettingsStore } from '../../store/settingsStore';
import { BRAND_ASSETS } from '../../constants/assets';
import { NetworkStatusScreen } from '../../dashboard/components/NetworkStatusScreen';
import { MyQRCodeScreen } from '../../contacts/components/MyQRCodeScreen';
import { ScanQRCodeScreen } from '../../contacts/components/ScanQRCodeScreen';
import { GlobalSearchModal } from '../../dashboard/components/GlobalSearchModal';
import contactService from '../../contacts/services/ContactService';
import { formatTime } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

import { useQRScanStore } from '../../store/qrScanStore';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const user = useUserStore((s) => s.user);
  const { peers, isScanning, startScanning, stopScanning } = usePeerStore();
  const conversations = useConversationStore((s) => s.conversations);
  const getOrCreateConversation = useConversationStore((s) => s.getOrCreateConversation);
  const setActiveConversationId = useConversationStore((s) => s.setActiveConversationId);
  const { isScannerVisible, openScannerWithBiometric, closeScanner } = useQRScanStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showNetworkStatus, setShowNetworkStatus] = useState(false);
  const [showMyQR, setShowMyQR] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const trustedContacts = contactService.getTrustedContacts();
  const isConnected = peers.length > 0;
  const statusText = isConnected
    ? `${peers.length} Nearby Peer${peers.length > 1 ? 's' : ''} Connected`
    : 'No LinkUp peers reachable';

  useEffect(() => {
    startScanning();
    return () => {
      stopScanning();
    };
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await startScanning();
    setTimeout(() => setRefreshing(false), 800);
  };

  const handlePeerPress = (peer: NearbyPeer) => {
    triggerHaptic('light');
    navigation.navigate('UserProfile', { peer });
  };

  const handleMessagePress = (peer: NearbyPeer) => {
    triggerHaptic('light');
    const conv = getOrCreateConversation(peer);
    setActiveConversationId(conv.id);
    navigation.navigate('Chat', { conversationId: conv.id, peer });
  };

  const handleSelectConv = (conv: Conversation) => {
    triggerHaptic('light');
    const peer: NearbyPeer = {
      id: conv.peerId,
      deviceId: conv.peerId,
      name: conv.peerName,
      displayName: conv.peerName,
      username: conv.peerUsername || '@peer',
      bio: '',
      avatar: conv.peerAvatar,
      distanceMeters: conv.distanceMeters || 5,
      status: conv.peerStatus || 'nearby',
      signalStrength: 'good',
      rssi: -55,
      lastSeen: Date.now(),
    };
    setActiveConversationId(conv.id);
    navigation.navigate('Chat', { conversationId: conv.id, peer });
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Top Header with Safe Area Inset */}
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
        <View style={styles.headerTitleRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate('EditProfile')}
            accessibilityLabel="View profile"
            accessibilityRole="button"
          >
            <AppAvatar name={user?.name || 'User'} uri={user?.avatar} size={40} />
          </TouchableOpacity>

          <View style={styles.greetingBox}>
            <AppText variant="xs" colorKey="textMuted">
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Friend'}
            </AppText>

            <View style={styles.brandRow}>
              <Image source={BRAND_ASSETS.smallAppMark} style={styles.brandMark} resizeMode="contain" />
              <AppText variant="lg" weight="bold" colorKey="primary" style={{ marginLeft: 6 }}>
                LinkUp
              </AppText>
              <View style={[styles.liveDot, { backgroundColor: isConnected ? themeColors.online : themeColors.offline }]} />
            </View>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setShowSearch(true)}
            accessibilityLabel="Search"
            accessibilityRole="button"
            style={[styles.headerIconBtn, { backgroundColor: themeColors.surfaceVariant, marginRight: spacing.xs }]}
          >
            <Icon name="search" size={18} color={themeColors.text} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate('Settings')}
            accessibilityLabel="Settings"
            accessibilityRole="button"
            style={[styles.headerIconBtn, { backgroundColor: themeColors.surfaceVariant }]}
          >
            <Icon name="settings" size={18} color={themeColors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={themeColors.primary} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* P2P Status Card */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            triggerHaptic('light');
            setShowNetworkStatus(true);
          }}
          accessibilityLabel="Network status details"
          accessibilityRole="button"
          style={[
            styles.statusBanner,
            {
              backgroundColor: isConnected ? 'rgba(16, 185, 129, 0.08)' : 'rgba(148, 163, 184, 0.08)',
              borderColor: isConnected ? 'rgba(16, 185, 129, 0.2)' : themeColors.border,
            },
          ]}
        >
          <View style={[styles.statusIconBox, { backgroundColor: isConnected ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)' }]}>
            <Icon name="wifi" size={18} color={isConnected ? '#10B981' : themeColors.textMuted} />
          </View>

          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <AppText variant="sm" weight="bold" colorKey={isConnected ? 'online' : 'text'}>
              {statusText}
            </AppText>
            <AppText variant="xs" colorKey="textMuted">
              {isScanning ? `Offline P2P Mesh Active (${peers.length} reachable)` : 'P2P Scanner paused'}
            </AppText>
          </View>

          <Icon name="chevron-right" size={16} color={themeColors.textMuted} />
        </TouchableOpacity>

        {/* Quick Action Cards Grid */}
        <View style={styles.quickActionRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('NearbyMap');
            }}
            accessibilityLabel="Live Map"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="map" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              Live Map
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('Trust');
            }}
            accessibilityLabel="LinkUp Trust"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="shield-check" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              Trust
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('Groups');
            }}
            accessibilityLabel="LinkUp Groups"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="users" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              Groups
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('PendingMessages');
            }}
            accessibilityLabel="Pending Queue"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="clock" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              Queue
            </AppText>
          </TouchableOpacity>
        </View>

        <View style={[styles.quickActionRow, { marginTop: -spacing.xs }]}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('Contacts');
            }}
            accessibilityLabel="New Message"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="message-plus" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              New Msg
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('Nearby');
            }}
            accessibilityLabel="Nearby Devices"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="nearby" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              Nearby
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              openScannerWithBiometric();
            }}
            accessibilityLabel="Scan QR"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="qr-code" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              Scan QR
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              setShowMyQR(true);
            }}
            accessibilityLabel="My QR Code"
            accessibilityRole="button"
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
          >
            <Icon name="qr-code" size={20} color={themeColors.primary} />
            <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
              My QR
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Mini Live P2P Mesh Map Preview */}
        <LinkUpMeshMapPreview
          peers={peers}
          isScanning={isScanning}
          onOpenLiveMap={() => navigation.navigate('NearbyMap')}
        />

        {/* Discovered Nearby Devices Section */}
        <View style={styles.sectionHeader}>
          <AppText variant="md" weight="bold">
            Discovered Nearby Devices
          </AppText>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Nearby')}
            accessibilityLabel="See all nearby devices"
          >
            <AppText variant="xs" weight="semiBold" colorKey="primary">
              See All ({peers.length})
            </AppText>
          </TouchableOpacity>
        </View>

        {peers.length > 0 ? (
          <FlatList
            horizontal
            data={peers.slice(0, 5)}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalList}
            renderItem={({ item }) => (
              <NearbyUserCard
                peer={item}
                onPress={handlePeerPress}
                onMessagePress={handleMessagePress}
                horizontal
              />
            )}
          />
        ) : (
          <View style={[styles.compactScanningCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <Icon name="nearby" size={22} color={themeColors.primary} />
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <AppText variant="sm" weight="bold">
                No LinkUp peers nearby
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                Keep LinkUp open to discover nearby offline devices.
              </AppText>
            </View>
          </View>
        )}

        {/* Recent Conversations Section */}
        <View style={[styles.sectionHeader, { marginTop: spacing.md }]}>
          <AppText variant="md" weight="bold">
            Recent Conversations ({conversations.length})
          </AppText>
        </View>

        {conversations.length > 0 ? (
          conversations.map((conv) => (
            <TouchableOpacity
              key={conv.id}
              activeOpacity={0.75}
              onPress={() => handleSelectConv(conv)}
              accessibilityLabel={`Conversation with ${conv.peerName}`}
              accessibilityRole="button"
              style={[styles.convCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
            >
              <AppAvatar name={conv.peerName} uri={conv.peerAvatar} size={44} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="sm" weight="bold">
                    {conv.peerName}
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted">
                    {formatTime(conv.lastMessageAt || conv.lastMessageTime || Date.now())}
                  </AppText>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                  <AppText variant="xs" colorKey="textMuted" numberOfLines={1} style={{ flex: 1 }}>
                    {conv.lastMessage || 'No messages yet'}
                  </AppText>
                  {conv.unreadCount > 0 && (
                    <View style={[styles.unreadBadge, { backgroundColor: themeColors.primary }]}>
                      <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', fontSize: 10 }}>
                        {conv.unreadCount}
                      </AppText>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <EmptyState
            useBrandLogo
            title="No Conversations Yet"
            description="Tap New Msg or Scan QR to connect and chat offline."
            actionTitle="Discover Nearby"
            onAction={() => navigation.navigate('Nearby')}
          />
        )}
      </ScrollView>

      {/* Overlays */}
      <Modal visible={showNetworkStatus} animationType="slide">
        <NetworkStatusScreen onClose={() => setShowNetworkStatus(false)} />
      </Modal>

      <Modal visible={showMyQR} animationType="slide">
        <MyQRCodeScreen onClose={() => setShowMyQR(false)} />
      </Modal>

      <Modal visible={isScannerVisible} animationType="slide">
        <ScanQRCodeScreen onClose={closeScanner} navigation={navigation} />
      </Modal>

      <Modal visible={showSearch} animationType="slide">
        <GlobalSearchModal
          onClose={() => setShowSearch(false)}
          onSelectConversation={handleSelectConv}
        />
      </Modal>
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
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greetingBox: {
    marginLeft: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandMark: {
    width: 18,
    height: 18,
    borderRadius: 4,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginLeft: spacing.xs,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  statusIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  actionCard: {
    width: '23%',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  horizontalList: {
    paddingBottom: spacing.xs,
  },
  compactScanningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  unreadBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    marginLeft: spacing.xs,
  },
});
