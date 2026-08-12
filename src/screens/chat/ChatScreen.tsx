import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Clipboard,
  TextInput,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppModal } from '../../components/common/AppModal';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import { MessageBubble } from '../../components/chat/MessageBubble';
import { MessageDeliveryDetails } from '../../components/chat/MessageDeliveryDetails';
import { ChatComposer } from '../../components/chat/ChatComposer';
import { AttachmentBottomSheet } from '../../components/chat/AttachmentBottomSheet';
import { VoiceRecorderModal } from '../../components/chat/VoiceRecorderModal';
import { Message } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useMessageStore } from '../../store/messageStore';
import messagingService from '../../services/MessagingService';
import { useConversationStore } from '../../store/conversationStore';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import { formatDistance, formatDateSeparator, format12HourTime, getTimePeriod } from '../../utils/formatters';
import cryptoService from '../../services/CryptoService';
import conversationSessionService, { SecurityState } from '../../services/ConversationSessionService';
import callService from '../../calls/services/CallService';
import contactService from '../../contacts/services/ContactService';
import { CallScreen } from '../../calls/components/CallScreen';
import { VideoCallScreen } from '../../calls/components/VideoCallScreen';
import { IncomingCallModal } from '../../calls/components/IncomingCallModal';
import { triggerHaptic } from '../../utils/haptics';

import friendService from '../../services/FriendService';

type Props = NativeStackScreenProps<RootStackParamList, 'Chat'>;

