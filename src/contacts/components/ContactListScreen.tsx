import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppInput } from '../../components/common/AppInput';
import { Icon } from '../../components/common/Icon';
import contactService from '../services/ContactService';
import { LinkUpContact, ContactRequest } from '../models/LinkUpContact';
import { MyQRCodeScreen } from './MyQRCodeScreen';
import { ScanQRCodeScreen } from './ScanQRCodeScreen';
import { ContactSecurityScreen } from './ContactSecurityScreen';
import { EditProfileScreen } from './EditProfileScreen';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useQRScanStore } from '../../store/qrScanStore';

interface ContactListScreenProps {
  onSelectContact?: (contact: LinkUpContact) => void;
}

export const ContactListScreen: React.FC<ContactListScreenProps> = ({ onSelectContact }) => {
  const [activeTab, setActiveTab] = useState<'trusted' | 'requests' | 'blocked'>('trusted');
  const [contacts, setContacts] = useState<LinkUpContact[]>([]);
  const [requests, setRequests] = useState<ContactRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const { isScannerVisible, openScannerWithBiometric, closeScanner } = useQRScanStore();

  // Modals
  const [showMyQR, setShowMyQR] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [selectedSecurityContact, setSelectedSecurityContact] = useState<LinkUpContact | null>(null);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const reloadData = async () => {
    const loadedContacts = await contactService.loadContacts();
    const loadedRequests = await contactService.loadRequests();
    setContacts(loadedContacts);
    setRequests(loadedRequests);
  };

  useEffect(() => {
    reloadData();
  }, [activeTab]);

  const filteredContacts = contacts
    .filter((c) => {
      if (activeTab === 'trusted') return c.state === 'trusted';
      if (activeTab === 'blocked') return c.state === 'blocked';
      return true;
    })
    .filter((c) => {
      if (!searchQuery) return true;
      const name = c.profile.displayName.toLowerCase();
      const uname = (c.profile.username || '').toLowerCase();
      const q = searchQuery.toLowerCase();
      return name.includes(q) || uname.includes(q);
    });

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const handleAcceptRequest = async (requestId: string) => {
    await contactService.acceptContactRequest(requestId);
    reloadData();
  };

  const handleDeclineRequest = async (requestId: string) => {
    await contactService.declineContactRequest(requestId);
    reloadData();
  };

  const handleUnblock = async (userId: string) => {
    await contactService.unblockContact(userId);
    reloadData();
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <AppText variant="xl" weight="bold">
          LinkUp Contacts
        </AppText>
        <View style={styles.headerBtnRow}>
          <TouchableOpacity onPress={() => setShowEditProfile(true)} style={styles.iconBtn}>
            <Icon name="edit" size={20} color={themeColors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowMyQR(true)} style={styles.iconBtn}>
            <Icon name="lock" size={20} color={themeColors.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openScannerWithBiometric()} style={styles.iconBtn}>
            <Icon name="camera" size={20} color={themeColors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          onPress={() => setActiveTab('trusted')}
          style={[styles.tabItem, activeTab === 'trusted' && styles.activeTab]}
        >
          <AppText variant="sm" weight="bold" style={{ color: activeTab === 'trusted' ? '#3B82F6' : themeColors.textMuted }}>
            Trusted ({contacts.filter((c) => c.state === 'trusted').length})
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('requests')}
          style={[styles.tabItem, activeTab === 'requests' && styles.activeTab]}
        >
          <AppText variant="sm" weight="bold" style={{ color: activeTab === 'requests' ? '#3B82F6' : themeColors.textMuted }}>
            Requests ({pendingRequests.length})
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('blocked')}
          style={[styles.tabItem, activeTab === 'blocked' && styles.activeTab]}
        >
          <AppText variant="sm" weight="bold" style={{ color: activeTab === 'blocked' ? '#3B82F6' : themeColors.textMuted }}>
            Blocked ({contacts.filter((c) => c.state === 'blocked').length})
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Search Input */}
      {activeTab !== 'requests' && (
        <View style={{ paddingHorizontal: spacing.md, marginTop: spacing.sm }}>
          <AppInput
            placeholder="Search contacts by name or @username..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      )}

      {/* Content List */}
      {activeTab === 'requests' ? (
        <FlatList
          data={pendingRequests}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={[styles.requestCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <View style={styles.requestInfoRow}>
                <AppAvatar name={item.profile.displayName} uri={item.profile.avatarUri} size={50} />
                <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                  <AppText variant="md" weight="bold">
                    {item.profile.displayName}
                  </AppText>
                  {item.profile.username && (
                    <AppText variant="xs" colorKey="primary">
                      {item.profile.username}
                    </AppText>
                  )}
                  <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                    Wants to connect with you offline
                  </AppText>
                </View>
              </View>

              <View style={styles.actionBtnRow}>
                <TouchableOpacity onPress={() => handleDeclineRequest(item.id)} style={styles.declineBtn}>
                  <AppText variant="xs" weight="bold" style={{ color: '#EF4444' }}>
                    Decline
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => handleAcceptRequest(item.id)} style={styles.acceptBtn}>
                  <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF' }}>
                    Accept Request
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <AppText variant="sm" colorKey="textMuted" align="center">
                No pending connection requests.
              </AppText>
            </View>
          }
        />
      ) : (
        <FlatList
          data={filteredContacts}
          keyExtractor={(item) => item.userId}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => onSelectContact && onSelectContact(item)}
              style={[styles.contactCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
            >
              <AppAvatar name={item.profile.displayName} uri={item.profile.avatarUri} size={48} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <AppText variant="md" weight="bold">
                    {item.profile.displayName}
                  </AppText>
                  {item.verificationState === 'verified' && (
                    <AppText variant="xs" style={{ marginLeft: 6 }}>
                      🛡️
                    </AppText>
                  )}
                </View>
                {item.profile.username && (
                  <AppText variant="xs" colorKey="primary">
                    {item.profile.username}
                  </AppText>
                )}
              </View>

              {activeTab === 'blocked' ? (
                <TouchableOpacity onPress={() => handleUnblock(item.userId)} style={styles.unblockBtn}>
                  <AppText variant="xs" weight="bold" style={{ color: '#3B82F6' }}>
                    Unblock
                  </AppText>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={() => setSelectedSecurityContact(item)} style={styles.securityBtn}>
                  <Icon name="shield" size={18} color="#10B981" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <AppText variant="sm" colorKey="textMuted" align="center">
                No {activeTab} contacts found.
              </AppText>
            </View>
          }
        />
      )}

      {/* Modals */}
      <Modal visible={showMyQR} animationType="slide">
        <MyQRCodeScreen onClose={() => setShowMyQR(false)} />
      </Modal>

      <Modal visible={isScannerVisible} animationType="slide">
        <ScanQRCodeScreen onClose={closeScanner} />
      </Modal>

      <Modal visible={showEditProfile} animationType="slide">
        <EditProfileScreen onClose={() => setShowEditProfile(false)} />
      </Modal>

      <Modal visible={selectedSecurityContact !== null} animationType="slide">
        {selectedSecurityContact && (
          <ContactSecurityScreen
            userId={selectedSecurityContact.userId}
            userName={selectedSecurityContact.profile.displayName}
            userAvatar={selectedSecurityContact.profile.avatarUri}
            publicKey={selectedSecurityContact.publicKey}
            isVerified={selectedSecurityContact.verificationState === 'verified'}
            onClose={() => {
              setSelectedSecurityContact(null);
              reloadData();
            }}
          />
        )}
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
  headerBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  tabItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginRight: spacing.sm,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3B82F6',
  },
  listContent: {
    padding: spacing.md,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  requestCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  requestInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtnRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.md,
  },
  declineBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    marginRight: spacing.sm,
  },
  acceptBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.xs,
    backgroundColor: '#10B981',
  },
  unblockBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: radius.xs,
  },
  securityBtn: {
    padding: spacing.xs,
  },
  emptyContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
