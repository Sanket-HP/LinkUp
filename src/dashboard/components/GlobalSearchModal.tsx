import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, FlatList, ScrollView } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppInput } from '../../components/common/AppInput';
import { Icon } from '../../components/common/Icon';
import contactService from '../../contacts/services/ContactService';
import { useMessageStore } from '../../store/messageStore';
import { useConversationStore } from '../../store/conversationStore';
import { LinkUpContact } from '../../contacts/models/LinkUpContact';
import { Conversation, Message } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface GlobalSearchModalProps {
  onClose: () => void;
  onSelectConversation?: (conv: Conversation) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ onClose, onSelectConversation }) => {
  const [query, setQuery] = useState('');
  const messagesMap = useMessageStore((s) => s.messagesMap);
  const conversations = useConversationStore((s) => s.conversations);
  const contacts = contactService.getContacts();

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const q = query.trim().toLowerCase();

  const matchedContacts = q
    ? contacts.filter(
        (c) =>
          c.profile.displayName.toLowerCase().includes(q) ||
          (c.profile.username || '').toLowerCase().includes(q)
      )
    : [];

  const matchedConversations = q
    ? conversations.filter(
        (c) =>
          c.peerName.toLowerCase().includes(q) ||
          (c.lastMessage || '').toLowerCase().includes(q)
      )
    : [];

  const matchedMessages: Message[] = [];
  if (q) {
    Object.values(messagesMap).forEach((msgList) => {
      msgList.forEach((msg) => {
        if ((msg.text || msg.content || '').toLowerCase().includes(q)) {
          matchedMessages.push(msg);
        }
      });
    });
  }

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Local LinkUp Search
        </AppText>
        <View style={{ width: 24 }} />
      </View>

      <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.xs }}>
        <AppInput
          placeholder="Search contacts, messages, or files offline..."
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Contacts Section */}
        {matchedContacts.length > 0 && (
          <View style={styles.section}>
            <AppText variant="sm" weight="bold" colorKey="primary" style={{ marginBottom: spacing.xs }}>
              Contacts ({matchedContacts.length})
            </AppText>
            {matchedContacts.map((c) => (
              <View key={c.userId} style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
                <AppAvatar name={c.profile.displayName} uri={c.profile.avatarUri} size={40} />
                <View style={{ marginLeft: spacing.sm }}>
                  <AppText variant="sm" weight="bold">
                    {c.profile.displayName}
                  </AppText>
                  {c.profile.username && (
                    <AppText variant="xs" colorKey="primary">
                      {c.profile.username}
                    </AppText>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Conversations Section */}
        {matchedConversations.length > 0 && (
          <View style={styles.section}>
            <AppText variant="sm" weight="bold" colorKey="primary" style={{ marginBottom: spacing.xs }}>
              Conversations ({matchedConversations.length})
            </AppText>
            {matchedConversations.map((conv) => (
              <TouchableOpacity
                key={conv.id}
                onPress={() => {
                  onSelectConversation && onSelectConversation(conv);
                  onClose();
                }}
                style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
              >
                <AppAvatar name={conv.peerName} uri={conv.peerAvatar} size={40} />
                <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                  <AppText variant="sm" weight="bold">
                    {conv.peerName}
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted" numberOfLines={1}>
                    {conv.lastMessage || 'Conversation'}
                  </AppText>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Messages Section */}
        {matchedMessages.length > 0 && (
          <View style={styles.section}>
            <AppText variant="sm" weight="bold" colorKey="primary" style={{ marginBottom: spacing.xs }}>
              Messages ({matchedMessages.length})
            </AppText>
            {matchedMessages.map((msg) => (
              <View key={msg.id} style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
                <Icon name="messages" size={20} color="#3B82F6" />
                <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                  <AppText variant="xs" weight="bold">
                    Message
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted" numberOfLines={2}>
                    {msg.text || msg.content}
                  </AppText>
                </View>
              </View>
            ))}
          </View>
        )}

        {q && matchedContacts.length === 0 && matchedConversations.length === 0 && matchedMessages.length === 0 && (
          <View style={styles.emptyContainer}>
            <AppText variant="sm" colorKey="textMuted" align="center">
              No local results found for "{query}".
            </AppText>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.md,
  },
  section: {
    marginBottom: spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  emptyContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
