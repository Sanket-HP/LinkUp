import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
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
import { MyQRCodeScreen } from '../../contacts/components/MyQRCodeScreen';
import { ScanQRCodeScreen } from '../../contacts/components/ScanQRCodeScreen';
import { colors, radius, spacing } from '../../theme';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { user, setProfile } = useUserStore();

  const [name, setName] = useState(user?.name || 'Sanket');
  const [username, setUsername] = useState(user?.username || '@sanket');
  const [bio, setBio] = useState(user?.bio || 'Building the future.');
  const [avatarId, setAvatarId] = useState(user?.avatar || 'cyber-core');
  const [loading, setLoading] = useState(false);

  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showMyQR, setShowMyQR] = useState(false);
  const [showScanQR, setShowScanQR] = useState(false);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const handleSave = async () => {
    if (!name.trim() || !username.trim()) {
      Alert.alert('Validation Error', 'Display Name and Username are required.');
      return;
    }

    setLoading(true);
    triggerHaptic('medium');
    try {
      await setProfile(name.trim(), username.trim(), bio.trim(), avatarId);
      Alert.alert('Success', 'Profile updated locally.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile.');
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
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityLabel="Back button"
          accessibilityRole="button"
        >
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          My LinkUp Profile
        </AppText>
        <TouchableOpacity onPress={handleSave} disabled={loading} accessibilityLabel="Save profile">
          <AppText variant="sm" weight="bold" colorKey="primary">
            Save
          </AppText>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { width: contentWidth, alignSelf: 'center' }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card Header */}
        <View style={[styles.profileHeaderCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              triggerHaptic('light');
              setShowAvatarPicker(true);
            }}
            accessibilityLabel="Choose avatar"
            accessibilityRole="button"
            style={styles.avatarWrapper}
          >
            <AppAvatar name={name || 'User'} uri={avatarId} size={100} />
            <View style={[styles.editBadge, { backgroundColor: themeColors.primary }]}>
              <Icon name="edit" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <AppText variant="xl" weight="bold" style={{ marginTop: spacing.md }}>
            {name || 'Sanket'}
          </AppText>

          <AppText variant="sm" colorKey="primary" weight="semiBold">
            {username.startsWith('@') ? username : `@${username}`}
          </AppText>

          <TouchableOpacity
            onPress={() => setShowAvatarPicker(true)}
            style={[styles.changeAvatarChip, { backgroundColor: themeColors.surfaceVariant }]}
            accessibilityLabel="Choose avatar"
          >
            <Icon name="sun" size={14} color={themeColors.primary} style={{ marginRight: 6 }} />
            <AppText variant="xs" weight="bold" colorKey="primary">
              Choose Animated Avatar
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Quick Action Grid */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              triggerHaptic('light');
              setShowMyQR(true);
            }}
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
            accessibilityLabel="My QR"
            accessibilityRole="button"
          >
            <Icon name="lock" size={22} color={themeColors.primary} />
            <AppText variant="xs" weight="bold" style={{ marginTop: 6 }}>
              My QR
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              triggerHaptic('light');
              setShowScanQR(true);
            }}
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
            accessibilityLabel="Scan QR"
            accessibilityRole="button"
          >
            <Icon name="camera" size={22} color={themeColors.primary} />
            <AppText variant="xs" weight="bold" style={{ marginTop: 6 }}>
              Scan QR
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              triggerHaptic('light');
              navigation.navigate('Privacy');
            }}
            style={[styles.actionCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
            accessibilityLabel="Privacy"
            accessibilityRole="button"
          >
            <Icon name="shield" size={22} color={themeColors.primary} />
            <AppText variant="xs" weight="bold" style={{ marginTop: 6 }}>
              Privacy
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Input Fields */}
        <View style={[styles.inputsCard, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.sm, letterSpacing: 0.5 }}>
            PROFILE DETAILS
          </AppText>

          <AppInput
            label="Display Name"
            value={name}
            onChangeText={setName}
            placeholder="Display Name"
            leftIcon={<Icon name="user" size={16} color={themeColors.textMuted} />}
          />

          <AppInput
            label="Username"
            value={username}
            onChangeText={setUsername}
            placeholder="@username"
            leftIcon={<Icon name="nearby" size={16} color={themeColors.textMuted} />}
          />

          <AppInput
            label="Bio"
            value={bio}
            onChangeText={setBio}
            placeholder="Short Bio"
            multiline
            numberOfLines={3}
            leftIcon={<Icon name="edit" size={16} color={themeColors.textMuted} />}
          />
        </View>

        <AppButton
          title="Save Profile Changes"
          onPress={handleSave}
          loading={loading}
          size="lg"
          fullWidth
          style={{ marginTop: spacing.lg, marginBottom: spacing.xxl }}
          accessibilityLabel="Save Profile Changes"
        />
      </ScrollView>

      {/* Modals */}
      <AvatarSelectorModal
        visible={showAvatarPicker}
        selectedAvatarId={avatarId}
        onSelectAvatar={(id) => {
          setAvatarId(id);
          setShowAvatarPicker(false);
        }}
        onClose={() => setShowAvatarPicker(false)}
      />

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
  profileHeaderCard: {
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
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  changeAvatarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    marginTop: spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  actionCard: {
    width: '31%',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputsCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
});
