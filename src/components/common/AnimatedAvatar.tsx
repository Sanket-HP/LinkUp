import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { AvatarDefinition, getAvatarById } from '../../constants/avatarRegistry';
import { Icon } from './Icon';

interface AnimatedAvatarProps {
  avatarId?: string;
  size?: number;
  showBadge?: boolean;
  badgeStatus?: 'online' | 'offline' | 'nearby' | 'connected';
  style?: any;
}

export const AnimatedAvatar: React.FC<AnimatedAvatarProps> = ({
  avatarId = 'cyber-core',
  size = 64,
  showBadge = false,
  badgeStatus = 'online',
  style,
}) => {
  const avatarDef: AvatarDefinition = getAvatarById(avatarId);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Idle pulse animation loop
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
      ])
    );

    const rotateLoop = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 12000,
        useNativeDriver: true,
      })
    );

    pulseLoop.start();
    rotateLoop.start();

    return () => {
      pulseLoop.stop();
      rotateLoop.stop();
    };
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const innerSize = Math.round(size * 0.72);
  const iconSize = Math.round(size * 0.38);
  const badgeSize = Math.max(Math.round(size * 0.24), 10);

  const getBadgeColor = () => {
    switch (badgeStatus) {
      case 'online':
      case 'connected':
        return '#10B981';
      case 'nearby':
        return '#3B82F6';
      case 'offline':
      default:
        return '#94A3B8';
    }
  };

  return (
    <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
      {/* Animated Outer Pulse Ring */}
      <Animated.View
        style={[
          styles.outerRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: avatarDef.primaryColor,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />

      {/* Rotating Accent Ring */}
      <Animated.View
        style={[
          styles.accentRing,
          {
            width: size - 4,
            height: size - 4,
            borderRadius: (size - 4) / 2,
            borderTopColor: avatarDef.accentColor,
            borderRightColor: 'transparent',
            borderBottomColor: avatarDef.primaryColor,
            borderLeftColor: 'transparent',
            transform: [{ rotate: spin }],
          },
        ]}
      />

      {/* Inner Avatar Base Container */}
      <View
        style={[
          styles.innerBase,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            backgroundColor: avatarDef.secondaryColor,
          },
        ]}
      >
        <Icon name={avatarDef.iconName as any} size={iconSize} color={avatarDef.accentColor} />
      </View>

      {/* Status Badge */}
      {showBadge && (
        <View
          style={[
            styles.badge,
            {
              width: badgeSize,
              height: badgeSize,
              borderRadius: badgeSize / 2,
              backgroundColor: getBadgeColor(),
              bottom: 0,
              right: 0,
            },
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  outerRing: {
    position: 'absolute',
    borderWidth: 1.5,
    opacity: 0.5,
  },
  accentRing: {
    position: 'absolute',
    borderWidth: 2,
  },
  innerBase: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  badge: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
