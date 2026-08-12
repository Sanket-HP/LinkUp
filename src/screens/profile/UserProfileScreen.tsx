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
import storageService from '../../services/StorageService';
import identityService from '../../services/IdentityService';
import messageRepository from '../../repositories/MessageRepository';
import contactRepository from '../../repositories/ContactRepository';
import { useConversationStore } from '../../store/conversationStore';
import { useMessageStore } from '../../store/messageStore';
import { usePeerStore } from '../../store/peerStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';
import { formatTimestamp } from '../../utils/formatters';
import { TrustLevel } from '../../models/trustTypes';

type Props = NativeStackScreenProps<RootStackParamList, 'UserProfile'>;

export const UserProfileScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { peer } = route.params;

  const [isSelf, setIsSelf] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [trustLevel, setTrustLevel] = useState<TrustLevel>('UNKNOWN');
  const [friendStatus, setFriendStatus] = useState<'none' | 'pending_outgoing' | 'pending_incoming' | 'accepted' | 'rejected' | 'blocked'>('none');
  const [isMuted, setIsMuted] = useState(false);
  const [mediaCount, setMediaCount] = useState(0);
  const [linksCount, setLinksCount] = useState(0);
  const [docsCount, setDocsCount] = useState(0);

  const getOrCreateConversation = useConversationStore((s) => s.getOrCreateConversation);
  const clearMessages = useMessageStore((s) => s.clearMessages);
  const removePeer = usePeerStore((s) => s.removePeer);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const conversation = getOrCreateConversation(peer);
  const conversationId = conversation.id;

  const reloadStatus = async () => {
    const { user } = await identityService.getOrInitializeIdentity();
    const selfCheck = user.id === peer.id;
    setIsSelf(selfCheck);

    await contactService.loadContacts();
    await contactService.loadRequests();
    await trustService.loadTrustRecords();

    const blocked = contactService.isBlocked(peer.id);
    setIsBlocked(blocked);
    setTrustLevel(trustService.getTrustLevel(peer.id));

    if (selfCheck) {
      setFriendStatus('accepted');
    } else if (blocked) {
      setFriendStatus('blocked');
    } else {
      setFriendStatus(contactService.getFriendStatus(peer.id));
    }

    const [mc, lc, dc] = await Promise.all([
      messageRepository.getMediaCount(conversationId),
      messageRepository.getLinksCount(conversationId),
      messageRepository.getDocsCount(conversationId),
    ]);
    setMediaCount(mc);
    setLinksCount(lc);
    setDocsCount(dc);

    const savedMute = await storageService.getContactMuteState(peer.id);
    setIsMuted(savedMute);
  };

  useEffect(() => {
    reloadStatus();
  }, [peer.id]);

  const handleSendFriendRequest = async () => {
    triggerHaptic('medium');
    try {
      await contactService.sendContactRequest(peer.id);
      Alert.alert('Friend Request Sent', `Sent friend request to ${peer.name || peer.displayName || 'Peer'}.`);
      await reloadStatus();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send friend request');
    }
  };

  const handleAcceptRequest = async () => {
    triggerHaptic('medium');
    const requests = contactService.getRequests();
    const req = requests.find((r) => r.senderId === peer.id && r.status === 'pending');
    if (req) {
      await contactService.acceptContactRequest(req.id);
      Alert.alert('Request Accepted', `You are now friends with ${peer.name || peer.displayName}!`);
    } else {
      await contactService.acceptContactRequest(`req_${peer.id}`);
    }
    await reloadStatus();
  };

  const handleDeclineRequest = async () => {
    triggerHaptic('medium');
    const requests = contactService.getRequests();
    const req = requests.find((r) => r.senderId === peer.id && r.status === 'pending');
    if (req) {
      await contactService.declineContactRequest(req.id);
    }
    await reloadStatus();
  };

  const handleToggleMute = async () => {
    triggerHaptic('light');
    const newMute = !isMuted;
    setIsMuted(newMute);
    await storageService.saveContactMuteState(peer.id, newMute);
  };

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

  const handleForgetDevice = () => {
    triggerHaptic('medium');
    Alert.alert('Forget Device', `Forget ${peer.name || peer.displayName}? This removes the device entry from your local history.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Forget Device',
        style: 'destructive',
        onPress: async () => {
          await contactRepository.deleteContact(peer.id);
          removePeer(peer.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const handleClearChat = () => {
    triggerHaptic('medium');
    Alert.alert('Clear Chat', 'Clear this chat? This removes all messages from your device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear Chat',
        style: 'destructive',
        onPress: async () => {
          await clearMessages(conversationId);
          await reloadStatus();
          Alert.alert('Chat Cleared', 'All local messages for this contact have been removed.');
        },
      },
    ]);
  };

  const isAccepted = isSelf || friendStatus === 'accepted';

  const handleVoiceCall = () => {
    if (!isAccepted) {
      Alert.alert('Friend Request Required', 'You must be accepted friends to initiate voice calls.');
      return;
    }
    if (isBlocked) {
      Alert.alert('Contact Blocked', 'Unblock this user to make calls.');
      return;
    }
    triggerHaptic('medium');
    callService.startCall(peer.id, 'audio');
  };

  const handleVideoCall = () => {
    if (!isAccepted) {
      Alert.alert('Friend Request Required', 'You must be accepted friends to initiate video calls.');
      return;
    }
    if (isBlocked) {
      Alert.alert('Contact Blocked', 'Unblock this user to make calls.');
      return;
    }
    triggerHaptic('medium');
    callService.startVideoCall(peer.id);
  };

  const topPadding = Math.max(insets.top, 16);
  const fingerprint = (peer.publicKey || `lk_identity_${peer.id}`).substring(0, 24);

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
          <AppAvatar name={peer.name || peer.displayName || 'Peer'} uri={peer.avatar} size={96} />
          <AppText variant="xl" weight="bold" style={{ marginTop: spacing.sm }}>
            {peer.name || peer.displayName || 'Peer User'}
          </AppText>
          {peer.username && (
            <AppText variant="sm" colorKey="primary" weight="semiBold">
              @{peer.username}
            </AppText>
          )}

          {/* Status Indicators */}
          <View style={styles.badgeRow}>
            <View style={[styles.trustBadge, { backgroundColor: isBlocked ? 'rgba(239, 68, 68, 0.15)' : isAccepted ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: isBlocked ? '#EF4444' : isAccepted ? '#10B981' : '#F59E0B' }}>
                {isSelf ? '👤 YOU' : isBlocked ? '🛡️ BLOCKED' : isAccepted ? '🟢 FRIEND' : friendStatus === 'pending_outgoing' ? '⏳ REQUEST SENT' : friendStatus === 'pending_incoming' ? '📥 PENDING REQUEST' : '⚪ NOT FRIENDS'}
              </AppText>
            </View>

            <View style={[styles.trustBadge, { backgroundColor: peer.status === 'connected' || peer.status === 'nearby' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.15)' }]}>
              <AppText variant="xs" weight="bold" style={{ color: peer.status === 'connected' || peer.status === 'nearby' ? '#10B981' : '#94A3B8' }}>
                {peer.status === 'connected' || peer.status === 'nearby' ? '● ONLINE' : '○ OFFLINE'}
              </AppText>
            </View>
          </View>

          {/* Metadata info */}
          <View style={styles.metaBox}>
            <AppText variant="xs" colorKey="textMuted">
              Last Seen: {peer.lastSeen ? formatTimestamp(peer.lastSeen) : 'Recently'}
            </AppText>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              Distance: ~{peer.distanceMeters || 10} meters • Signal: {peer.signalStrength || 'good'}
            </AppText>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2, fontSize: 10 }}>
              Fingerprint: {fingerprint}...
            </AppText>
          </View>

          {/* Friend Request Bar */}
          {!isSelf && !isAccepted && (
            <View style={styles.friendActionContainer}>
              {friendStatus === 'none' && (
                <AppButton title="Add Friend" onPress={handleSendFriendRequest} variant="primary" size="md" fullWidth />
              )}
              {friendStatus === 'pending_outgoing' && (
                <AppButton title="Friend Request Sent (Pending)" onPress={() => {}} disabled variant="secondary" size="md" fullWidth />
              )}
              {friendStatus === 'pending_incoming' && (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%' }}>
                  <AppButton title="Accept Friend" onPress={handleAcceptRequest} variant="primary" size="md" style={{ flex: 0.48 }} />
                  <AppButton title="Decline" onPress={handleDeclineRequest} variant="secondary" size="md" style={{ flex: 0.48 }} />
                </View>
              )}
            </View>
          )}

          {/* Action Row */}
          {isAccepted && (
            <View style={styles.actionRow}>
              <TouchableOpacity
                onPress={() => {
                  triggerHaptic('light');
                  navigation.navigate('Chat', { conversationId, peer });
                }}
                style={styles.actionBtn}
                accessibilityLabel="Message"
              >
                <Icon name="messages" size={22} color={themeColors.primary} />
                <AppText variant="xs" colorKey="primary" style={{ marginTop: 4 }}>
                  Message
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleVoiceCall}
                style={styles.actionBtn}
                accessibilityLabel="Voice Call"
              >
                <Icon name="phone" size={22} color={themeColors.primary} />
                <AppText variant="xs" colorKey="primary" style={{ marginTop: 4 }}>
                  Voice Call
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleVideoCall}
                style={styles.actionBtn}
                accessibilityLabel="Video Call"
              >
                <Icon name="video" size={22} color={themeColors.primary} />
                <AppText variant="xs" colorKey="primary" style={{ marginTop: 4 }}>
                  Video Call
                </AppText>
              </TouchableOpacity>
            </View>
          )}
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
          accessibilityLabel="Media, Links & Docs"
        >
          <View style={{ flex: 1 }}>
            <AppText variant="md" weight="bold">
              Media, Links & Docs
            </AppText>
            <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
              {mediaCount} Photos & Videos • {linksCount} Links • {docsCount} Docs
            </AppText>
          </View>
          <Icon name="chevron-right" size={18} color={themeColors.textMuted} />
        </TouchableOpacity>

        {/* Settings Options */}
        <View style={[styles.menuSection, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <TouchableOpacity
            onPress={handleToggleMute}
            style={styles.settingRow}
            accessibilityLabel="Mute Notifications"
          >
            <AppText variant="md" weight="medium">
              Mute Notifications
            </AppText>
            <AppText variant="sm" colorKey="primary" weight="bold">
              {isMuted ? 'ON' : 'OFF'}
            </AppText>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

          <TouchableOpacity onPress={handleClearChat} style={styles.settingRow} accessibilityLabel="Clear Chat">
            <AppText variant="md" weight="medium" style={{ color: '#EF4444' }}>
              Clear Chat Messages
            </AppText>
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

          {!isSelf && (
            <TouchableOpacity onPress={handleForgetDevice} style={styles.settingRow} accessibilityLabel="Forget Device">
              <AppText variant="md" weight="medium" style={{ color: themeColors.textMuted }}>
                Forget Device
              </AppText>
            </TouchableOpacity>
          )}

          {!isSelf && <View style={[styles.divider, { backgroundColor: themeColors.border }]} />}

          {!isSelf && (
            <TouchableOpacity onPress={handleToggleBlock} style={styles.settingRow} accessibilityLabel="Toggle Block User">
              <AppText variant="md" weight="bold" style={{ color: '#EF4444' }}>
                {isBlocked ? 'Unblock Contact' : 'Block Contact'}
              </AppText>
            </TouchableOpacity>
          )}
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
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  trustBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
    marginHorizontal: 4,
  },
  metaBox: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  friendActionContainer: {
    width: '100%',
    marginTop: spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: spacing.md,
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

