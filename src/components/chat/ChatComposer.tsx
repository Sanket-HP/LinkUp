import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../common/Icon';
import { colors, radius, spacing, typography } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

interface ChatComposerProps {
  onSend: (text: string) => void;
  onOpenAttachmentSheet?: () => void;
  onOpenVoiceRecorder?: () => void;
  disabled?: boolean;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  onSend,
  onOpenAttachmentSheet,
  onOpenVoiceRecorder,
  disabled = false,
}) => {
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const bottomPadding = Math.max(insets.bottom, spacing.sm);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    triggerHaptic('light');
    onSend(trimmed);
    setText('');
  };

  const handleAttachmentPress = () => {
    triggerHaptic('light');
    if (onOpenAttachmentSheet) {
      onOpenAttachmentSheet();
    }
  };

  const handleVoicePress = () => {
    triggerHaptic('light');
    if (onOpenVoiceRecorder) {
      onOpenVoiceRecorder();
    } else if (onOpenAttachmentSheet) {
      onOpenAttachmentSheet();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.surface, borderTopColor: themeColors.border, paddingBottom: bottomPadding }]}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handleAttachmentPress}
        accessibilityLabel="Add attachment"
        accessibilityRole="button"
        style={[styles.iconBtn, { backgroundColor: themeColors.surfaceVariant }]}
      >
        <Icon name="plus" size={18} color={themeColors.primary} />
      </TouchableOpacity>

      <View style={[styles.inputContainer, { backgroundColor: themeColors.surfaceVariant }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Message nearby..."
          placeholderTextColor={themeColors.textMuted}
          multiline
          maxLength={1000}
          style={[
            styles.input,
            {
              color: themeColors.text,
              fontSize: typography.fontSize.md,
            },
          ]}
        />
      </View>

      {text.trim().length > 0 ? (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleSend}
          disabled={disabled}
          accessibilityLabel="Send message"
          accessibilityRole="button"
          style={[styles.sendBtn, { backgroundColor: themeColors.primary }]}
        >
          <Icon name="send" size={16} color={isDark ? themeColors.textOnPrimary : '#FFFFFF'} />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleVoicePress}
          accessibilityLabel="Record voice note"
          accessibilityRole="button"
          style={[styles.iconBtn, { backgroundColor: themeColors.surfaceVariant }]}
        >
          <Icon name="mic" size={18} color={themeColors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputContainer: {
    flex: 1,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.xs,
    maxHeight: 100,
    minHeight: 38,
    justifyContent: 'center',
  },
  input: {
    paddingVertical: spacing.xs,
    paddingHorizontal: 0,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
