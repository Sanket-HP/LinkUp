import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppInput } from '../../components/common/AppInput';
import { AppButton } from '../../components/common/AppButton';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import identityService from '../../services/IdentityService';
import contactService from '../services/ContactService';
import { LinkUpProfile } from '../models/LinkUpContact';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface EditProfileScreenProps {
  onClose: () => void;
}

export const EditProfileScreen: React.FC<EditProfileScreenProps> = ({ onClose }) => {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | undefined>();
  const [isSaved, setIsSaved] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    const loadProfile = async () => {
      const { user, identity } = await identityService.getOrInitializeIdentity();
      setDisplayName(user.displayName || user.name);
      setUsername(user.username || '');
      setBio(user.bio || '');
      setAvatarUri(user.avatar);
    };
    loadProfile();
  }, []);

  const handleSave = async () => {
    const { user, identity } = await identityService.getOrInitializeIdentity();
    const updatedProfile: LinkUpProfile = {
      userId: user.id,
      deviceId: identity.id,
      displayName: displayName.trim(),
      username: username.trim().startsWith('@') ? username.trim() : `@${username.trim()}`,
      avatarUri,
      bio: bio.trim(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await contactService.updateProfile(updatedProfile);
    setIsSaved(true);
    setTimeout(() => {
      onClose();
    }, 1000);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Edit Profile
        </AppText>
        <TouchableOpacity onPress={handleSave}>
          <AppText variant="sm" weight="bold" colorKey="primary">
            Save
          </AppText>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Avatar Selector */}
        <View style={styles.avatarSection}>
          <AppAvatar name={displayName || 'User'} uri={avatarUri} size={90} />
          <TouchableOpacity style={styles.changePhotoBtn}>
            <Icon name="camera" size={16} color="#FFFFFF" />
            <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', marginLeft: 4 }}>
              Change Photo
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Inputs */}
        <AppInput
          label="DISPLAY NAME"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Enter display name"
          style={{ marginTop: spacing.lg }}
        />

        <AppInput
          label="USERNAME"
          value={username}
          onChangeText={setUsername}
          placeholder="@username"
          style={{ marginTop: spacing.md }}
        />

        <AppInput
          label="BIO / ABOUT"
          value={bio}
          onChangeText={setBio}
          placeholder="Connected nearby via LinkUp offline P2P"
          multiline
          numberOfLines={3}
          style={{ marginTop: spacing.md }}
        />

        {isSaved && (
          <View style={styles.savedBanner}>
            <AppText variant="sm" weight="bold" style={{ color: '#10B981' }}>
              ✓ Profile Saved Successfully!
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
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  changePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: '#3B82F6',
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  savedBanner: {
    marginTop: spacing.xl,
    padding: spacing.md,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: radius.md,
    alignItems: 'center',
  },
});
