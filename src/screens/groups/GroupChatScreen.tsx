import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { GroupMessage } from '../../models/groupTypes';
import { useGroupStore } from '../../store/groupStore';
import { useGroupMessageStore } from '../../store/groupMessageStore';
import { useGroupCallStore } from '../../store/groupCallStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useUserStore } from '../../store/userStore';
import { colors, radius, spacing } from '../../theme';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupChat'>;

export const GroupChatScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const groupId = route?.params?.groupId;

  const user = useUserStore((s) => s.user);
  const groups = useGroupStore((s) => s.groups);
  const loadGroups = useGroupStore((s) => s.loadGroups);
  const group = groups.find((g) => g && g.groupId === groupId);

  const loadMessages = useGroupMessageStore((s) => s.loadMessages);
  const sendGroupMessage = useGroupMessageStore((s) => s.sendGroupMessage);
  const rawMessages = useGroupMessageStore((s) => s.messagesByGroup[groupId || ''] || []);

  const startGroupVoiceCall = useGroupCallStore((s) => s.startGroupVoiceCall);
  const startGroupVideoCall = useGroupCallStore((s) => s.startGroupVideoCall);

  const [inputTest, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);
  const screenFadeAnim = useRef(new Animated.Value(0)).current;

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    Animated.timing(screenFadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();

    if (groupId) {
      loadMessages(groupId);
    }
    if (!group) {
      loadGroups();
    }
  }, [groupId]);

  const handleSend = async () => {
    if (!inputTest.trim()) return;
    const textToSend = inputTest.trim();
    setInputText('');
    triggerHaptic('light');
    await sendGroupMessage(groupId, textToSend);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleStartVoiceCall = async () => {
    if (!group) return;
    triggerHaptic('medium');
    const targetMembers = group.members
      .filter((m) => m.userId !== user?.id)
      .map((m) => ({ userId: m.userId, displayName: m.displayName }));

    await startGroupVoiceCall(groupId, targetMembers);
    navigation.navigate('GroupVoiceCall', { groupId });
  };

  const handleStartVideoCall = async () => {
    if (!group) return;
    triggerHaptic('medium');
    const targetMembers = group.members
      .filter((m) => m.userId !== user?.id)
      .map((m) => ({ userId: m.userId, displayName: m.displayName }));

    await startGroupVideoCall(groupId, targetMembers);
    navigation.navigate('GroupVideoCall', { groupId });
  };

  if (!group) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: themeColors.background }]}>
        <AppText variant="md">Group not found.</AppText>
      </View>
    );
  }

  const topPadding = Math.max(insets.top, 16);
  const bottomPadding = Math.max(insets.bottom, 12);
  const composerWidth = Math.min(width * 0.96, 520);

  return (
    <Animated.View style={[styles.container, { backgroundColor: themeColors.background, opacity: screenFadeAnim }]}>
      {/* Top Bar Header */}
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
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerTitleBox}
          onPress={() => navigation.navigate('GroupProfile', { groupId })}
          accessibilityLabel="Group Profile"
        >
          <AppAvatar name={group.name} uri={group.avatar} size={40} />
          <View style={{ marginLeft: spacing.sm, flex: 1 }}>
            <AppText variant="md" weight="bold" numberOfLines={1} ellipsizeMode="tail">
              {group.name}
            </AppText>
            <AppText variant="xs" colorKey="primary" weight="medium">
              {group.members.length} Members • Offline P2P Mesh
            </AppText>
          </View>
        </TouchableOpacity>

        <View style={styles.headerActions}>
          <TouchableOpacity onPress={handleStartVoiceCall} style={styles.iconBtn} accessibilityLabel="Group Voice Call">
            <Icon name="phone" size={18} color={themeColors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleStartVideoCall} style={styles.iconBtn} accessibilityLabel="Group Video Call">
            <Icon name="video" size={18} color={themeColors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('GroupProfile', { groupId })}
            style={styles.iconBtn}
            accessibilityLabel="Group Details"
          >
            <Icon name="settings" size={18} color={themeColors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages FlatList */}
      <KeyboardAvoidingView style={styles.flexOne} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={flatListRef}
          data={rawMessages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const isMe = item.isOutgoing || item.senderId === user?.id;

            return (
              <View style={[styles.bubbleWrapper, isMe ? styles.outgoingAlign : styles.incomingAlign]}>
                {!isMe && (
                  <AppAvatar name={item.senderName || 'Member'} uri={item.senderAvatar} size={28} style={{ marginRight: 6 }} />
                )}

                <View
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: isMe
                        ? themeColors.primary
                        : isDark
                        ? '#1E293B'
                        : '#F1F5F9',
                    },
                  ]}
                >
                  {!isMe && (
                    <AppText variant="xs" weight="bold" colorKey="primary" style={{ marginBottom: 2 }}>
                      {item.senderName || `User ${item.senderId.slice(-4)}`}
                    </AppText>
                  )}

                  <AppText variant="sm" style={{ color: isMe ? '#FFFFFF' : themeColors.text }}>
                    {item.text || item.content}
                  </AppText>

                  <View style={styles.bubbleFooter}>
                    <AppText variant="xs" style={{ color: isMe ? 'rgba(255, 255, 255, 0.7)' : themeColors.textMuted, fontSize: 10 }}>
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </AppText>

                    {isMe && (
                      <AppText variant="xs" style={{ color: 'rgba(255, 255, 255, 0.9)', marginLeft: 4, fontSize: 10 }}>
                        {item.status === 'delivered' ? '✓✓' : item.status === 'sent' ? '✓' : item.status === 'queued' ? '🕒' : '⏳'}
                      </AppText>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
        />

        {/* Bottom Composer */}
        <View style={[styles.composerContainer, { paddingBottom: bottomPadding, backgroundColor: themeColors.surface, borderTopColor: themeColors.border }]}>
          <View style={[styles.composerRow, { width: composerWidth, alignSelf: 'center' }]}>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: themeColors.surfaceVariant,
                  color: themeColors.text,
                },
              ]}
              value={inputTest}
              onChangeText={setInputText}
              placeholder="Type a group message..."
              placeholderTextColor={themeColors.textMuted}
              multiline
            />

            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputTest.trim()}
              style={[
                styles.sendBtn,
                {
                  backgroundColor: inputTest.trim() ? themeColors.primary : themeColors.surfaceVariant,
                },
              ]}
              accessibilityLabel="Send group message"
            >
              <Icon name="send" size={18} color={inputTest.trim() ? '#FFFFFF' : themeColors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOne: {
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
  headerTitleBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  messageList: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  bubbleWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 4,
    maxWidth: '82%',
  },
  outgoingAlign: {
    alignSelf: 'flex-end',
  },
  incomingAlign: {
    alignSelf: 'flex-start',
  },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
  },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  composerContainer: {
    borderTopWidth: 1,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    fontSize: 14,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
});
