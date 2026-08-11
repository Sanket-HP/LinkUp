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
import { Icon } from '../../components/common/Icon';
import { EmptyState } from '../../components/common/EmptyState';
import { CallHistoryItem } from '../models/CallSession';
import callHistoryService from '../services/CallHistoryService';
import callService from '../services/CallService';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTime, formatDuration } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { fadeIn, slideUp } from '../../utils/animations';

type Props = NativeStackScreenProps<RootStackParamList, 'CallHistory'>;

const AnimatedHistoryRow: React.FC<{
  item: CallHistoryItem;
  index: number;
  themeColors: typeof colors.light;
  onCallBack: (item: CallHistoryItem) => void;
}> = ({ item, index, themeColors, onCallBack }) => {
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
        onPress={() => onCallBack(item)}
        accessibilityRole="button"
        accessibilityLabel={`Call ${item.peerName || item.peerId}`}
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

  const handleClearConfirm = () => {
    triggerHaptic('medium');
    Alert.alert(
      'Clear Call History?',
      'This will permanently remove your local call history from your device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear History',
          style: 'destructive',
          onPress: async () => {
            await callHistoryService.clearHistory();
            setHistory([]);
          },
        },
      ],
      { cancelable: true }
    );
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Call History ({history.length})
        </AppText>
        {history.length > 0 ? (
          <TouchableOpacity
            onPress={handleClearConfirm}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Clear history"
          >
            <Icon name="trash" size={18} color="#EF4444" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 36 }} />
        )}
      </View>

      <View style={styles.content}>
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          refreshing={refreshing}
          onRefresh={loadHistory}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          renderItem={({ item, index }) => (
            <AnimatedHistoryRow
              item={item}
              index={index}
              themeColors={themeColors}
              onCallBack={handleCallBack}
            />
          )}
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
  cardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoBox: {
    marginLeft: spacing.sm,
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
    marginTop: 2,
  },
  callIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
});
