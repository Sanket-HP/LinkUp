import React from 'react';
import { View, Switch, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from '../common/AppText';
import { Icon, IconName } from '../common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface ToggleRowProps {
  icon?: IconName;
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
  style?: ViewStyle;
}

export const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  disabled = false,
  style,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: themeColors.card, borderBottomColor: themeColors.borderLight },
        style,
      ]}
    >
      {icon && (
        <View style={[styles.iconBox, { backgroundColor: themeColors.surfaceVariant }]}>
          <Icon name={icon} size={18} color={themeColors.primary} />
        </View>
      )}

      <View style={styles.textContainer}>
        <AppText variant="md" weight="medium">
          {title}
        </AppText>
        {subtitle && (
          <AppText variant="xs" colorKey="textMuted" style={styles.subtitle}>
            {subtitle}
          </AppText>
        )}
      </View>

      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: themeColors.border, true: themeColors.primary }}
        thumbColor={isDark ? '#FFFFFF' : '#FFFFFF'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 52,
    borderBottomWidth: 1,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  subtitle: {
    marginTop: spacing.xxs,
  },
});
