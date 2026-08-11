import React, { useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { SearchBar } from '../../components/common/SearchBar';
import { AppAvatar } from '../../components/common/AppAvatar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { Icon } from '../../components/common/Icon';
import { NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { usePeerStore } from '../../store/peerStore';
import { useConversationStore } from '../../store/conversationStore';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Contacts'>,
  NativeStackScreenProps<RootStackParamList>
>;

type TabType = 'all' | 'connected' | 'nearby';

export const ContactsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const peers = usePeerStore((s) => s.peers);
  const getOrCreateConversation = useConversationStore((s) => s.getOrCreateConversation);
  const setActiveConversationId = useConversationStore((s) => s.setActiveConversationId);

  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const filteredPeers = peers.filter((p) => {
    if (activeTab === 'connected' && p.status !== 'connected') return false;
    if (activeTab === 'nearby' && p.status !== 'nearby') return false;

    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.username.toLowerCase().includes(q) ||
      p.bio.toLowerCase().includes(q)
    );
  });

  const handleOpenProfile = (peer: NearbyPeer) => {
    triggerHaptic('light');
    navigation.navigate('UserProfile', { peer });
  };

  const handleStartChat = (peer: NearbyPeer) => {
    triggerHaptic('light');
    const conv = getOrCreateConversation(peer);
    setActiveConversationId(conv.id);
    navigation.navigate('Chat', { conversationId: conv.id, peer });
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header with Safe Area Inset */}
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
        <AppText variant="xl" weight="bold">
          Contacts & Peers
        </AppText>
      </View>

      <View style={styles.content}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search contacts..."
        />

        {/* Tab selector */}
        <View style={[styles.tabBar, { backgroundColor: themeColors.surfaceVariant }]}>
          {(['all', 'connected', 'nearby'] as TabType[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              activeOpacity={0.75}
              onPress={() => {
                triggerHaptic('light');
                setActiveTab(tab);
              }}
              accessibilityLabel={`Filter ${tab} contacts`}
              accessibilityRole="button"
              style={[
                styles.tabBtn,
                activeTab === tab && { backgroundColor: themeColors.card },
              ]}
            >
              <AppText
                variant="xs"
                weight={activeTab === tab ? 'bold' : 'medium'}
                colorKey={activeTab === tab ? 'primary' : 'textMuted'}
                style={{ textTransform: 'capitalize' }}
                numberOfLines={1}
              >
                {tab} ({tab === 'all' ? peers.length : peers.filter((p) => p.status === tab).length})
              </AppText>
            </TouchableOpacity>
          ))}
        </View>

        {/* Contacts List */}
        <FlatList
          data={filteredPeers}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          renderItem={({ item }) => (
            <View
              style={[
                styles.cardRow,
                { backgroundColor: themeColors.card, borderBottomColor: themeColors.borderLight },
              ]}
            >
              <TouchableOpacity onPress={() => handleOpenProfile(item)}>
                <AppAvatar name={item.name} uri={item.avatar} status={item.status} size={44} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleOpenProfile(item)}
                style={styles.infoBox}
              >
                <AppText variant="sm" weight="bold" numberOfLines={1} ellipsizeMode="tail">
                  {item.name}
                </AppText>
                <AppText variant="xs" colorKey="textSecondary" numberOfLines={1} ellipsizeMode="tail">
                  {item.username}
                </AppText>
                <StatusBadge status={item.status} />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleStartChat(item)}
                accessibilityLabel={`Message ${item.name}`}
                accessibilityRole="button"
                style={[styles.chatIconBtn, { backgroundColor: themeColors.primaryContainer }]}
              >
                <Icon name="messages" size={16} color={themeColors.primary} />
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="contacts"
              title="No Contacts Found"
              description="No nearby or connected peers matching your current filters."
            />
          }
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: radius.md,
    padding: 2,
    marginVertical: spacing.xs,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },
  listContent: {
    paddingVertical: spacing.xs,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.xs,
  },
  infoBox: {
    flex: 1,
    marginLeft: spacing.sm,
    marginRight: spacing.xs,
  },
  chatIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
