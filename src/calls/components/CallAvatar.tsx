import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { AppAvatar } from '../../components/common/AppAvatar';
import { colors } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface CallAvatarProps {
  name: string;
  uri?: string;
  size?: number;
  pulsing?: boolean;
}

export const CallAvatar: React.FC<CallAvatarProps> = ({
  name,
  uri,
  size = 110,
  pulsing = false,
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(0.4)).current;

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    if (pulsing) {
      const pulseLoop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(pulseAnim, {
              toValue: 1.22,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.timing(opacityAnim, {
              toValue: 0.1,
              duration: 1000,
              useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
              toValue: 0.4,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
        ])
      );
      pulseLoop.start();
      return () => pulseLoop.stop();
    } else {
      pulseAnim.setValue(1);
      opacityAnim.setValue(0);
    }
  }, [pulsing]);

  const outerSize = size + 36;
  const innerSize = size + 16;

  return (
    <View style={[styles.container, { width: outerSize, height: outerSize }]}>
      {pulsing && (
        <Animated.View
          style={[
            styles.pulseRing,
            {
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
              backgroundColor: themeColors.primary,
              opacity: opacityAnim,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
      )}

      <AppAvatar name={name} uri={uri} size={size} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
  },
});
