import React from 'react';
import { View, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from '../common/AppText';
import { Icon, IconName } from '../common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface SettingsItemProps {
  icon: IconName;
  title: string;
  subtitle?: string;
  value?: string;
  onPress: () => void;
  destructive?: boolean;
  style?: ViewStyle;
}

export const SettingsItem: React.FC<SettingsItemProps> = ({
  icon,
  title,
  subtitle,
  value,
  onPress,
  destructive = false,
  style,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      style={[
        styles.container,
        { backgroundColor: themeColors.card, borderBottomColor: themeColors.borderLight },
        style,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: destructive
              ? themeColors.errorLight
              : themeColors.surfaceVariant,
          },
        ]}
      >
        <Icon
          name={icon}
          size={18}
          color={destructive ? themeColors.error : themeColors.primary}
        />
      </View>

      <View style={styles.textContainer}>
        <AppText
          variant="md"
          weight="medium"
          colorKey={destructive ? 'error' : 'text'}
        >
          {title}
        </AppText>
        {subtitle && (
          <AppText variant="xs" colorKey="textMuted" style={styles.subtitle}>
            {subtitle}
          </AppText>
        )}
      </View>

      {value && (
        <AppText variant="sm" colorKey="textSecondary" style={styles.valueText}>
          {value}
        </AppText>
      )}

      <Icon name="chevron-right" size={16} color={themeColors.textMuted} />
    </TouchableOpacity>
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
  },
  subtitle: {
    marginTop: spacing.xxs,
  },
  valueText: {
    marginRight: spacing.xs,
  },
});
