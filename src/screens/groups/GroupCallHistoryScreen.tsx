import React, { useEffect } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { useGroupStore } from '../../store/groupStore';
import { useGroupCallStore } from '../../store/groupCallStore';
import { useSettingsStore } from '../../store/settingsStore';
import { colors, radius, spacing } from '../../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupCallHistory'>;

export const GroupCallHistoryScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { groupId } = route.params;

  const group = useGroupStore((s) => s.groups.find((g) => g.groupId === groupId));
  const loadCallHistory = useGroupCallStore((s) => s.loadCallHistory);
  const historyList = useGroupCallStore((s) => s.callHistoryByGroup[groupId] || []);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    loadCallHistory(groupId);
  }, [groupId]);

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Group Call History
        </AppText>
        <View style={{ width: 24 }} />
      </View>

      {/* Group Info Header */}
      <View style={[styles.groupBanner, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
        <AppAvatar name={group?.name || 'Group'} uri={group?.avatar} size={48} />
        <View style={{ marginLeft: spacing.sm, flex: 1 }}>
          <AppText variant="md" weight="bold">
            {group?.name || 'LinkUp Group'}
          </AppText>
          <AppText variant="xs" colorKey="textMuted">
            {historyList.length} Completed Call Sessions
          </AppText>
        </View>
      </View>

      {/* History List */}
      <FlatList
        data={historyList}
        keyExtractor={(item) => item.callId}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="phone" size={48} color={themeColors.textMuted} />
            <AppText variant="md" weight="semiBold" style={{ marginTop: spacing.md }}>
              No Call History Yet
            </AppText>
            <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginTop: spacing.xs }}>
              Group voice and video calls will appear here.
            </AppText>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.historyRow, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <View
              style={[
                styles.callTypeIconBox,
                { backgroundColor: item.callType === 'video' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(16, 185, 129, 0.15)' },
              ]}
            >
              <Icon
                name={item.callType === 'video' ? 'video' : 'phone'}
                size={20}
                color={item.callType === 'video' ? '#3B82F6' : '#10B981'}
              />
            </View>

            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <AppText variant="sm" weight="bold">
                {item.callType === 'video' ? 'Group Video Call' : 'Group Voice Call'}
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                {item.participantCount} Participants • {Math.floor(item.durationSeconds / 60)}m {item.durationSeconds % 60}s
              </AppText>
            </View>

            <AppText variant="xs" colorKey="textMuted">
              {new Date(item.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </AppText>
          </View>
        )}
      />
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
  groupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  listContent: {
    padding: spacing.md,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  callTypeIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
