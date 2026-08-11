import React from 'react';
import { Text as RNText, TextProps as RNTextProps } from 'react-native';
import { typography, colors, ThemeColors } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { responsiveFontSize } from '../../utils/responsive';

interface AppTextProps extends RNTextProps {
  variant?: keyof typeof typography.fontSize;
  weight?: keyof typeof typography.fontWeight;
  color?: string;
  colorKey?: keyof ThemeColors;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  useResponsiveFont?: boolean;
}

export const AppText: React.FC<AppTextProps> = ({
  children,
  variant = 'md',
  weight = 'regular',
  color,
  colorKey = 'text',
  align = 'left',
  useResponsiveFont = true,
  style,
  ...props
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const currentColors = isDark ? colors.dark : colors.light;

  const textColor = color || (colorKey ? currentColors[colorKey] : currentColors.text);
  const rawFontSize = typography.fontSize[variant];
  const fontSize = useResponsiveFont ? responsiveFontSize(rawFontSize) : rawFontSize;

  return (
    <RNText
      style={[
        {
          fontSize,
          lineHeight: Math.round(fontSize * 1.35),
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
