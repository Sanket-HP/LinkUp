import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { AppText } from './AppText';
import { AppButton } from './AppButton';
import { Icon, IconName } from './Icon';
import { colors, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { BRAND_ASSETS } from '../../constants/assets';

interface EmptyStateProps {
  icon?: IconName;
  useBrandLogo?: boolean;
  title: string;
  description: string;
  actionTitle?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'nearby',
  useBrandLogo = false,
  title,
  description,
  actionTitle,
  onAction,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: themeColors.surfaceVariant }]}>
        {useBrandLogo ? (
          <Image source={BRAND_ASSETS.smallAppMark} style={styles.brandLogo} resizeMode="contain" />
        ) : (
          <Icon name={icon} size={36} color={themeColors.primary} />
        )}
      </View>

      <AppText variant="lg" weight="bold" align="center" style={styles.title}>
        {title}
      </AppText>
      <AppText variant="sm" colorKey="textSecondary" align="center" style={styles.description}>
        {description}
      </AppText>

      {actionTitle && onAction && (
        <AppButton
          title={actionTitle}
          onPress={onAction}
          variant="primary"
          size="sm"
          style={styles.button}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    minHeight: 250,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  brandLogo: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  title: {
    marginBottom: spacing.xs,
  },
  description: {
    marginBottom: spacing.lg,
    maxWidth: 280,
  },
  button: {
    minWidth: 140,
  },
});
