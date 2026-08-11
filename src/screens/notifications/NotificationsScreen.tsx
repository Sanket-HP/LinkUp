import React, { useEffect, useState } from 'react';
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
import { EmptyState } from '../../components/common/EmptyState';
import { Icon, IconName } from '../../components/common/Icon';
import { NotificationItem } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import notificationManager from '../../notifications/services/NotificationManager';
import { formatTimestamp } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Notifications'>,
  NativeStackScreenProps<RootStackParamList>
>;

export const NotificationsScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const loadRealNotifications = () => {
    const active = notificationManager.getActiveNotifications();
    const mapped: NotificationItem[] = active.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      timestamp: n.timestamp,
      type: n.channelId === 'messages' ? 'message' : n.channelId === 'requests' ? 'connection' : 'system',
      isRead: false,
    }));
    setNotifications(mapped);
  };

  useEffect(() => {
    loadRealNotifications();
  }, []);

  const handleMarkAllRead = () => {
    triggerHaptic('light');
    setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
  };

  const handleNotificationPress = (item: NotificationItem) => {
    triggerHaptic('light');
    setNotifications(notifications.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    if (item.type === 'message') {
      navigation.navigate('Conversations');
    } else if (item.type === 'connection') {
      navigation.navigate('Contacts');
    }
  };

  const getIconForType = (type: NotificationItem['type']): IconName => {
    switch (type) {
      case 'message':
        return 'messages';
      case 'connection':
        return 'contacts';
      case 'nearby':
        return 'nearby';
      case 'system':
      default:
        return 'notifications';
    }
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
          Notifications
        </AppText>

        {notifications.some((n) => !n.isRead) && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleMarkAllRead}
            accessibilityLabel="Mark all notifications as read"
            accessibilityRole="button"
          >
            <AppText variant="xs" weight="semiBold" colorKey="primary">
              Mark all read
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => handleNotificationPress(item)}
            style={[
              styles.notifCard,
              {
                backgroundColor: item.isRead
                  ? themeColors.card
                  : themeColors.primaryContainer,
                borderColor: themeColors.borderLight,
              },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: themeColors.surfaceVariant }]}>
              <Icon name={getIconForType(item.type)} size={18} color={themeColors.primary} />
            </View>

            <View style={styles.infoBox}>
              <View style={styles.titleRow}>
                <AppText variant="sm" weight={item.isRead ? 'medium' : 'bold'} style={{ flex: 1 }}>
                  {item.title}
                </AppText>
                <AppText variant="xs" colorKey="textMuted">
                  {formatTimestamp(item.timestamp)}
                </AppText>
              </View>

              <AppText variant="xs" colorKey="textSecondary" style={{ marginTop: spacing.xxs }}>
                {item.body}
              </AppText>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="notifications"
            title="No Notifications"
            description="You are all caught up! Local P2P alerts will appear here."
          />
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
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  listContent: {
    padding: spacing.md,
  },
  notifCard: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  infoBox: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
