import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppInput } from '../../components/common/AppInput';
import { AppButton } from '../../components/common/AppButton';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { AvatarSelectorModal } from '../../components/common/AvatarSelectorModal';
import { colors, radius, spacing } from '../../theme';
import { useGroupStore } from '../../store/groupStore';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateGroup'>;

export const CreateGroupScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const createGroup = useGroupStore((s) => s.createGroup);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState('cyber-core');
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Group Name is required.');
      return;
    }

    setLoading(true);
    triggerHaptic('medium');
    try {
      const group = await createGroup(name.trim(), description.trim(), avatar, isPrivate);
      Alert.alert('Group Created', `Group "${group.name}" created with 0 artificial member limits ✓`, [
        {
          text: 'Open Group',
          onPress: () => navigation.replace('GroupProfile', { groupId: group.groupId }),
        },
      ]);
    } catch (err) {
      Alert.alert('Error', 'Failed to create group.');
    } finally {
      setLoading(false);
    }
  };

  const topPadding = Math.max(insets.top, 16);
  const contentWidth = Math.min(width * 0.92, 480);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Create LinkUp Group
        </AppText>
        <TouchableOpacity onPress={handleCreate} disabled={loading} accessibilityLabel="Create group">
          <AppText variant="sm" weight="bold" colorKey="primary">
            Create
          </AppText>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { width: contentWidth, alignSelf: 'center' }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Group Avatar Header */}
        <View style={[styles.avatarHeaderCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setShowAvatarPicker(true)}
            style={styles.avatarWrapper}
            accessibilityLabel="Select group avatar"
          >
            <AppAvatar name={name || 'Group'} uri={avatar} size={96} />
            <View style={[styles.editBadge, { backgroundColor: themeColors.primary }]}>
              <Icon name="edit" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <AppText variant="xs" colorKey="textMuted" style={{ marginTop: spacing.sm }}>
            Group Avatar (Animated)
          </AppText>
        </View>

        {/* Inputs Form */}
        <View style={[styles.formCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppInput
            label="Group Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Mesh Leaders, Tech Team"
            leftIcon={<Icon name="user" size={16} color={themeColors.textMuted} />}
          />

          <AppInput
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Group description or purpose..."
            multiline
            numberOfLines={3}
            leftIcon={<Icon name="edit" size={16} color={themeColors.textMuted} />}
          />

          {/* Privacy Toggle */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsPrivate(!isPrivate)}
            style={styles.privacyRow}
          >
            <View style={{ flex: 1 }}>
              <AppText variant="sm" weight="bold">
                Private / Invite-Only Group
              </AppText>
              <AppText variant="xs" colorKey="textMuted">
                {isPrivate ? 'Only members with QR/Direct invite can join' : 'Discoverable to nearby LinkUp nodes'}
              </AppText>
            </View>
            <View style={[styles.toggleSwitch, { backgroundColor: isPrivate ? themeColors.primary : themeColors.surfaceVariant }]}>
              <View style={[styles.toggleKnob, isPrivate && { alignSelf: 'flex-end' }]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Capacity Notice */}
        <View style={styles.capacityNotice}>
          <Icon name="shield" size={16} color="#10B981" style={{ marginRight: 6 }} />
          <AppText variant="xs" weight="medium" style={{ color: '#10B981', flex: 1 }}>
            Unlimited Capacity: No artificial application-level member limit enforced.
          </AppText>
        </View>

        <AppButton
          title="Create Group"
          onPress={handleCreate}
          loading={loading}
          size="lg"
          fullWidth
          style={{ marginTop: spacing.lg, marginBottom: spacing.xxl }}
          accessibilityLabel="Create Group"
        />
      </ScrollView>

      {/* Avatar Modal */}
      <AvatarSelectorModal
        visible={showAvatarPicker}
        selectedAvatarId={avatar}
        onSelectAvatar={(id) => {
          setAvatar(id);
          setShowAvatarPicker(false);
        }}
        onClose={() => setShowAvatarPicker(false)}
      />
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
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    paddingVertical: spacing.md,
  },
  avatarHeaderCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarWrapper: {
    position: 'relative',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  formCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.15)',
  },
  toggleSwitch: {
    width: 44,
    height: 24,
    borderRadius: 12,
    padding: 2,
    justifyContent: 'center',
  },
  toggleKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  capacityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
});
