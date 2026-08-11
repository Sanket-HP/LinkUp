import React, { useRef } from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  View,
  Animated,
} from 'react-native';
import { AppText } from './AppText';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';
import { scalePress, scaleRelease } from '../../utils/animations';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: ViewStyle;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  style,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled || loading) return;
    scalePress(scaleAnim, 0.97).start();
  };

  const handlePressOut = () => {
    if (disabled || loading) return;
    scaleRelease(scaleAnim).start();
  };

  const handlePress = () => {
    if (disabled || loading) return;
    triggerHaptic('light');
    onPress();
  };

  const getContainerStyle = (): ViewStyle => {
    let base: ViewStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.md,
      minHeight: size === 'sm' ? 36 : size === 'lg' ? 52 : 44,
    };

    if (fullWidth) {
      base.width = '100%';
    }

    switch (size) {
      case 'sm':
        base.paddingVertical = spacing.xs;
        base.paddingHorizontal = spacing.md;
        break;
      case 'lg':
        base.paddingVertical = spacing.md;
        base.paddingHorizontal = spacing.xl;
        break;
      case 'md':
      default:
        base.paddingVertical = spacing.sm;
        base.paddingHorizontal = spacing.lg;
        break;
    }

    switch (variant) {
      case 'secondary':
        base.backgroundColor = themeColors.surfaceVariant;
        break;
      case 'outline':
        base.backgroundColor = 'transparent';
        base.borderWidth = 1.5;
        base.borderColor = themeColors.border;
        break;
      case 'ghost':
        base.backgroundColor = 'transparent';
        break;
      case 'danger':
        base.backgroundColor = themeColors.error;
        break;
      case 'primary':
      default:
        base.backgroundColor = themeColors.primary;
        break;
    }

    if (disabled || loading) {
      base.opacity = 0.5;
    }

    return base;
  };

  const getTextColor = (): string => {
    switch (variant) {
      case 'secondary':
        return themeColors.text;
      case 'outline':
      case 'ghost':
        return themeColors.primary;
      case 'danger':
      case 'primary':
      default:
        return isDark ? themeColors.textOnPrimary : '#FFFFFF';
    }
  };

  const getTextVariant = () => {
    switch (size) {
      case 'sm':
        return 'sm' as const;
      case 'lg':
        return 'lg' as const;
      case 'md':
      default:
        return 'md' as const;
    }
  };

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, fullWidth && { width: '100%' }]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: disabled || loading }}
        style={[getContainerStyle(), style]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={getTextColor()} />
        ) : (
          <View style={styles.contentRow}>
            {leftIcon && <View style={styles.iconMarginRight}>{leftIcon}</View>}
            <AppText
              variant={getTextVariant()}
              weight="semiBold"
              color={getTextColor()}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {title}
            </AppText>
            {rightIcon && <View style={styles.iconMarginLeft}>{rightIcon}</View>}
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 1,
  },
  iconMarginRight: {
    marginRight: spacing.xs,
  },
  iconMarginLeft: {
    marginLeft: spacing.xs,
  },
});
