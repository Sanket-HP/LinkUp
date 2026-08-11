import React, { useEffect, useState } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import contactService from '../../contacts/services/ContactService';
import { LinkUpContact } from '../../contacts/models/LinkUpContact';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'BlockedUsers'>;

export const BlockedUsersScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [blockedUsers, setBlockedUsers] = useState<LinkUpContact[]>([]);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const reloadBlocked = async () => {
    await contactService.loadContacts();
    setBlockedUsers(contactService.getBlockedContacts());
  };

  useEffect(() => {
    reloadBlocked();
  }, []);

  const handleUnblock = async (userId: string) => {
    triggerHaptic('medium');
    await contactService.unblockContact(userId);
    await reloadBlocked();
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
          Blocked Users ({blockedUsers.length})
        </AppText>
        <View style={{ width: 32 }} />
      </View>

      <View style={styles.content}>
        <FlatList
          data={blockedUsers}
          keyExtractor={(item) => item.userId}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={[styles.userCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
              <AppAvatar name={item.profile.displayName} uri={item.profile.avatarUri} size={48} />
              <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                <AppText variant="sm" weight="bold">
                  {item.profile.displayName}
                </AppText>
                {item.profile.username && (
                  <AppText variant="xs" colorKey="textMuted">
                    @{item.profile.username}
                  </AppText>
                )}
              </View>

              <AppButton
                title="Unblock"
                onPress={() => handleUnblock(item.userId)}
                variant="outline"
                size="sm"
                accessibilityLabel="Unblock contact"
              />
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Icon name="shield" size={48} color={themeColors.textMuted} />
              <AppText variant="md" weight="bold" style={{ marginTop: spacing.md }}>
                No Blocked Users
              </AppText>
              <AppText variant="sm" colorKey="textMuted" align="center" style={{ marginTop: spacing.xs }}>
                Contacts you block will appear here. Blocked users cannot send messages or start calls with you.
              </AppText>
            </View>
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
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  content: {
    flex: 1,
  },
  listContent: {
    padding: spacing.md,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  emptyContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
});
