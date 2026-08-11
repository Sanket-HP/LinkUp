import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import persistentEventQueue from '../services/PersistentEventQueue';
import notificationManager from '../../notifications/services/NotificationManager';
import { NOTIFICATION_CHANNELS } from '../../notifications/services/NotificationChannels';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface BackgroundDiagnosticsScreenProps {
  onClose: () => void;
}

export const BackgroundDiagnosticsScreen: React.FC<BackgroundDiagnosticsScreenProps> = ({ onClose }) => {
  const [pendingCount, setPendingCount] = useState(0);
  const [activeNotificationsCount, setActiveNotificationsCount] = useState(0);
  const [privacyMode, setPrivacyMode] = useState('show_preview');

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const refreshState = () => {
    const queue = persistentEventQueue.getPendingEvents();
    const notifs = notificationManager.getActiveNotifications();
    setPendingCount(queue.length);
    setActiveNotificationsCount(notifs.length);
    setPrivacyMode(notificationManager.getPrivacyMode());
  };

  useEffect(() => {
    refreshState();
  }, []);

  const handleClearNotifications = () => {
    notificationManager.clearAllNotifications();
    refreshState();
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Background Diagnostics
        </AppText>
        <TouchableOpacity onPress={refreshState}>
          <Icon name="refresh" size={20} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status Metrics Card */}
        <View style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="md" weight="bold" colorKey="primary">
            ⚡ Event Pipeline Status
          </AppText>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              PENDING QUEUED EVENTS
            </AppText>
            <AppText variant="sm" weight="bold">
              {pendingCount}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              ACTIVE SYSTEM NOTIFICATIONS
            </AppText>
            <AppText variant="sm" weight="bold">
              {activeNotificationsCount}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              NOTIFICATION PRIVACY MODE
            </AppText>
            <AppText variant="xs" weight="bold" colorKey="online">
              {privacyMode.toUpperCase()}
            </AppText>
          </View>
        </View>

        {/* Android Notification Channels */}
        <AppText variant="sm" weight="bold" style={{ marginTop: spacing.lg, marginBottom: spacing.xs }}>
          Android Notification Channels
        </AppText>

        {Object.values(NOTIFICATION_CHANNELS).map((ch) => (
          <View key={ch.id} style={[styles.channelCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <View style={{ flex: 1 }}>
              <AppText variant="sm" weight="bold">
                {ch.name}
              </AppText>

              <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                {ch.description}
              </AppText>
            </View>
            <View style={styles.importanceBadge}>
              <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>
                {ch.importance.toUpperCase()}
              </AppText>
            </View>
          </View>
        ))}

        <AppButton
          title="Clear Active Notifications"
          onPress={handleClearNotifications}
          variant="secondary"
          style={{ marginTop: spacing.xl }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  card: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.lg,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
  channelCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  importanceBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: radius.xs,
  },
});
