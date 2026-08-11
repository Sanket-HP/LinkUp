import React, { useState, useEffect } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { SearchBar } from '../../components/common/SearchBar';
import { EmptyState } from '../../components/common/EmptyState';
import { Icon } from '../../components/common/Icon';
import { Conversation, NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useConversationStore } from '../../store/conversationStore';
import { usePeerStore } from '../../store/peerStore';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTimestamp } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Conversations'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const ConversationsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const {
    conversations,
    loadConversations,
    setActiveConversationId,
    togglePin,
    deleteConversation,
  } = useConversationStore();

  const peers = usePeerStore((s) => s.peers);
  const [searchQuery, setSearchQuery] = useState('');

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    loadConversations();
  }, []);

  const filteredConversations = conversations.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.peerName.toLowerCase().includes(q) ||
      c.peerUsername.toLowerCase().includes(q) ||
      (c.lastMessage || '').toLowerCase().includes(q)
    );
  });

  const handleOpenChat = (item: Conversation) => {
    triggerHaptic('light');
    setActiveConversationId(item.id);
    const peer: NearbyPeer = peers.find((p) => p.id === item.peerId) || {
      id: item.peerId,
      deviceId: `dev_${item.peerId}`,
      name: item.peerName,
      username: item.peerUsername,
      avatar: item.peerAvatar,
      bio: 'LinkUp nearby node',
      distanceMeters: item.distanceMeters,
      status: item.peerStatus,
      signalStrength: 'good',
      rssi: -65,
      lastSeen: Date.now(),
    };

    navigation.navigate('Chat', { conversationId: item.id, peer });
  };

  const handleLongPress = (item: Conversation) => {
    triggerHaptic('medium');
    Alert.alert(
      item.peerName,
      'Choose conversation action',
      [
        { text: item.isPinned ? 'Unpin Chat' : 'Pin Chat', onPress: () => togglePin(item.id) },
        {
          text: 'Delete Conversation',
          style: 'destructive',
          onPress: () => deleteConversation(item.id),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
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
          Messages
        </AppText>
      </View>

      <View style={styles.content}>
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search conversations..."
        />

        <FlatList
          data={filteredConversations}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handleOpenChat(item)}
              onLongPress={() => handleLongPress(item)}
              accessibilityLabel={`Conversation with ${item.peerName}`}
              accessibilityRole="button"
              style={[
                styles.itemRow,
                { backgroundColor: themeColors.card, borderBottomColor: themeColors.borderLight },
              ]}
            >
              <AppAvatar
                name={item.peerName}
                uri={item.peerAvatar}
                status={item.peerStatus}
                size={44}
              />

              <View style={styles.itemInfo}>
                <View style={styles.nameTimeRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, flexShrink: 1, marginRight: 8 }}>
                    {item.isPinned && (
                      <Icon name="pin" size={14} color={themeColors.primary} style={{ marginRight: 4 }} />
                    )}
                    <AppText variant="sm" weight="bold" numberOfLines={1} ellipsizeMode="tail" style={{ flexShrink: 1 }}>
                      {item.peerName}
                    </AppText>
                  </View>
                  <AppText variant="xs" colorKey="textMuted" style={{ flexShrink: 0 }}>
                    {formatTimestamp(item.lastMessageTime || item.lastMessageAt || Date.now())}
                  </AppText>
                </View>

                <View style={styles.messageUnreadRow}>
                  <AppText
                    variant="xs"
                    colorKey={item.unreadCount > 0 ? 'text' : 'textMuted'}
                    weight={item.unreadCount > 0 ? 'semiBold' : 'regular'}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                    style={{ flex: 1, flexShrink: 1, marginRight: 6 }}
                  >
                    {item.lastMessage}
                  </AppText>

                  {item.unreadCount > 0 && (
                    <View style={[styles.unreadBadge, { backgroundColor: themeColors.primary }]}>
                      <AppText variant="xs" weight="bold" color={isDark ? themeColors.textOnPrimary : '#FFFFFF'}>
                        {item.unreadCount}
                      </AppText>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="messages"
              title={searchQuery ? 'No Matching Messages' : 'No Conversations Yet'}
              description={
                searchQuery
                  ? `No conversations matching "${searchQuery}".`
                  : 'Start discovering nearby LinkUp peers and send offline messages!'
              }
              actionTitle="Discover Nearby"
              onAction={() => navigation.navigate('Nearby')}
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
  listContent: {
    paddingVertical: spacing.xs,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.xs,
  },
  itemInfo: {
    flex: 1,
    marginLeft: spacing.sm,
  },
  nameTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xxs,
  },
  messageUnreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unreadBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    marginLeft: spacing.xs,
    flexShrink: 0,
  },
});
