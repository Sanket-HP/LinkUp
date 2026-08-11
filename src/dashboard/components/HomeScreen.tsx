import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal, ScrollView } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { usePeerStore } from '../../store/peerStore';
import { useConversationStore } from '../../store/conversationStore';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import { NetworkStatusScreen } from './NetworkStatusScreen';
import { MyQRCodeScreen } from '../../contacts/components/MyQRCodeScreen';
import { ScanQRCodeScreen } from '../../contacts/components/ScanQRCodeScreen';
import contactService from '../../contacts/services/ContactService';
import { formatDistance, formatTime } from '../../utils/formatters';
import { colors, radius, spacing } from '../../theme';
import { Conversation } from '../../models/types';

interface HomeScreenProps {
  onNavigateTab: (tab: string) => void;
  onOpenConversation?: (conv: Conversation) => void;
  onOpenSearch?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigateTab, onOpenConversation, onOpenSearch }) => {
  const user = useUserStore((s) => s.user);
  const peers = usePeerStore((s) => s.peers);
  const conversations = useConversationStore((s) => s.conversations);

  const [showNetworkStatus, setShowNetworkStatus] = useState(false);
  const [showMyQR, setShowMyQR] = useState(false);
  const [showScanQR, setShowScanQR] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const trustedContacts = contactService.getTrustedContacts();
  const isConnected = peers.length > 0;
  const statusText = isConnected ? `● ${peers.length} Nearby Peer${peers.length > 1 ? 's' : ''} Connected` : '○ No LinkUp peers reachable';

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => onNavigateTab('Settings')}>
          <AppAvatar name={user?.displayName || 'User'} uri={user?.avatar} size={40} />
        </TouchableOpacity>

        <AppText variant="lg" weight="bold">
          LinkUp
        </AppText>

        <View style={styles.headerRight}>
          <TouchableOpacity onPress={onOpenSearch} style={styles.headerBtn}>
            <Icon name="search" size={20} color={themeColors.text} />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onNavigateTab('Settings')} style={styles.headerBtn}>
            <Icon name="settings" size={20} color={themeColors.text} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Connection Status Banner */}
        <TouchableOpacity
          onPress={() => setShowNetworkStatus(true)}
          style={[styles.statusBanner, { backgroundColor: isConnected ? 'rgba(16, 185, 129, 0.12)' : 'rgba(148, 163, 184, 0.12)' }]}
        >
          <AppText variant="xs" weight="bold" style={{ color: isConnected ? '#10B981' : '#64748B' }}>
            {statusText}
          </AppText>
          <AppText variant="xs" colorKey="primary" weight="semiBold">
            Details ›
          </AppText>
        </TouchableOpacity>

        {/* Quick Action Grid */}
        <View style={styles.quickActionRow}>
          <TouchableOpacity onPress={() => onNavigateTab('Contacts')} style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <Icon name="plus" size={22} color="#3B82F6" />
            <AppText variant="xs" weight="bold" style={{ marginTop: 4 }}>
              New Message
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onNavigateTab('Contacts')} style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <Icon name="nearby" size={22} color="#3B82F6" />
            <AppText variant="xs" weight="bold" style={{ marginTop: 4 }}>
              Nearby
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setShowScanQR(true)} style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <Icon name="camera" size={22} color="#3B82F6" />
            <AppText variant="xs" weight="bold" style={{ marginTop: 4 }}>
              Scan QR
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setShowMyQR(true)} style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <Icon name="lock" size={22} color="#3B82F6" />
            <AppText variant="xs" weight="bold" style={{ marginTop: 4 }}>
              My QR
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Discovered Nearby Peers Section */}
        <View style={styles.sectionHeader}>
          <AppText variant="md" weight="bold">
            Nearby Devices ({peers.length})
          </AppText>
        </View>

        {peers.length > 0 ? (
          peers.map((peer) => {
            const isTrusted = trustedContacts.some((c) => c.userId === peer.id);
            return (
              <View key={peer.id} style={[styles.peerCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
                <AppAvatar name={peer.displayName || peer.name} uri={peer.avatar} size={44} />
                <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <AppText variant="sm" weight="bold">
                      {peer.displayName || peer.name}
                    </AppText>
                    {isTrusted && (
                      <AppText variant="xs" style={{ marginLeft: 6 }}>
                        ✓ Trusted
                      </AppText>
                    )}
                  </View>
                  <AppText variant="xs" colorKey="textMuted">
                    {formatDistance(peer.distanceMeters)} away
                  </AppText>
                </View>

                <TouchableOpacity
                  onPress={() => onNavigateTab('Contacts')}
                  style={styles.connectBtn}
                >
                  <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>
                    {isTrusted ? 'Message' : 'Connect'}
                  </AppText>
                </TouchableOpacity>
              </View>
            );
          })
        ) : (
          <View style={[styles.emptyBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <AppText variant="xs" colorKey="textMuted" align="center">
              No LinkUp devices nearby.{'\n'}Turn on Nearby access to discover other LinkUp users offline.
            </AppText>
          </View>
        )}

        {/* Recent Conversations Section */}
        <View style={styles.sectionHeader}>
          <AppText variant="md" weight="bold">
            Recent Conversations ({conversations.length})
          </AppText>
        </View>

        {conversations.length > 0 ? (
          conversations.map((conv) => (
            <TouchableOpacity
              key={conv.id}
              onPress={() => onOpenConversation && onOpenConversation(conv)}
              style={[styles.convCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
            >
              <AppAvatar name={conv.peerName} uri={conv.peerAvatar} size={48} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText variant="sm" weight="bold">
                    {conv.peerName}
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted">
                    {formatTime(conv.lastMessageAt || conv.lastMessageTime || Date.now())}
                  </AppText>
                </View>

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                  <AppText variant="xs" colorKey="textMuted" numberOfLines={1} style={{ flex: 1 }}>
                    {conv.lastMessage || 'No messages yet'}
                  </AppText>
                  {conv.unreadCount > 0 && (
                    <View style={styles.unreadBadge}>
                      <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', fontSize: 10 }}>
                        {conv.unreadCount}
                      </AppText>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={[styles.emptyBox, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <AppText variant="xs" colorKey="textMuted" align="center">
              No conversations yet. Tap "New Message" to connect offline with a trusted contact.
            </AppText>
          </View>
        )}
      </ScrollView>

      {/* Modals */}
      <Modal visible={showNetworkStatus} animationType="slide">
        <NetworkStatusScreen onClose={() => setShowNetworkStatus(false)} />
      </Modal>

      <Modal visible={showMyQR} animationType="slide">
        <MyQRCodeScreen onClose={() => setShowMyQR(false)} />
      </Modal>

      <Modal visible={showScanQR} animationType="slide">
        <ScanQRCodeScreen onClose={() => setShowScanQR(false)} />
      </Modal>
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
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerBtn: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  scrollContent: {
    padding: spacing.md,
  },
  statusBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  actionCard: {
    width: '23%',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  peerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  connectBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: radius.xs,
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  unreadBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.xs,
  },
  emptyBox: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
});
