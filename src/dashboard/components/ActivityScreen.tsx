import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import activityService from '../services/ActivityService';
import { ActivityItem, ActivityCategory } from '../models/ActivityItem';
import { formatTime } from '../../utils/formatters';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

export const ActivityScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'all' | ActivityCategory>('all');
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const loadData = async () => {
    await activityService.loadActivity();
    const filtered = activityService.getFilteredActivities(activeTab);
    setActivities(filtered);
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <AppText variant="xl" weight="bold">
          Activity Log
        </AppText>
        <TouchableOpacity onPress={loadData}>
          <Icon name="refresh" size={20} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['all', 'message', 'voice_call', 'contact', 'media', 'security'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[styles.tabItem, activeTab === tab && styles.activeTab]}
          >
            <AppText variant="xs" weight="bold" style={{ color: activeTab === tab ? '#3B82F6' : themeColors.textMuted }}>
              {tab.toUpperCase().replace('_', ' ')}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      {/* Activity List */}
      <FlatList
        data={activities}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={[styles.activityCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <View style={styles.iconBox}>
              <Icon name={item.iconName || 'clock'} size={20} color="#3B82F6" />
            </View>

            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <AppText variant="sm" weight="bold">
                  {item.title}
                </AppText>
                <AppText variant="xs" colorKey="textMuted">
                  {formatTime(item.timestamp)}
                </AppText>
              </View>

              {item.description && (
                <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                  {item.description}
                </AppText>
              )}
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <AppText variant="sm" colorKey="textMuted" align="center">
              No recent activity entries recorded.
            </AppText>
          </View>
        }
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  tabItem: {
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3B82F6',
  },
  listContent: {
    padding: spacing.md,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
