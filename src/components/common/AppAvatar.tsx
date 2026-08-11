import React, { useState } from 'react';
import { View, Image, StyleSheet, ViewStyle } from 'react-native';
import { AppText } from './AppText';
import { OnlineIndicator } from './OnlineIndicator';
import { ConnectionStatus } from '../../models/types';
import { colors, radius } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

import { AnimatedAvatar } from './AnimatedAvatar';
import { AVATAR_REGISTRY } from '../../constants/avatarRegistry';

interface AppAvatarProps {
  uri?: string;
  name: string;
  size?: number;
  status?: ConnectionStatus;
  style?: ViewStyle;
}

export const AppAvatar: React.FC<AppAvatarProps> = ({
  uri,
  name,
  size = 48,
  status,
  style,
}) => {
  const [imageError, setImageError] = useState(false);
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  // Check if uri matches a registered animated avatar ID
  const cleanId = uri?.replace(/^avatar:/, '');
  const isAnimatedAvatar = cleanId && AVATAR_REGISTRY.some((a) => a.id === cleanId);

  if (isAnimatedAvatar && cleanId) {
    return (
      <AnimatedAvatar
        avatarId={cleanId}
        size={size}
        showBadge={!!status}
        badgeStatus={status as any}
        style={style}
      />
    );
  }

  const getInitials = (n: string) => {
    if (!n) return 'LU';
    const parts = n.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  };

  const fontSize = size * 0.4;
  const indicatorSize = Math.max(10, Math.floor(size * 0.26));

  return (
    <View style={[{ width: size, height: size, position: 'relative' }, style]}>
      {uri && uri.startsWith('http') && !imageError ? (
        <Image
          source={{ uri }}
          onError={() => setImageError(true)}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: themeColors.surfaceVariant,
          }}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: themeColors.primaryContainer,
            },
          ]}
        >
          <AppText
            style={{ fontSize, fontWeight: '700' }}
            colorKey="primary"
          >
            {getInitials(name)}
          </AppText>
        </View>
      )}

      {status && <OnlineIndicator status={status} size={indicatorSize} />}
    </View>
  );
};

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
