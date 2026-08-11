import React from 'react';
import { TouchableOpacity, View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface AppCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'elevated' | 'outlined' | 'flat';
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  onPress,
  style,
  variant = 'elevated',
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const getStyle = (): ViewStyle => {
    const base: ViewStyle = {
      backgroundColor: themeColors.card,
      borderRadius: radius.lg,
      padding: spacing.md,
    };

    if (variant === 'outlined') {
      base.borderWidth = 1;
      base.borderColor = themeColors.border;
    } else if (variant === 'elevated') {
      Object.assign(base, shadows.sm);
    } else if (variant === 'flat') {
      base.backgroundColor = themeColors.surfaceVariant;
    }

    return base;
  };

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={[getStyle(), style]}>
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[getStyle(), style]}>{children}</View>;
};
