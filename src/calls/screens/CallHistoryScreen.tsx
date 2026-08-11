import React, { useEffect, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { EmptyState } from '../../components/common/EmptyState';
import { CallHistoryItem } from '../models/CallSession';
import callHistoryService from '../services/CallHistoryService';
import callService from '../services/CallService';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTime, formatDuration } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'CallHistory'>;

export const CallHistoryScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<CallHistoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const loadHistory = async () => {
    setRefreshing(true);
    const items = await callHistoryService.loadHistory();
    setHistory(items);
    setRefreshing(false);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleCallBack = (item: CallHistoryItem) => {
    triggerHaptic('medium');
    if (item.callType === 'video') {
      callService.startVideoCall(item.peerId);
    } else {
      callService.startCall(item.peerId, 'audio');
    }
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
          Call History ({history.length})
        </AppText>
        <TouchableOpacity
          onPress={async () => {
            triggerHaptic('medium');
            await callHistoryService.clearHistory();
            setHistory([]);
          }}
          style={styles.backBtn}
          accessibilityLabel="Clear history"
        >
          <Icon name="trash" size={18} color="#EF4444" />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          refreshing={refreshing}
          onRefresh={loadHistory}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isMissed = item.result === 'missed' || item.result === 'declined';
            const isOutgoing = item.type === 'outgoing';

            return (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleCallBack(item)}
                style={[styles.historyCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
              >
                <AppAvatar name={item.peerName || 'Peer'} size={46} />
                <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <AppText variant="sm" weight="bold" style={{ color: isMissed ? '#EF4444' : themeColors.text }}>
                      {item.peerName || item.peerId}
                    </AppText>
                    <AppText variant="xs" colorKey="textMuted">
                      {formatTime(item.startedAt)}
                    </AppText>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                    <Icon
                      name={isOutgoing ? 'send' : 'messages'}
                      size={14}
                      color={isMissed ? '#EF4444' : isOutgoing ? themeColors.primary : '#10B981'}
                      style={{ marginRight: 4 }}
                    />
                    <AppText variant="xs" colorKey="textMuted">
                      {item.callType === 'video' ? 'Video' : 'Voice'} Call • {isMissed ? 'Missed / Declined' : formatDuration(item.durationSeconds)}
                    </AppText>
                  </View>
                </View>

                <TouchableOpacity onPress={() => handleCallBack(item)} style={styles.callIconBtn}>
                  <Icon name={item.callType === 'video' ? 'camera' : 'mic'} size={20} color={themeColors.primary} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="mic"
              title="No Call History"
              description="Your voice and video P2P calls will appear here."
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
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  listContent: {
    paddingVertical: spacing.xs,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  callIconBtn: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
});
