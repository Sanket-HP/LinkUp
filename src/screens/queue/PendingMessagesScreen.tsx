import React, { useEffect, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { Message } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import messageQueue from '../../services/MessageQueue';
import messagingService from '../../services/MessagingService';
import { formatTime } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'PendingMessages'>;

export const PendingMessagesScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [pendingList, setPendingList] = useState<Message[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const loadQueue = async () => {
    setRefreshing(true);
    const msgs = messageQueue.getPendingMessages();
    setPendingList(msgs);
    setRefreshing(false);
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleRetryNow = async (message: Message) => {
    triggerHaptic('medium');
    const recipientId = message.receiverId || message.recipientId;
    if (recipientId) {
      await messagingService.sendMessage(recipientId, message);
      Alert.alert('Attempting Send', `Retrying delivery for message ${message.id}`);
      await loadQueue();
    }
  };

  const handleCancelSend = async (messageId: string) => {
    triggerHaptic('medium');
    await messageQueue.cancelQueuedMessage(messageId);
    Alert.alert('Message Cancelled', 'Queued message has been cancelled.');
    await loadQueue();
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
          Pending Message Queue ({pendingList.length})
        </AppText>
        <TouchableOpacity onPress={loadQueue} style={styles.refreshBtn} accessibilityLabel="Refresh Queue">
          <Icon name="refresh" size={18} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <FlatList
          data={pendingList}
          keyExtractor={(item) => item.id}
          refreshing={refreshing}
          onRefresh={loadQueue}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={[styles.queueCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <View style={styles.cardTopRow}>
                <View style={[styles.statusBadge, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                  <Icon name="clock" size={12} color="#3B82F6" style={{ marginRight: 4 }} />
                  <AppText variant="xs" weight="bold" style={{ color: '#3B82F6', textTransform: 'uppercase' }}>
                    {item.status || 'QUEUED'}
                  </AppText>
                </View>

                <AppText variant="xs" colorKey="textMuted">
                  {formatTime(item.timestamp)}
                </AppText>
              </View>

              <AppText variant="sm" weight="medium" style={{ marginVertical: spacing.xs }}>
                {item.text || item.content || 'Encrypted Payload'}
              </AppText>

              <View style={styles.metaRow}>
                <AppText variant="xs" colorKey="textMuted">
                  Recipient: {item.receiverId || item.recipientId}
                </AppText>
                <AppText variant="xs" colorKey="textMuted">
                  Attempts: {item.retryCount || 0}
                </AppText>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <AppButton
                  title="Retry Now"
                  onPress={() => handleRetryNow(item)}
                  variant="primary"
                  size="sm"
                  style={{ flex: 1, marginRight: spacing.xs }}
                  accessibilityLabel="Retry Now"
                />
                <AppButton
                  title="Cancel Send"
                  onPress={() => handleCancelSend(item.id)}
                  variant="danger"
                  size="sm"
                  style={{ flex: 1, marginLeft: spacing.xs }}
                  accessibilityLabel="Cancel Send"
                />
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Icon name="check" size={48} color="#10B981" />
              <AppText variant="lg" weight="bold" style={{ marginTop: spacing.md }}>
                Queue Empty
              </AppText>
              <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginTop: spacing.xs }}>
                All outbound LinkUp messages have been delivered cleanly.
              </AppText>
            </View>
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
  refreshBtn: {
    padding: spacing.xs,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  listContent: {
    paddingVertical: spacing.sm,
  },
  queueCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: radius.xs,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
});
