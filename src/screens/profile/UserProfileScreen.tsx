import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import contactService from '../../contacts/services/ContactService';
import trustService from '../../services/TrustService';
import callService from '../../calls/services/CallService';
import { useMessageStore } from '../../store/messageStore';
import { useConversationStore } from '../../store/conversationStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

import { TrustLevel } from '../../models/trustTypes';

type Props = NativeStackScreenProps<RootStackParamList, 'UserProfile'>;

export const UserProfileScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { peer } = route.params;

  const [isBlocked, setIsBlocked] = useState(false);
  const [trustLevel, setTrustLevel] = useState<TrustLevel>('UNKNOWN');
  const [isMuted, setIsMuted] = useState(false);

  const messagesMap = useMessageStore((s) => s.messagesMap);
  const clearMessages = useMessageStore((s) => s.clearMessages);
  const conversations = useConversationStore((s) => s.conversations);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const conversationId = `conv_${peer.id}`;
  const conversationMessages = messagesMap[conversationId] || [];

  const mediaCount = conversationMessages.filter(
    (m) => m.type === 'image' || !!m.mediaUrl
  ).length;

  const linksCount = conversationMessages.filter(
    (m) => (m.content || m.text || '').match(/https?:\/\/[^\s]+/)
  ).length;

  const docsCount = conversationMessages.filter(
    (m) => m.type === 'file' || !!m.filePath
  ).length;

  const reloadStatus = async () => {
    await contactService.loadContacts();
    setIsBlocked(contactService.isBlocked(peer.id));
    setTrustLevel(trustService.getTrustLevel(peer.id));
  };

  useEffect(() => {
    reloadStatus();
  }, [peer.id]);

  const handleToggleBlock = async () => {
    triggerHaptic('medium');
    if (isBlocked) {
      await contactService.unblockContact(peer.id);
      Alert.alert('Unblocked', `${peer.name || peer.displayName} has been unblocked.`);
    } else {
      Alert.alert('Block Contact', `Block ${peer.name || peer.displayName}? They will not be able to send messages or start calls with you.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          style: 'destructive',
          onPress: async () => {
            await contactService.blockContact(peer.id);
            await reloadStatus();
          },
        },
      ]);
    }
    await reloadStatus();
  };

  const handleClearChat = () => {
    triggerHaptic('medium');
    Alert.alert('Clear Chat', 'Clear this chat? This removes all messages from your device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear Chat',
        style: 'destructive',
        onPress: () => {
          clearMessages(conversationId);
          Alert.alert('Chat Cleared', 'All local messages for this contact have been removed.');
        },
      },
    ]);
  };

  const handleVoiceCall = () => {
    triggerHaptic('medium');
    callService.startCall(peer.id);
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
          Contact Info
        </AppText>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* User Identity Card */}
        <View style={[styles.profileCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppAvatar name={peer.name || peer.displayName || 'Peer'} uri={peer.avatar} size={88} />
          <AppText variant="xl" weight="bold" style={{ marginTop: spacing.sm }}>
            {peer.name || peer.displayName || 'Peer User'}
          </AppText>
          {peer.username && (
            <AppText variant="sm" colorKey="primary" weight="semiBold">
              @{peer.username}
            </AppText>
          )}

          {/* Trust Badge */}
          <View style={[styles.trustBadge, { backgroundColor: isBlocked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)' }]}>
            <AppText variant="xs" weight="bold" style={{ color: isBlocked ? '#EF4444' : '#10B981' }}>
              {isBlocked ? '🛡️ BLOCKED' : trustLevel === 'VERIFIED' ? '🛡️ VERIFIED CONTACT' : '🛡️ TRUSTED P2P IDENTITY'}
            </AppText>
          </View>

          {/* Action Row */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              onPress={() => {
                triggerHaptic('light');
                navigation.navigate('Chat', { conversationId, peer });
              }}
              style={styles.actionBtn}
            >
              <Icon name="messages" size={22} color={themeColors.primary} />
              <AppText variant="xs" colorKey="primary" style={{ marginTop: 4 }}>
                Message
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleVoiceCall}
              style={styles.actionBtn}
            >
              <Icon name="mic" size={22} color={themeColors.primary} />
              <AppText variant="xs" colorKey="primary" style={{ marginTop: 4 }}>
                Voice Call
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                triggerHaptic('medium');
                callService.startVideoCall(peer.id);
              }}
              style={styles.actionBtn}
            >
              <Icon name="camera" size={22} color={themeColors.primary} />
              <AppText variant="xs" colorKey="primary" style={{ marginTop: 4 }}>
                Video Call
              </AppText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Media, Links & Docs Shortcut */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => {
            triggerHaptic('light');
            navigation.navigate('MediaLinksDocs', {
              conversationId,
              peerName: peer.name || peer.displayName || 'Contact',
            });
          }}
          style={[styles.menuItem, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
        >
          <View style={{ flex: 1 }}>
            <AppText variant="md" weight="bold">
              Media, Links & Docs
            </AppText>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              {mediaCount} Photos & Videos • {linksCount} Links • {docsCount} Docs
            </AppText>
          </View>
          <Icon name="send" size={18} color={themeColors.textMuted} />
        </TouchableOpacity>

        {/* Settings Options */}
        <View style={[styles.menuSection, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <TouchableOpacity
            onPress={() => setIsMuted((prev) => !prev)}
            style={styles.settingRow}
          >
            <AppText variant="md" weight="medium">
              Mute Notifications
            </AppText>
            <AppText variant="sm" colorKey="primary" weight="bold">
              {isMuted ? 'ON' : 'OFF'}
            </AppText>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

          <TouchableOpacity onPress={handleClearChat} style={styles.settingRow}>
            <AppText variant="md" weight="medium" style={{ color: '#EF4444' }}>
              Clear Chat
            </AppText>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

          <TouchableOpacity onPress={handleToggleBlock} style={styles.settingRow}>
            <AppText variant="md" weight="bold" style={{ color: '#EF4444' }}>
              {isBlocked ? 'Unblock User' : 'Block User'}
            </AppText>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  backBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.md,
  },
  profileCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  trustBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
    marginTop: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.15)',
  },
  actionBtn: {
    alignItems: 'center',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  menuSection: {
    borderRadius: radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  divider: {
    height: 1,
  },
});
