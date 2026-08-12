import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  NativeModules,
  Alert,
} from 'react-native';
import { AppText } from '../common/AppText';
import { Icon } from '../common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';
import permissionService from '../../services/PermissionService';
import linkUpFileService from '../../services/LinkUpFileService';

const { LinkUpNearbyModule, LinkUpStorageModule } = NativeModules;

interface AttachmentBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectAttachment: (attachment: {
    type: 'image' | 'file' | 'audio';
    filePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
  }) => void;
  onOpenVoiceRecorder: () => void;
}

export const AttachmentBottomSheet: React.FC<AttachmentBottomSheetProps> = ({
  visible,
  onClose,
  onSelectAttachment,
  onOpenVoiceRecorder,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const handlePickAttachment = async (type: 'image' | 'file') => {
    triggerHaptic('medium');
    onClose();
    try {
      const hasPerm = await permissionService.requestMediaPermission();
      if (!hasPerm) {
        Alert.alert('Permission Required', 'Storage/Media permission is required to select files.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Settings', onPress: () => permissionService.openSettings() },
        ]);
        return;
      }

      if (LinkUpStorageModule && LinkUpStorageModule.launchMediaPicker) {
        const result = await LinkUpStorageModule.launchMediaPicker(type);
        if (result && (result.filePath || result.uri)) {
          onSelectAttachment({
            type,
            filePath: result.filePath,
            fileName: result.fileName || `${type}_attachment`,
            fileSize: result.fileSize || 1024,
            mimeType: result.mimeType || (type === 'image' ? 'image/jpeg' : 'application/pdf'),
          });
        }
      } else {
        Alert.alert('Error', 'Native file picker module unavailable');
      }
    } catch (err: any) {
      if (err?.code !== 'PICKER_CANCELLED') {
        console.warn('[AttachmentBottomSheet] Error selecting attachment:', err);
      }
    }
  };

  const handleVoiceOption = () => {
    triggerHaptic('medium');
    onClose();
    onOpenVoiceRecorder();
  };

  const handleCameraCapture = async (type: 'camera' | 'camera_video' = 'camera') => {
    triggerHaptic('medium');
    onClose();
    try {
      const hasCam = await permissionService.requestCameraPermission();
      if (!hasCam) {
        Alert.alert('Permission Required', 'Camera permission is required to take photos or record videos.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Settings', onPress: () => permissionService.openSettings() },
        ]);
        return;
      }
      const result = await linkUpFileService.captureCameraMedia(type);
      if (result && result.filePath) {
        onSelectAttachment({
          type: type === 'camera_video' ? 'file' : 'image',
          filePath: result.filePath,
          fileName: result.fileName || 'camera_photo.jpg',
          fileSize: result.fileSize || 1024,
          mimeType: result.mimeType || 'image/jpeg',
        });
      }
    } catch (err: any) {
      if (err?.code !== 'CAMERA_CANCELLED') {
        console.warn('[AttachmentBottomSheet] Error capturing camera media:', err);
      }
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheetContainer,
            { backgroundColor: themeColors.surface, borderTopColor: themeColors.border },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handleBar, { backgroundColor: themeColors.border }]} />

          <AppText variant="md" weight="bold" style={styles.title}>
            Send P2P Attachment
          </AppText>
          <AppText variant="xs" colorKey="textMuted" style={styles.subtitle}>
            Transferred offline over high-speed LinkUp P2P Direct
          </AppText>

          <View style={styles.optionsGrid}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handlePickAttachment('image')}
              style={[styles.optionItem, { backgroundColor: themeColors.surfaceVariant }]}
            >
              <View style={[styles.iconBox, { backgroundColor: 'rgba(59, 130, 246, 0.15)' }]}>
                <Icon name="camera" size={24} color="#3B82F6" />
              </View>
              <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
                Gallery
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handleCameraCapture('camera')}
              style={[styles.optionItem, { backgroundColor: themeColors.surfaceVariant }]}
            >
              <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
                <Icon name="camera" size={24} color="#10B981" />
              </View>
              <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
                Camera
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => handlePickAttachment('file')}
              style={[styles.optionItem, { backgroundColor: themeColors.surfaceVariant }]}
            >
              <View style={[styles.iconBox, { backgroundColor: 'rgba(168, 85, 247, 0.15)' }]}>
                <Icon name="lock" size={24} color="#A855F7" />
              </View>
              <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
                Document / File
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleVoiceOption}
              style={[styles.optionItem, { backgroundColor: themeColors.surfaceVariant }]}
            >
              <View style={[styles.iconBox, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]}>
                <Icon name="mic" size={24} color="#EF4444" />
              </View>
              <AppText variant="xs" weight="semiBold" style={{ marginTop: 6 }}>
                Voice Note
              </AppText>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onClose}
            style={[styles.cancelBtn, { backgroundColor: themeColors.surfaceVariant }]}
          >
            <AppText variant="sm" weight="semiBold" colorKey="textSecondary">
              Cancel
            </AppText>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: spacing.md,
    marginTop: 2,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  optionItem: {
    width: '48%',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
});
