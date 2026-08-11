import React, { useRef } from 'react';
import { TouchableOpacity, View, ViewStyle, Animated } from 'react-native';
import { colors, radius, shadows, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { scalePress, scaleRelease } from '../../utils/animations';
import { triggerHaptic } from '../../utils/haptics';

interface AppCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'elevated' | 'outlined' | 'flat';
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  onPress,
  style,
  variant = 'elevated',
  accessibilityLabel,
  accessibilityHint,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (!onPress) return;
    scalePress(scaleAnim, 0.98).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
    scaleRelease(scaleAnim).start();
  };

  const handlePress = () => {
    if (!onPress) return;
    triggerHaptic('light');
    onPress();
  };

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
      <Animated.View style={[{ transform: [{ scale: scaleAnim }] }]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityHint={accessibilityHint}
          style={[getStyle(), style]}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return <View style={[getStyle(), style]}>{children}</View>;
};
