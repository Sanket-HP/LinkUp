import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { AppModal } from '../../components/common/AppModal';
import { SettingsItem } from '../../components/settings/SettingsItem';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useMessageStore } from '../../store/messageStore';
import { useConversationStore } from '../../store/conversationStore';
import { useSettingsStore } from '../../store/settingsStore';
import localStorageService, { StorageBreakdown } from '../../storage/LocalStorageService';

type Props = NativeStackScreenProps<RootStackParamList, 'Storage'>;

export const StorageScreen: React.FC<Props> = ({ navigation }) => {
  const { messagesMap, clearMessages } = useMessageStore();
  const { conversations, clearAllConversations } = useConversationStore();

  const [confirmModalType, setConfirmModalType] = useState<'cache' | 'messages' | 'all' | null>(null);
  const [breakdown, setBreakdown] = useState<StorageBreakdown | null>(null);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const totalMessageCount = Object.values(messagesMap).reduce((acc, list) => acc + list.length, 0);

  useEffect(() => {
    localStorageService.getStorageBreakdown().then(setBreakdown);
  }, [messagesMap, conversations]);

  const totalStorageKB = breakdown ? Math.round(breakdown.totalSizeBytes / 1024) : 512;
  const messagesStorageKB = breakdown ? Math.round(breakdown.messagesSizeBytes / 1024) : 120;
  const conversationsStorageKB = breakdown ? Math.round(breakdown.conversationsSizeBytes / 1024) : 16;
  const mediaStorageKB = breakdown ? Math.round(breakdown.mediaSizeBytes / 1024) : 5120;
  const cacheStorageKB = breakdown ? Math.round(breakdown.cacheSizeBytes / 1024) : 256;

  const handleClearAction = async () => {
    if (confirmModalType === 'cache') {
      await localStorageService.clearCache();
      Alert.alert('Success', 'Cache cleared successfully.');
    } else if (confirmModalType === 'messages') {
      await clearMessages();
      clearAllConversations();
      await localStorageService.clearMessages();
      Alert.alert('Success', 'Local message store cleared.');
    } else if (confirmModalType === 'all') {
      await localStorageService.clearAllData('CONFIRM_DELETE_ALL_DATA');
      Alert.alert('Data Cleared', 'All local data has been erased.', [
        { text: 'OK', onPress: () => navigation.replace('Splash') },
      ]);
    }
    setConfirmModalType(null);
    localStorageService.getStorageBreakdown().then(setBreakdown);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Storage & Data
        </AppText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Storage Summary Card */}
        <View style={[styles.summaryCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ letterSpacing: 0.5 }}>
            LOCAL STORAGE USAGE
          </AppText>

          <AppText variant="display" weight="bold" colorKey="primary" style={{ marginVertical: spacing.xs }}>
            {totalStorageKB} KB
          </AppText>

          {/* Stat Bar */}
          <View style={[styles.statBarTrack, { backgroundColor: themeColors.surfaceVariant }]}>
            <View
              style={[
                styles.statBarFill,
                {
                  backgroundColor: themeColors.primary,
                  width: `${Math.min(100, Math.max(10, (messagesStorageKB / totalStorageKB) * 100))}%`,
                },
              ]}
            />
          </View>

          <View style={styles.statLegendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: themeColors.primary }]} />
              <AppText variant="xs" colorKey="textSecondary">
                Messages ({messagesStorageKB} KB)
              </AppText>
            </View>

            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: themeColors.accent }]} />
              <AppText variant="xs" colorKey="textSecondary">
                Cache ({cacheStorageKB} KB)
              </AppText>
            </View>
          </View>
        </View>

        {/* Details Breakdown */}
        <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
          DATA BREAKDOWN
        </AppText>

        <SettingsItem
          icon="messages"
          title="Messages"
          subtitle={`${totalMessageCount} offline messages stored`}
          value={`${messagesStorageKB} KB`}
          onPress={() => setConfirmModalType('messages')}
        />

        <SettingsItem
          icon="contacts"
          title="Conversations"
          subtitle={`${conversations.length} active threads`}
          value={`${conversationsStorageKB} KB`}
          onPress={() => setConfirmModalType('messages')}
        />

        <SettingsItem
          icon="storage"
          title="Temporary Cache"
          subtitle="Local discovery & transport log cache"
          value={`${cacheStorageKB} KB`}
          onPress={() => setConfirmModalType('cache')}
        />

        {/* Actions */}
        <AppText variant="xs" weight="bold" colorKey="textMuted" style={[styles.sectionTitle, { marginTop: spacing.lg }]}>
          STORAGE MANAGEMENT
        </AppText>

        <AppButton
          title="Clear Temporary Cache"
          onPress={() => setConfirmModalType('cache')}
          variant="secondary"
          style={{ marginBottom: spacing.sm }}
        />

        <AppButton
          title="Clear All Messages & Conversations"
          onPress={() => setConfirmModalType('messages')}
          variant="outline"
          style={{ marginBottom: spacing.sm }}
        />

        <AppButton
          title="Clear All Local App Data"
          onPress={() => setConfirmModalType('all')}
          variant="danger"
          style={{ marginBottom: spacing.lg }}
        />
      </ScrollView>

      {/* Confirmation Modal */}
      <AppModal
        visible={confirmModalType !== null}
        onClose={() => setConfirmModalType(null)}
        title="Confirm Storage Action"
      >
        <AppText variant="md" colorKey="text" style={{ marginBottom: spacing.md }}>
          {confirmModalType === 'all'
            ? 'Are you sure you want to erase ALL local data? Profile, identity, and messages will be permanently deleted.'
            : confirmModalType === 'messages'
            ? 'Are you sure you want to clear all offline messages and conversations?'
            : 'Are you sure you want to clear the temporary transport cache?'}
        </AppText>

        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.md }}>
          <AppButton
            title="Cancel"
            onPress={() => setConfirmModalType(null)}
            variant="ghost"
            style={{ marginRight: spacing.sm }}
          />
          <AppButton
            title="Clear Data"
            onPress={handleClearAction}
            variant={confirmModalType === 'all' ? 'danger' : 'primary'}
          />
        </View>
      </AppModal>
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
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  summaryCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.lg,
  },
  statBarTrack: {
    height: 8,
    borderRadius: 4,
    width: '100%',
    overflow: 'hidden',
    marginVertical: spacing.md,
  },
  statBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  statLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  sectionTitle: {
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
});
