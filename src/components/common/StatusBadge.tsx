import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText } from './AppText';
import { ConnectionStatus } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface StatusBadgeProps {
  status: ConnectionStatus;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const getBadgeStyle = () => {
    switch (status) {
      case 'connected':
        return { bg: themeColors.successLight, text: themeColors.success, label: 'Connected' };
      case 'connecting':
        return { bg: themeColors.warningLight, text: themeColors.warning, label: 'Connecting...' };
      case 'nearby':
        return { bg: themeColors.primaryContainer, text: themeColors.primary, label: 'Nearby' };
      case 'disconnected':
      default:
        return { bg: themeColors.surfaceVariant, text: themeColors.textMuted, label: 'Offline' };
    }
  };

  const { bg, text, label } = getBadgeStyle();

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <AppText variant="xs" weight="medium" style={{ color: text }}>
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
});
