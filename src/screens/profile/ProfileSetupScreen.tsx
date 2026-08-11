import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppInput } from '../../components/common/AppInput';
import { AppButton } from '../../components/common/AppButton';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useUserStore } from '../../store/userStore';
import { useAppStore } from '../../store/appStore';
import { BRAND_ASSETS } from '../../constants/assets';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSetup'>;

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
];

export const ProfileSetupScreen: React.FC<Props> = ({ navigation }) => {
  const { user, setProfile, loadIdentity } = useUserStore();
  const setSetupCompleted = useAppStore((s) => s.setSetupCompleted);

  const [name, setName] = useState('Sanket');
  const [username, setUsername] = useState('@sanket');
  const [bio, setBio] = useState('Building the future.');
  const [avatar, setAvatar] = useState(AVATAR_PRESETS[0]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; username?: string }>({});

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    loadIdentity();
  }, []);

  useEffect(() => {
    if (user) {
      if (user.name) setName(user.name);
      if (user.username) setUsername(user.username);
      if (user.bio) setBio(user.bio);
      if (user.avatar) setAvatar(user.avatar);
    }
  }, [user]);

  const handleContinue = async () => {
    const newErrors: { name?: string; username?: string } = {};

    if (!name.trim()) {
      newErrors.name = 'Display name is required';
    }
    if (!username.trim()) {
      newErrors.username = 'Username is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      await setProfile(name.trim(), username.trim(), bio.trim(), avatar);
      await setSetupCompleted(true);
      navigation.replace('Main');
    } catch (err) {
      Alert.alert('Error', 'Failed to save profile locally.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: themeColors.background }]}
      contentContainerStyle={styles.contentContainer}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.brandHeader}>
        <Image source={BRAND_ASSETS.smallAppMark} style={styles.brandLogo} resizeMode="contain" />
        <AppText variant="sm" weight="bold" colorKey="primary" style={{ marginLeft: spacing.xs }}>
          LinkUp Identity
        </AppText>
      </View>

      <AppText variant="xxl" weight="bold" style={styles.title}>
        Create Profile
      </AppText>
      <AppText variant="sm" colorKey="textSecondary" style={styles.subtitle}>
        Your identity will be broadcasted to nearby LinkUp peers.
      </AppText>

      {/* Avatar Picker Section */}
      <View style={styles.avatarSection}>
        <AppAvatar name={name || 'User'} uri={avatar} size={90} />
        <View style={styles.presetRow}>
          {AVATAR_PRESETS.map((presetUri, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => setAvatar(presetUri)}
              style={[
                styles.presetItem,
                avatar === presetUri && { borderColor: themeColors.primary, borderWidth: 2 },
              ]}
            >
              <AppAvatar name="P" uri={presetUri} size={38} />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Auto-generated ID Info */}
      <View style={[styles.idCard, { backgroundColor: themeColors.surfaceVariant }]}>
        <Icon name="shield" size={16} color={themeColors.primary} style={styles.idIcon} />
        <View style={{ flex: 1 }}>
          <AppText variant="xs" colorKey="textMuted">
            Local Peer Node Identifier
          </AppText>
          <AppText variant="xs" weight="semiBold" colorKey="textSecondary" numberOfLines={1}>
            {user?.id || 'usr_auto_generated_uuid'}
          </AppText>
        </View>
      </View>

      {/* Fields */}
      <AppInput
        label="Display Name"
        placeholder="e.g. Sanket"
        value={name}
        onChangeText={(val) => {
          setName(val);
          if (errors.name) setErrors({ ...errors, name: undefined });
        }}
        error={errors.name}
        leftIcon={<Icon name="user" size={16} color={themeColors.textMuted} />}
      />

      <AppInput
        label="Username"
        placeholder="e.g. @sanket"
        value={username}
        onChangeText={(val) => {
          setUsername(val);
          if (errors.username) setErrors({ ...errors, username: undefined });
        }}
        error={errors.username}
        leftIcon={<Icon name="nearby" size={16} color={themeColors.textMuted} />}
      />

      <AppInput
        label="Short Bio"
        placeholder="Building the future."
        value={bio}
        onChangeText={setBio}
        multiline
        numberOfLines={3}
        leftIcon={<Icon name="edit" size={16} color={themeColors.textMuted} />}
      />

      <AppButton
        title="Continue"
        onPress={handleContinue}
        loading={loading}
        size="lg"
        fullWidth
        style={styles.continueBtn}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.xl,
    paddingTop: spacing.xl,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  brandLogo: {
    width: 24,
    height: 24,
    borderRadius: 6,
  },
  title: {
    marginBottom: spacing.xxs,
  },
  subtitle: {
    marginBottom: spacing.xl,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  presetItem: {
    borderRadius: 20,
    marginHorizontal: spacing.xs,
    padding: 2,
  },
  idCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  idIcon: {
    marginRight: spacing.sm,
  },
  continueBtn: {
    marginTop: spacing.md,
  },
});