type FilterType = 'all' | 'messages' | 'photos' | 'videos' | 'docs' | 'links';
type FilterPeriod = 'all' | 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export const ChatScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { conversationId, peer } = route.params;

  const messagesMap = useMessageStore((s) => s.messagesMap);
  const sendMessage = useMessageStore((s) => s.sendMessage);
  const sendAttachment = useMessageStore((s) => s.sendAttachment);
  const retrySendMessage = useMessageStore((s) => s.retrySendMessage);
  const deleteMessage = useMessageStore((s) => s.deleteMessage);
  const clearMessages = useMessageStore((s) => s.clearMessages);
  const setActiveConversationId = useConversationStore((s) => s.setActiveConversationId);
  const user = useUserStore((s) => s.user);

  const [securityState, setSecurityState] = useState<SecurityState>('unavailable');
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showAttachmentSheet, setShowAttachmentSheet] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [selectedMessageInfo, setSelectedMessageInfo] = useState<Message | null>(null);
  const [detailsMessage, setDetailsMessage] = useState<Message | null>(null);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterPeriod, setFilterPeriod] = useState<FilterPeriod>('all');
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isFriend, setIsFriend] = useState(true);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const currentMessages = messagesMap[conversationId] || [];

  // Transmit MESSAGE_OPENED read receipts for unread incoming messages when chat opens
  useEffect(() => {
    const unreadIncoming = currentMessages.filter(
      (m) => !m.isOutgoing && !m.openedAt && !m.readAt && m.status !== 'opened'
    );

    unreadIncoming.forEach((msg) => {
      const now = Date.now();
      useMessageStore.getState().updateDeliveryStatus(msg.id, 'opened', { openedAt: now, readAt: now });
      messagingService.sendReadReceipt(peer.id, msg.id, conversationId);
    });
  }, [currentMessages.length, conversationId]);

  // Derive fingerprint strictly from peer's actual public key
  const peerFingerprint = peer.publicKey
    ? cryptoService.computeFingerprintSync(peer.publicKey)
    : 'Fingerprint unavailable';

  const reloadStatus = async () => {
    const isB = await contactService.isBlocked(peer.id);
    setIsBlocked(isB);

    const { securityState: secState } = await conversationSessionService.openConversation(peer.id, conversationId, peer.publicKey);
    setSecurityState(secState);
  };

  useEffect(() => {
    setActiveConversationId(conversationId);
    reloadStatus();
    return () => {
      setActiveConversationId(null);
    };
  }, [conversationId]);

  const getSecurityLabel = (): string => {
    switch (securityState) {
      case 'secured':
        return 'End-to-end encrypted';
      case 'verified':
        return 'Verified identity';
      case 'negotiating':
        return 'Establishing secure session...';
      case 'blocked':
        return 'Contact blocked';
      case 'unavailable':
      default:
        return 'Secure session status unavailable';
    }
  };

  const handleSend = (text: string) => {
    if (!user || isBlocked) return;
    triggerHaptic('light');
    sendMessage(conversationId, peer.id, text, user.id);
  };

  const handleSelectAttachment = (attachment: {
    type: 'image' | 'file' | 'audio';
    filePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
  }) => {
    if (!user || isBlocked) return;
    triggerHaptic('medium');
    sendAttachment(conversationId, peer.id, attachment, user.id);
  };

  const handleSendVoiceNote = (audio: {
    type: 'audio';
    filePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    duration: number;
  }) => {
    if (!user || isBlocked) return;
    triggerHaptic('medium');
    sendAttachment(conversationId, peer.id, audio, user.id);
  };

  const handleRetry = (msg: Message) => {
    triggerHaptic('medium');
    retrySendMessage(msg);
  };

  const handleVoiceCall = () => {
    if (isBlocked) {
      Alert.alert('Contact Blocked', 'Unblock this user to make calls.');
      return;
    }
    if (!peer.publicKey && !peer.id) {
      Alert.alert('Security Error', 'Cryptographic identity unavailable for this contact.');
      return;
    }
    triggerHaptic('light');
    callService.startCall(peer.id);
  };

  const handleVideoCall = () => {
    if (isBlocked) {
      Alert.alert('Contact Blocked', 'Unblock this user to make calls.');
      return;
    }
    if (!peer.publicKey && !peer.id) {
      Alert.alert('Security Error', 'Cryptographic identity unavailable for this contact.');
      return;
    }
    triggerHaptic('light');
    callService.startVideoCall(peer.id);
  };

  const handleLongPressMessage = (msg: Message) => {
    triggerHaptic('medium');
    if (msg.isOutgoing) {
      setDetailsMessage(msg);
    } else {
      setSelectedMessageInfo(msg);
    }
  };

  const handleDeleteMessage = (msg: Message) => {
    triggerHaptic('medium');
    Alert.alert('Delete Message', 'Delete this message for me? This removes it from your device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete for me',
        style: 'destructive',
        onPress: () => {
          deleteMessage(msg.id, conversationId);
          setSelectedMessageInfo(null);
        },
      },
    ]);
  };

  const handleClearChat = () => {
    setShowMenuModal(false);
    triggerHaptic('medium');
    Alert.alert('Clear Chat', 'Clear this chat? This removes messages from your device.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear Chat',
        style: 'destructive',
        onPress: async () => {
          await clearMessages(conversationId);
        },
      },
    ]);
  };

  const handleToggleBlock = async () => {
    setShowMenuModal(false);
    triggerHaptic('medium');
    if (isBlocked) {
      await contactService.unblockContact(peer.id);
      await reloadStatus();
    } else {
      Alert.alert('Block User', `Block ${peer.name}? They will not be able to send messages or start calls with you.`, [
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
  };

  const handleSelectSearchResult = (msgId: string) => {
    setShowSearchModal(false);
    const targetIdx = currentMessages.findIndex((m) => m.id === msgId);
    if (targetIdx >= 0 && flatListRef.current) {
      flatListRef.current.scrollToIndex({ index: targetIdx, animated: true });
      setHighlightedMsgId(msgId);
      setTimeout(() => setHighlightedMsgId(null), 2500);
    }
  };

  const searchFilteredMessages = currentMessages.filter((m) => {
    const contentText = (m.content || m.text || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    if (q && !contentText.includes(q)) return false;

    if (filterType === 'photos' && !(m.type === 'image' || !!m.mediaUrl)) return false;
    if (filterType === 'docs' && !(m.type === 'file' || !!m.filePath)) return false;
    if (filterType === 'links' && !contentText.match(/https?:\/\/[^\s]+/)) return false;
    if (filterType === 'messages' && (m.type === 'image' || m.type === 'file' || m.type === 'voice')) return false;

    if (filterPeriod !== 'all' && getTimePeriod(m.timestamp) !== filterPeriod) return false;

    return true;
  });

  const topPadding = Math.max(insets.top, 16);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: themeColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Call Overlays */}
      <CallScreen peerName={peer.name} peerAvatar={peer.avatar} />
      <VideoCallScreen peerName={peer.name} peerAvatar={peer.avatar} />
      <IncomingCallModal callerName={peer.name} callerAvatar={peer.avatar} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={20} color={themeColors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate('UserProfile', { peer })}
          style={styles.headerProfileRow}
          accessibilityLabel={`Profile of ${peer.name}`}
        >
          <AppAvatar name={peer.name} uri={peer.avatar} status={peer.status} size={36} />
          <View style={styles.peerInfoBox}>
            <AppText variant="sm" weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
              {peer.name}
            </AppText>
            <View style={styles.securityBadgeRow}>
              <TouchableOpacity onPress={() => setShowSecurityModal(true)} style={styles.securityBadge}>
                <AppText variant="xs" weight="semiBold" numberOfLines={1} colorKey={securityState === 'secured' || securityState === 'verified' ? 'primary' : 'textMuted'}>
                  {getSecurityLabel()}
                </AppText>
              </TouchableOpacity>
              <AppText variant="xs" colorKey="textMuted" numberOfLines={1} style={{ marginLeft: spacing.xs }}>
                · {formatDistance(peer.distanceMeters)}
              </AppText>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleVoiceCall} style={styles.infoBtn} accessibilityLabel="Voice call">
          <Icon name="phone" size={18} color={themeColors.primary} />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleVideoCall} style={styles.infoBtn} accessibilityLabel="Video call">
          <Icon name="video" size={18} color={themeColors.primary} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setShowMenuModal(true)} style={styles.infoBtn} accessibilityLabel="Menu options">
          <Icon name="more-vertical" size={18} color={themeColors.text} />
        </TouchableOpacity>
      </View>

      {/* Blocked Contact Warning Banner */}
      {isBlocked && (
        <View style={styles.blockedBanner}>
          <AppText variant="xs" style={{ color: '#EF4444' }}>
            You blocked this contact. Messages & calls are suppressed.
          </AppText>
          <TouchableOpacity onPress={handleToggleBlock} style={{ marginLeft: 8 }} accessibilityLabel="Unblock contact">
            <AppText variant="xs" weight="bold" style={{ color: '#3B82F6', textDecorationLine: 'underline' }}>
              Unblock
            </AppText>
          </TouchableOpacity>
        </View>
      )}

      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        data={currentMessages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.messageList,
          currentMessages.length === 0 && styles.emptyListContainer,
        ]}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Icon name="messages" size={36} color={themeColors.textMuted} />
            <AppText variant="sm" weight="bold" style={{ marginTop: spacing.xs }}>
              No messages yet
            </AppText>
            <AppText variant="xs" colorKey="textMuted" align="center" style={{ marginTop: 4 }}>
              Send text or tap + to share photos, files, or voice notes offline over LinkUp P2P.
            </AppText>
          </View>
        }
        renderItem={({ item, index }) => {
          const prevMsg = index > 0 ? currentMessages[index - 1] : null;
          const showDateSeparator =
            !prevMsg ||
            formatDateSeparator(item.timestamp) !== formatDateSeparator(prevMsg.timestamp);

          const isHighlighted = item.id === highlightedMsgId;

          return (
            <View style={isHighlighted ? { backgroundColor: 'rgba(59, 130, 246, 0.2)', borderRadius: 8, padding: 2 } : undefined}>
              {showDateSeparator && (
                <View style={styles.dateSeparatorBox}>
                  <View style={[styles.dateSeparatorBadge, { backgroundColor: themeColors.surfaceVariant }]}>
                    <AppText variant="xs" weight="bold" colorKey="textMuted" style={{ fontSize: 10 }}>
                      {formatDateSeparator(item.timestamp)}
                    </AppText>
                  </View>
                </View>
              )}
              <TouchableOpacity activeOpacity={0.9} onLongPress={() => handleLongPressMessage(item)}>
                <MessageBubble message={item} onRetry={handleRetry} />
              </TouchableOpacity>
            </View>
          );
        }}
      />

      {/* Composer */}
      {!isBlocked && (
        <ChatComposer
          onSend={handleSend}
          onOpenAttachmentSheet={() => setShowAttachmentSheet(true)}
          onOpenVoiceRecorder={() => setShowVoiceRecorder(true)}
        />
      )}

      {/* Attachment Bottom Sheet */}
      <AttachmentBottomSheet
        visible={showAttachmentSheet}
        onClose={() => setShowAttachmentSheet(false)}
        onSelectAttachment={handleSelectAttachment}
        onOpenVoiceRecorder={() => setShowVoiceRecorder(true)}
      />

      {/* Voice Recorder Modal */}
      <VoiceRecorderModal
        visible={showVoiceRecorder}
        onClose={() => setShowVoiceRecorder(false)}
        onSendVoiceNote={handleSendVoiceNote}
      />

      {/* Options Modal */}
      <AppModal visible={showMenuModal} onClose={() => setShowMenuModal(false)} title="Chat Options">
        <View style={styles.menuModalContent}>
          <TouchableOpacity
            onPress={() => {
              setShowMenuModal(false);
              navigation.navigate('UserProfile', { peer });
            }}
            style={styles.menuModalRow}
            accessibilityLabel="View contact profile"
          >
            <Icon name="edit" size={20} color={themeColors.text} style={{ marginRight: 12 }} />
            <AppText variant="md" weight="medium">View Contact Profile</AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setShowMenuModal(false);
              setShowSearchModal(true);
            }}
            style={styles.menuModalRow}
            accessibilityLabel="Search messages"
          >
            <Icon name="search" size={20} color={themeColors.text} style={{ marginRight: 12 }} />
            <AppText variant="md" weight="medium">Search Messages</AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setShowMenuModal(false);
              navigation.navigate('MediaLinksDocs', { conversationId, peerName: peer.name || peer.displayName || 'Chat' });
            }}
            style={styles.menuModalRow}
            accessibilityLabel="Media links and docs"
          >
            <Icon name="send" size={20} color={themeColors.text} style={{ marginRight: 12 }} />
            <AppText variant="md" weight="medium">Media, Links & Docs</AppText>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleClearChat} style={styles.menuModalRow} accessibilityLabel="Clear chat">
            <Icon name="trash" size={20} color="#EF4444" style={{ marginRight: 12 }} />
            <AppText variant="md" weight="medium" style={{ color: '#EF4444' }}>Clear Chat</AppText>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleToggleBlock} style={styles.menuModalRow} accessibilityLabel="Toggle block user">
            <Icon name="shield" size={20} color="#EF4444" style={{ marginRight: 12 }} />
            <AppText variant="md" weight="bold" style={{ color: '#EF4444' }}>
              {isBlocked ? 'Unblock User' : 'Block User'}
            </AppText>
          </TouchableOpacity>
        </View>
      </AppModal>

      {/* Message Info Modal */}
      <AppModal
        visible={selectedMessageInfo !== null}
        onClose={() => setSelectedMessageInfo(null)}
        title="Message Info"
      >
        {selectedMessageInfo && (
          <View style={styles.msgInfoContent}>
            <View style={[styles.msgPreviewBox, { backgroundColor: themeColors.surfaceVariant }]}>
              <AppText variant="sm" weight="medium">
                {selectedMessageInfo.content || selectedMessageInfo.text || selectedMessageInfo.fileName || 'Attachment'}
              </AppText>
            </View>

            <View style={styles.infoMetaRow}>
              <AppText variant="xs" colorKey="textMuted">Sent:</AppText>
              <AppText variant="xs" weight="bold">
                {new Date(selectedMessageInfo.timestamp).toLocaleString()}
              </AppText>
            </View>

            {selectedMessageInfo.status === 'delivered' && (
              <View style={styles.infoMetaRow}>
                <AppText variant="xs" colorKey="textMuted">Delivered:</AppText>
                <AppText variant="xs" weight="bold">✓✓ Delivered</AppText>
              </View>
            )}

            {selectedMessageInfo.status === 'read' && (
              <View style={styles.infoMetaRow}>
                <AppText variant="xs" colorKey="textMuted">Read:</AppText>
                <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>✓✓ Read</AppText>
              </View>
            )}

            <View style={styles.msgActionRow}>
              <AppButton
                title="Copy Text"
                onPress={() => {
                  Clipboard.setString(selectedMessageInfo.content || selectedMessageInfo.text || '');
                  triggerHaptic('light');
                  setSelectedMessageInfo(null);
                }}
                variant="outline"
                size="sm"
                style={{ flex: 1, marginRight: 6 }}
                accessibilityLabel="Copy text"
              />
              <AppButton
                title="Delete for Me"
                onPress={() => handleDeleteMessage(selectedMessageInfo)}
                variant="outline"
                size="sm"
                style={{ flex: 1, marginLeft: 6 }}
                accessibilityLabel="Delete for me"
              />
            </View>
          </View>
        )}
      </AppModal>

      {/* Search & Filters Modal */}
      <AppModal
        visible={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        title="Search Conversation History"
      >
        <View style={styles.searchModalBody}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Type search query..."
            placeholderTextColor={themeColors.textMuted}
            style={[styles.searchInput, { color: themeColors.text, backgroundColor: themeColors.surfaceVariant }]}
          />

          <AppText variant="xs" weight="bold" colorKey="textMuted" style={{ marginTop: spacing.xs }}>
            FILTER BY TYPE
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
            {(['all', 'messages', 'photos', 'videos', 'docs', 'links'] as FilterType[]).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setFilterType(t)}
                style={[styles.chip, filterType === t && { backgroundColor: themeColors.primary }]}
              >
                <AppText variant="xs" style={{ color: filterType === t ? '#FFFFFF' : themeColors.text }}>
                  {t.toUpperCase()}
                </AppText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <AppText variant="xs" weight="bold" colorKey="textMuted" style={{ marginTop: spacing.xs }}>
            FILTER BY TIME PERIOD
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 6 }}>
            {(['all', 'Morning', 'Afternoon', 'Evening', 'Night'] as FilterPeriod[]).map((p) => (
              <TouchableOpacity
                key={p}
                onPress={() => setFilterPeriod(p)}
                style={[styles.chip, filterPeriod === p && { backgroundColor: themeColors.primary }]}
              >
                <AppText variant="xs" style={{ color: filterPeriod === p ? '#FFFFFF' : themeColors.text }}>
                  {p.toUpperCase()}
                </AppText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <AppText variant="xs" colorKey="primary" weight="bold" style={{ marginVertical: 8 }}>
            Results ({searchFilteredMessages.length})
          </AppText>

          <ScrollView style={{ maxHeight: 220 }}>
            {searchFilteredMessages.map((m) => (
              <TouchableOpacity
                key={m.id}
                onPress={() => handleSelectSearchResult(m.id)}
                style={[styles.searchResultItem, { backgroundColor: themeColors.surfaceVariant }]}
              >
                <AppText variant="xs" weight="bold" numberOfLines={1}>
                  {m.content || m.text || m.fileName || 'Attachment'}
                </AppText>
                <AppText variant="xs" colorKey="textMuted" style={{ fontSize: 9, marginTop: 2 }}>
                  {new Date(m.timestamp).toLocaleDateString()} • {format12HourTime(m.timestamp)} ({getTimePeriod(m.timestamp)})
                </AppText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </AppModal>

      {/* Security Details Modal */}
      <AppModal
        visible={showSecurityModal}
        onClose={() => setShowSecurityModal(false)}
        title="P2P Security Details"
      >
        <View style={styles.modalBody}>
          <AppText variant="sm" colorKey="textSecondary" style={{ marginBottom: spacing.sm }}>
            Status: {getSecurityLabel()}
          </AppText>

          <View style={[styles.fingerprintBox, { backgroundColor: themeColors.surfaceVariant }]}>
            <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: 4 }}>
              PUBLIC IDENTITY FINGERPRINT
            </AppText>
            <AppText variant="sm" weight="bold" colorKey="primary" style={{ letterSpacing: 1 }}>
              {peerFingerprint}
            </AppText>
          </View>

          <AppButton
            title="Done"
            onPress={() => setShowSecurityModal(false)}
            style={{ marginTop: spacing.lg }}
          />
        </View>
      </AppModal>

      {/* Message Delivery Details Bottom Sheet */}
      <MessageDeliveryDetails
        visible={!!detailsMessage}
        message={detailsMessage}
        onClose={() => setDetailsMessage(null)}
        onRetry={handleRetry}
      />
    </KeyboardAvoidingView>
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
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
    marginRight: spacing.xs,
  },
  headerProfileRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  peerInfoBox: {
    marginLeft: spacing.xs,
    flex: 1,
    minWidth: 0,
  },
  securityBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  infoBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  blockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  messageList: {
    padding: spacing.md,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  emptyListContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  dateSeparatorBox: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  dateSeparatorBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  menuModalContent: {
    paddingVertical: spacing.xs,
  },
  menuModalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  msgInfoContent: {
    paddingVertical: spacing.xs,
  },
  msgPreviewBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  infoMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  msgActionRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
  searchModalBody: {
    paddingVertical: spacing.xs,
  },
  searchInput: {
    padding: spacing.sm,
    borderRadius: radius.md,
    fontSize: 14,
    marginBottom: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    marginRight: 6,
  },
  searchResultItem: {
    padding: spacing.sm,
    borderRadius: radius.sm,
    marginBottom: 6,
  },
  modalBody: {
    paddingVertical: spacing.xs,
  },
  fingerprintBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
  },
});
