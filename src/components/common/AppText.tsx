import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { typography, colors, ThemeColors } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface AppTextProps extends RNTextProps {
  variant?: keyof typeof typography.fontSize;
  weight?: keyof typeof typography.fontWeight;
  color?: string;
  colorKey?: keyof ThemeColors;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

export const AppText: React.FC<AppTextProps> = ({
  children,
  variant = 'md',
  weight = 'regular',
  color,
  colorKey = 'text',
  align = 'left',
  style,
  ...props
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark'; // Or check system
  const currentColors = isDark ? colors.dark : colors.light;

  const textColor = color || (colorKey ? currentColors[colorKey] : currentColors.text);

  return (
    <RNText
      style={[
        {
          fontSize: typography.fontSize[variant],
          lineHeight: typography.lineHeight[variant],
          fontWeight: typography.fontWeight[weight],
          color: textColor,
          textAlign: align,
        },
        style,
      ]}
      {...props}
    >
      {children}
    </RNText>
  );
};
