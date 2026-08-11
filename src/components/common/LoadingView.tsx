import React from 'react';
import { View, ActivityIndicator, StyleSheet, Image } from 'react-native';
import { AppText } from './AppText';
import { colors, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { BRAND_ASSETS } from '../../constants/assets';

interface LoadingViewProps {
  message?: string;
}

export const LoadingView: React.FC<LoadingViewProps> = ({ message = 'Loading...' }) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  return (
    <View style={styles.container}>
      <View style={[styles.brandBox, { backgroundColor: themeColors.surfaceVariant }]}>
        <Image source={BRAND_ASSETS.smallAppMark} style={styles.brandLogo} resizeMode="contain" />
      </View>
      <ActivityIndicator size="small" color={themeColors.primary} style={styles.spinner} />
      <AppText variant="sm" colorKey="textMuted" style={styles.text}>
        {message}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  brandBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  brandLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  spinner: {
    marginVertical: spacing.xs,
  },
  text: {
    marginTop: spacing.xs,
  },
});
