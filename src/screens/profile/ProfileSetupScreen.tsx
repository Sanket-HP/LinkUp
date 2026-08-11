import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppInput } from '../../components/common/AppInput';
import { AppButton } from '../../components/common/AppButton';
import { AppAvatar } from '../../components/common/AppAvatar';
import { AvatarSelectorModal } from '../../components/common/AvatarSelectorModal';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useUserStore } from '../../store/userStore';
import { useAppStore } from '../../store/appStore';
import { BRAND_ASSETS } from '../../constants/assets';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'ProfileSetup'>;

export const ProfileSetupScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user, setProfile, loadIdentity } = useUserStore();
  const setSetupCompleted = useAppStore((s) => s.setSetupCompleted);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; username?: string }>({});
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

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
      triggerHaptic('medium');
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

  const topPadding = Math.max(insets.top, spacing.md);
  const bottomPadding = Math.max(insets.bottom, spacing.md);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: themeColors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.contentContainer, { paddingTop: topPadding, paddingBottom: bottomPadding }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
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
          Your public LinkUp identity can be discovered by nearby peers. Private keys and private messages are never broadcast.
        </AppText>

        {/* Avatar Picker Section */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            onPress={() => {
              triggerHaptic('light');
              setShowAvatarPicker(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Select profile avatar"
          >
            <AppAvatar name={name || 'User'} uri={avatar} size={90} />
            <View style={[styles.avatarBadge, { backgroundColor: themeColors.primary }]}>
              <Icon name="edit" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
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

      {/* Avatar Picker Modal */}
      <AvatarSelectorModal
        visible={showAvatarPicker}
        onClose={() => setShowAvatarPicker(false)}
        selectedAvatarId={avatar}
        onSelectAvatar={(selectedId) => {
          setAvatar(selectedId);
          setShowAvatarPicker(false);
        }}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: spacing.xl,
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
    marginBottom: spacing.lg,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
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
