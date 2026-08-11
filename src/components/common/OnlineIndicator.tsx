import React from 'react';
import { View, StyleSheet } from 'react-native';
import { ConnectionStatus } from '../../models/types';
import { colors } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface OnlineIndicatorProps {
  status: ConnectionStatus;
  size?: number;
}

export const OnlineIndicator: React.FC<OnlineIndicatorProps> = ({ status, size = 12 }) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const getColor = () => {
    switch (status) {
      case 'connected':
        return themeColors.online;
      case 'connecting':
        return themeColors.connecting;
      case 'nearby':
        return themeColors.primary;
      case 'disconnected':
      default:
        return themeColors.offline;
    }
  };

  return (
    <View
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: getColor(),
          borderColor: themeColors.surface,
          borderWidth: size > 14 ? 2 : 1.5,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
  },
});
