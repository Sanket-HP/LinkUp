import React, { useEffect, useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { EmptyState } from '../../components/common/EmptyState';
import { Icon } from '../../components/common/Icon';
import { LinkUpGroup } from '../../models/groupTypes';
import { colors, radius, spacing } from '../../theme';
import { useGroupStore } from '../../store/groupStore';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTime } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Groups'>;

export const GroupListScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { groups, loadGroups } = useGroupStore();
  const [refreshing, setRefreshing] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    loadGroups();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    triggerHaptic('light');
    await loadGroups();
    setRefreshing(false);
  };

  const handleSelectGroup = (group: LinkUpGroup) => {
    triggerHaptic('light');
    navigation.navigate('GroupChat', { groupId: group.groupId });
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          LinkUp Groups ({groups.length})
        </AppText>
        <TouchableOpacity
          onPress={() => {
            triggerHaptic('medium');
            navigation.navigate('CreateGroup');
          }}
          style={styles.addBtn}
          accessibilityLabel="Create new group"
        >
          <Icon name="plus" size={20} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <FlatList
          data={groups}
          keyExtractor={(item) => item.groupId}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handleSelectGroup(item)}
              accessibilityLabel={`Group ${item.name}`}
              style={[styles.groupCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
            >
              <TouchableOpacity onPress={() => navigation.navigate('GroupProfile', { groupId: item.groupId })}>
                <AppAvatar name={item.name} uri={item.avatar} size={50} />
              </TouchableOpacity>
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="sm" weight="bold">
                    {item.name}
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted">
                    {formatTime(item.lastMessageAt || item.updatedAt)}
                  </AppText>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                  <AppText variant="xs" colorKey="textMuted" numberOfLines={1} style={{ flex: 1 }}>
                    {item.lastMessage || `${item.members.length} members • Offline P2P`}
                  </AppText>

                  <View style={[styles.memberBadge, { backgroundColor: themeColors.surfaceVariant }]}>
                    <AppText variant="xs" weight="bold" colorKey="primary" style={{ fontSize: 10 }}>
                      {item.members.length} members
                    </AppText>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="messages"
              title="No Groups Yet"
              description="Create a LinkUp group with zero artificial member limits for P2P mesh distribution."
              actionTitle="Create First Group"
              onAction={() => navigation.navigate('CreateGroup')}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  addBtn: {
    padding: spacing.xs,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  listContent: {
    paddingVertical: spacing.xs,
  },
  groupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  memberBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.xs,
    marginLeft: spacing.xs,
  },
});
