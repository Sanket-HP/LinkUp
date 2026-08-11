import React, { useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { SearchBar } from '../../components/common/SearchBar';
import { NearbyUserCard } from '../../components/home/NearbyUserCard';
import { EmptyState } from '../../components/common/EmptyState';
import { Icon } from '../../components/common/Icon';
import { LinkUpMapView } from '../../components/map/LinkUpMapView';
import { NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { usePeerStore } from '../../store/peerStore';
import { useConversationStore } from '../../store/conversationStore';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Nearby'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const NearbyScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { peers, isScanning, startScanning } = usePeerStore();
  const getOrCreateConversation = useConversationStore((s) => s.getOrCreateConversation);
  const setActiveConversationId = useConversationStore((s) => s.setActiveConversationId);

  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('map');

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const filteredPeers = peers.filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.username.toLowerCase().includes(q) ||
      p.bio.toLowerCase().includes(q)
    );
  });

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
        <View>
          <AppText variant="xl" weight="bold">
            People Nearby
          </AppText>
          <View style={styles.scanStatusRow}>
            {isScanning ? (
              <ActivityIndicator size="small" color={themeColors.primary} style={{ marginRight: spacing.xs }} />
            ) : (
              <Icon name="nearby" size={14} color={themeColors.textMuted} style={{ marginRight: spacing.xs }} />
            )}
            <AppText variant="xs" colorKey="textSecondary">
              {isScanning
                ? `Scanning... (${peers.length} ${peers.length === 1 ? 'person' : 'people'} nearby)`
                : peers.length > 0
                ? `${peers.length} ${peers.length === 1 ? 'person' : 'people'} nearby`
                : 'No people nearby'}
            </AppText>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {/* List / Map View Toggle */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              setViewMode((v) => (v === 'list' ? 'map' : 'list'));
            }}
            accessibilityLabel={`Switch to ${viewMode === 'list' ? 'Map' : 'List'} view`}
            accessibilityRole="button"
            style={[styles.toggleBtn, { backgroundColor: themeColors.surfaceVariant, marginRight: spacing.xs }]}
          >
            <Icon name={viewMode === 'list' ? 'nearby' : 'messages'} size={18} color={themeColors.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => {
              triggerHaptic('light');
              startScanning();
            }}
            accessibilityLabel="Refresh nearby scanner"
            accessibilityRole="button"
            style={[styles.refreshBtn, { backgroundColor: themeColors.primaryContainer }]}
          >
            <Icon name="refresh" size={18} color={themeColors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content Area: Map View vs List View */}
      {viewMode === 'map' ? (
        <LinkUpMapView
          peers={filteredPeers}
          onPeerSelect={handlePeerPress}
          onRefreshScanner={startScanning}
          isScanning={isScanning}
        />
      ) : (
        <View style={styles.content}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search nearby people..."
          />

          <FlatList
            data={filteredPeers}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <NearbyUserCard
                peer={item}
                onPress={handlePeerPress}
                onMessagePress={handleMessagePress}
              />
            )}
            ListEmptyComponent={
              <EmptyState
                icon="nearby"
                title={searchQuery ? 'No Matching Peers' : 'No People Nearby'}
                description={
                  searchQuery
                    ? `No nearby users matching "${searchQuery}".`
                    : 'Keep LinkUp open and nearby devices discoverable.'
                }
                actionTitle="Scan Again"
                onAction={startScanning}
              />
            }
          />
        </View>
      )}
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
  scanStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xxs,
  },
  toggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  listContent: {
    paddingVertical: spacing.xs,
  },
});
