import React, { useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { QRCodeView } from '../../components/common/QRCodeView';
import { Icon } from '../../components/common/Icon';
import { GroupMember } from '../../models/groupTypes';
import { colors, radius, spacing } from '../../theme';
import { useGroupStore } from '../../store/groupStore';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import groupService from '../../services/GroupService';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupProfile'>;

export const GroupProfileScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { groupId } = route.params;

  const user = useUserStore((s) => s.user);
  const groups = useGroupStore((s) => s.groups);
  const removeMember = useGroupStore((s) => s.removeMember);
  const promoteToAdmin = useGroupStore((s) => s.promoteToAdmin);

  const [showQRInvite, setShowQRInvite] = useState(false);
  const [qrInviteData, setQrInviteData] = useState('');

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const group = groups.find((g) => g.groupId === groupId) || groupService.getGroup(groupId);

  if (!group) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: themeColors.background }]}>
        <AppText variant="md">Group not found.</AppText>
        <AppButton title="Go Back" onPress={() => navigation.goBack()} style={{ marginTop: spacing.md }} />
      </View>
    );
  }

  const myMemberEntry = group.members.find((m) => m.userId === user?.id);
  const isOwnerOrAdmin = myMemberEntry?.role === 'OWNER' || myMemberEntry?.role === 'ADMIN';

  const handleShowInviteQR = () => {
    triggerHaptic('medium');
    const payload = groupService.generateGroupInvitePayload(group.groupId);
    setQrInviteData(payload);
    setShowQRInvite(true);
  };

  const handleRemoveMember = async (member: GroupMember) => {
    Alert.alert(
      'Remove Member',
      `Remove ${member.displayName} from ${group.name}? This will rotate the group encryption key.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove & Rotate Key',
          style: 'destructive',
          onPress: async () => {
            triggerHaptic('medium');
            await removeMember(group.groupId, member.userId);
          },
        },
      ]
    );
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
          Group Details
        </AppText>
        <TouchableOpacity onPress={handleShowInviteQR} style={styles.headerBtn} accessibilityLabel="Group QR Code">
          <Icon name="camera" size={20} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      {/* Group Member List with Virtualized FlatList */}
      <FlatList
        data={group.members}
        keyExtractor={(item) => item.userId}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.groupHeaderBox}>
            <View style={[styles.groupCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <AppAvatar name={group.name} uri={group.avatar} size={88} />
              <AppText variant="xl" weight="bold" style={{ marginTop: spacing.md }}>
                {group.name}
              </AppText>
              <AppText variant="xs" colorKey="primary" weight="semiBold" style={{ marginTop: 2 }}>
                {group.members.length} Members • Epoch v{group.epochVersion}
              </AppText>
              {group.description ? (
                <AppText variant="sm" colorKey="textSecondary" align="center" style={{ marginTop: spacing.xs }}>
                  {group.description}
                </AppText>
              ) : null}

              {/* Action Buttons */}
              <View style={styles.groupActionsRow}>
                <AppButton
                  title="Invite QR"
                  onPress={handleShowInviteQR}
                  variant="outline"
                  size="md"
                  style={{ flex: 1, marginRight: spacing.xs }}
                  leftIcon={<Icon name="camera" size={16} color={themeColors.primary} />}
                  accessibilityLabel="Invite QR"
                />
                <AppButton
                  title="Group Chat"
                  onPress={() => {
                    navigation.navigate('Main');
                  }}
                  variant="primary"
                  size="md"
                  style={{ flex: 1, marginLeft: spacing.xs }}
                  leftIcon={<Icon name="messages" size={16} color="#FFFFFF" />}
                  accessibilityLabel="Group Chat"
                />
              </View>
            </View>

            <View style={styles.membersSectionTitle}>
              <AppText variant="md" weight="bold">
                Group Members ({group.members.length})
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                Unlimited Capacity
              </AppText>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.memberRow, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            <AppAvatar name={item.displayName} uri={item.avatar} size={44} />
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppText variant="sm" weight="bold">
                  {item.displayName}
                </AppText>
                {item.role === 'OWNER' && (
                  <View style={[styles.roleBadge, { backgroundColor: '#3B82F6' }]}>
                    <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', fontSize: 9 }}>
                      OWNER
                    </AppText>
                  </View>
                )}
                {item.role === 'ADMIN' && (
                  <View style={[styles.roleBadge, { backgroundColor: '#10B981' }]}>
                    <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', fontSize: 9 }}>
                      ADMIN
                    </AppText>
                  </View>
                )}
              </View>
              <AppText variant="xs" colorKey="textMuted">
                Joined {new Date(item.joinedAt).toLocaleDateString()}
              </AppText>
            </View>

            {isOwnerOrAdmin && item.userId !== user?.id && (
              <TouchableOpacity onPress={() => handleRemoveMember(item)} style={styles.removeBtn}>
                <Icon name="trash" size={18} color="#EF4444" />
              </TouchableOpacity>
            )}
          </View>
        )}
      />

      {/* Group Invite QR Modal */}
      <Modal visible={showQRInvite} animationType="slide">
        <View style={[styles.modalContainer, { backgroundColor: themeColors.background }]}>
          <View style={[styles.header, { paddingTop: topPadding, borderBottomColor: themeColors.border }]}>
            <TouchableOpacity onPress={() => setShowQRInvite(false)} style={styles.backBtn}>
              <Icon name="close" size={24} color={themeColors.text} />
            </TouchableOpacity>
            <AppText variant="lg" weight="bold">
              Group Invite QR
            </AppText>
            <View style={{ width: 24 }} />
          </View>

          <View style={styles.qrModalContent}>
            <AppText variant="sm" colorKey="textMuted" align="center" style={{ marginBottom: spacing.md }}>
              Let someone scan this QR code to join {group.name}
            </AppText>

            {qrInviteData ? (
              <QRCodeView
                value={qrInviteData}
                size={Math.min(width * 0.65, 240)}
                color={isDark ? '#FFFFFF' : '#0F172A'}
                backgroundColor={isDark ? '#1E293B' : '#F8FAFC'}
                userName={group.name}
              />
            ) : null}

            <AppButton
              title="Close Invite QR"
              onPress={() => setShowQRInvite(false)}
              variant="primary"
              size="lg"
              style={{ width: '80%', marginTop: spacing.xxl }}
            />
          </View>
        </View>
      </Modal>
    </View>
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
  headerBtn: {
    padding: spacing.xs,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxl,
  },
  groupHeaderBox: {
    paddingTop: spacing.md,
  },
  groupCard: {
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    alignItems: 'center',
  },
  groupActionsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    width: '100%',
  },
  membersSectionTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  roleBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: spacing.xs,
  },
  removeBtn: {
    padding: spacing.xs,
  },
  modalContainer: {
    flex: 1,
  },
  qrModalContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
});
