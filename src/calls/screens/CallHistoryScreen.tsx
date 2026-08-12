import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppModal } from '../../components/common/AppModal';
import { Icon } from '../../components/common/Icon';
import { EmptyState } from '../../components/common/EmptyState';
import { CallHistoryItem } from '../models/CallSession';
import callHistoryService from '../services/CallHistoryService';
import callService from '../services/CallService';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTime, formatDateSeparator, formatDuration } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { fadeIn, slideUp } from '../../utils/animations';

type Props = NativeStackScreenProps<RootStackParamList, 'CallHistory'>;

const AnimatedHistoryRow: React.FC<{
  item: CallHistoryItem;
  index: number;
  themeColors: typeof colors.light;
  onCallBack: (item: CallHistoryItem) => void;
  onSelectDetails: (item: CallHistoryItem) => void;
}> = ({ item, index, themeColors, onCallBack, onSelectDetails }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    const delay = Math.min(index * 40, 300);
    const timer = setTimeout(() => {
      Animated.parallel([
        fadeIn(fadeAnim, 220),
        slideUp(slideAnim, 12, 220),
      ]).start();
    }, delay);
    return () => clearTimeout(timer);
  }, [index]);

  const isMissed = item.result === 'missed' || item.result === 'declined' || item.result === 'busy' || item.result === 'timeout';
  const isOutgoing = item.type === 'outgoing';

  return (
    <Animated.View
      style={[
        styles.historyCard,
        {
          backgroundColor: themeColors.surface,
          borderColor: themeColors.border,
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => onSelectDetails(item)}
        accessibilityRole="button"
        accessibilityLabel={`View call details for ${item.peerName || item.peerId}`}
        style={styles.cardContent}
      >
        <AppAvatar name={item.peerName || 'Peer'} size={46} />
        <View style={styles.infoBox}>
          <View style={styles.nameTimeRow}>
            <AppText
              variant="sm"
              weight="bold"
              numberOfLines={1}
              ellipsizeMode="tail"
              style={{ flex: 1, color: isMissed ? '#EF4444' : themeColors.text, marginRight: 8 }}
            >
              {item.peerName || item.peerId}
            </AppText>
            <AppText variant="xs" colorKey="textMuted" style={{ flexShrink: 0 }}>
              {formatTime(item.startedAt)}
            </AppText>
          </View>

          <View style={styles.subDetailRow}>
            <Icon
              name={item.callType === 'video' ? 'video' : 'phone'}
              size={14}
              color={isMissed ? '#EF4444' : isOutgoing ? themeColors.primary : '#10B981'}
              style={{ marginRight: 4 }}
            />
            <AppText variant="xs" colorKey="textMuted" numberOfLines={1} ellipsizeMode="tail" style={{ flex: 1 }}>
              {item.callType === 'video' ? 'Video' : 'Voice'} Call • {isMissed ? (item.result === 'timeout' ? 'No Answer' : 'Missed / Declined') : formatDuration(item.durationSeconds)}
            </AppText>

            {item.isRecorded && (
              <View style={styles.recBadgeInline}>
                <AppText variant="xs" weight="bold" style={{ color: '#EF4444', fontSize: 10 }}>
                  REC
                </AppText>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => onCallBack(item)}
        accessibilityRole="button"
        accessibilityLabel={`Start ${item.callType} call with ${item.peerName || item.peerId}`}
        style={[styles.callIconBtn, { backgroundColor: themeColors.primaryContainer }]}
      >
        <Icon name={item.callType === 'video' ? 'video' : 'phone'} size={18} color={themeColors.primary} />
      </TouchableOpacity>
    </Animated.View>
  );
};

export const CallHistoryScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<CallHistoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CallHistoryItem | null>(null);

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

  const handleClearHistory = () => {
    triggerHaptic('medium');
    Alert.alert('Clear Call History', 'Clear all call history logs from this device?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All',
        style: 'destructive',
        onPress: async () => {
          await callHistoryService.clearHistory();
          setHistory([]);
        },
      },
    ]);
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>

        <AppText variant="lg" weight="bold" style={{ flex: 1, marginLeft: spacing.xs }}>
          Call History
        </AppText>

        {history.length > 0 && (
          <TouchableOpacity onPress={handleClearHistory} style={styles.headerActionBtn} accessibilityRole="button" accessibilityLabel="Clear history">
            <Icon name="trash" size={20} color={themeColors.text} />
          </TouchableOpacity>
        )}
      </View>

      {/* Details Modal */}
      {selectedItem && (
        <AppModal
          visible={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          title="Call Log Details"
        >
          <View style={styles.modalBody}>
            <View style={styles.modalAvatarRow}>
              <AppAvatar name={selectedItem.peerName || 'Peer'} size={60} />
              <View style={{ marginLeft: spacing.md }}>
                <AppText variant="md" weight="bold">
                  {selectedItem.peerName || selectedItem.peerId}
                </AppText>
                <AppText variant="xs" colorKey="textSecondary">
                  {selectedItem.callType === 'video' ? 'Video Call' : 'Voice Call'} • {selectedItem.type.toUpperCase()}
                </AppText>
              </View>
            </View>

            <View style={[styles.modalDetailCard, { backgroundColor: themeColors.surfaceVariant }]}>
              <View style={styles.detailRow}>
                <AppText variant="xs" colorKey="textMuted">Date & Time</AppText>
                <AppText variant="xs" weight="bold">{formatDateSeparator(selectedItem.startedAt)} {formatTime(selectedItem.startedAt)}</AppText>
              </View>
              <View style={styles.detailRow}>
                <AppText variant="xs" colorKey="textMuted">Duration</AppText>
                <AppText variant="xs" weight="bold">{formatDuration(selectedItem.durationSeconds)}</AppText>
              </View>
              <View style={styles.detailRow}>
                <AppText variant="xs" colorKey="textMuted">Result</AppText>
                <AppText variant="xs" weight="bold" style={{ color: selectedItem.result === 'completed' ? '#10B981' : '#EF4444' }}>
                  {selectedItem.result.toUpperCase()}
                </AppText>
              </View>
              {selectedItem.recordingFilePath && (
                <View style={styles.detailRow}>
                  <AppText variant="xs" colorKey="textMuted">Call Recording</AppText>
                  <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>
                    Available ({selectedItem.recordingFilePath.split('/').pop()})
                  </AppText>
                </View>
              )}
            </View>
          </View>
        </AppModal>
      )}

      {/* History List */}
      {history.length === 0 ? (
        <EmptyState
          icon="phone"
          title="No Call History"
          description="Your direct P2P voice and video calls will be logged here."
        />
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          refreshing={refreshing}
          onRefresh={loadHistory}
          contentContainerStyle={styles.listContent}
          renderItem={({ item, index }) => (
            <AnimatedHistoryRow
              item={item}
              index={index}
              themeColors={themeColors}
              onCallBack={handleCallBack}
              onSelectDetails={(it) => setSelectedItem(it)}
            />
          )}
        />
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
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: spacing.md,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  infoBox: {
    marginLeft: spacing.md,
    flex: 1,
  },
  nameTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  recBadgeInline: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: radius.xs,
    marginLeft: spacing.xs,
  },
  callIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingVertical: spacing.sm,
  },
  modalAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalDetailCard: {
    padding: spacing.md,
    borderRadius: radius.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
});
