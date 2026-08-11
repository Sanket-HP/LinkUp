import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';

export type IconName =
  | 'home'
  | 'nearby'
  | 'messages'
  | 'contacts'
  | 'notifications'
  | 'settings'
  | 'search'
  | 'back'
  | 'send'
  | 'plus'
  | 'mic'
  | 'refresh'
  | 'check'
  | 'double-check'
  | 'clock'
  | 'alert'
  | 'lock'
  | 'shield'
  | 'user'
  | 'edit'
  | 'storage'
  | 'info'
  | 'chevron-right'
  | 'moon'
  | 'sun'
  | 'pin'
  | 'trash'
  | 'camera'
  | 'wifi'
  | 'signal'
  | 'attachment'
  | 'close'
  | 'volume-2';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

export const Icon: React.FC<IconProps> = ({ name, size = 20, color = '#0F172A', style }) => {
  const renderIconContent = () => {
    const strokeWidth = Math.max(1.8, size / 11);
    const half = size / 2;

    switch (name) {
      case 'home':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Roof */}
            <View
              style={{
                width: size * 0.7,
                height: size * 0.7,
                borderTopWidth: strokeWidth,
                borderLeftWidth: strokeWidth,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                position: 'absolute',
                top: size * 0.1,
              }}
            />
            {/* House Body */}
            <View
              style={{
                width: size * 0.52,
                height: size * 0.42,
                borderWidth: strokeWidth,
                borderColor: color,
                borderTopWidth: 0,
                position: 'absolute',
                bottom: size * 0.12,
              }}
            />
          </View>
        );

      case 'nearby':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Outer Ring */}
            <View
              style={{
                width: size * 0.85,
                height: size * 0.85,
                borderRadius: (size * 0.85) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                opacity: 0.4,
                position: 'absolute',
              }}
            />
            {/* Inner Ring */}
            <View
              style={{
                width: size * 0.52,
                height: size * 0.52,
                borderRadius: (size * 0.52) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
              }}
            />
            {/* Center Dot */}
            <View
              style={{
                width: size * 0.22,
                height: size * 0.22,
                borderRadius: (size * 0.22) / 2,
                backgroundColor: color,
              }}
            />
          </View>
        );

      case 'messages':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Chat Bubble Box */}
            <View
              style={{
                width: size * 0.82,
                height: size * 0.62,
                borderRadius: size * 0.18,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                top: size * 0.12,
              }}
            />
            {/* Tail */}
            <View
              style={{
                width: size * 0.24,
                height: size * 0.24,
                borderRightWidth: strokeWidth,
                borderBottomWidth: strokeWidth,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                position: 'absolute',
                bottom: size * 0.1,
                left: size * 0.22,
                backgroundColor: 'transparent',
              }}
            />
          </View>
        );

      case 'contacts':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* User 1 Head */}
            <View
              style={{
                width: size * 0.28,
                height: size * 0.28,
                borderRadius: (size * 0.28) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                top: size * 0.1,
                left: size * 0.22,
              }}
            />
            {/* User 1 Body */}
            <View
              style={{
                width: size * 0.42,
                height: size * 0.32,
                borderTopLeftRadius: size * 0.2,
                borderTopRightRadius: size * 0.2,
                borderWidth: strokeWidth,
                borderColor: color,
                borderBottomWidth: 0,
                position: 'absolute',
                bottom: size * 0.1,
                left: size * 0.15,
              }}
            />
            {/* User 2 Head */}
            <View
              style={{
                width: size * 0.22,
                height: size * 0.22,
                borderRadius: (size * 0.22) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                top: size * 0.18,
                right: size * 0.18,
              }}
            />
            {/* User 2 Body */}
            <View
              style={{
                width: size * 0.32,
                height: size * 0.26,
                borderTopLeftRadius: size * 0.16,
                borderTopRightRadius: size * 0.16,
                borderWidth: strokeWidth,
                borderColor: color,
                borderBottomWidth: 0,
                position: 'absolute',
                bottom: size * 0.1,
                right: size * 0.12,
              }}
            />
          </View>
        );

      case 'notifications':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Bell Dome */}
            <View
              style={{
                width: size * 0.62,
                height: size * 0.52,
                borderTopLeftRadius: size * 0.3,
                borderTopRightRadius: size * 0.3,
                borderWidth: strokeWidth,
                borderColor: color,
                borderBottomWidth: 0,
                position: 'absolute',
                top: size * 0.16,
              }}
            />
            {/* Bell Rim */}
            <View
              style={{
                width: size * 0.78,
                height: strokeWidth,
                backgroundColor: color,
                position: 'absolute',
                top: size * 0.66,
              }}
            />
            {/* Bell Clapper Dot */}
            <View
              style={{
                width: size * 0.22,
                height: size * 0.22,
                borderRadius: (size * 0.22) / 2,
                backgroundColor: color,
                position: 'absolute',
                bottom: size * 0.04,
              }}
            />
          </View>
        );

      case 'settings':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Gear Circle Body */}
            <View
              style={{
                width: size * 0.7,
                height: size * 0.7,
                borderRadius: (size * 0.7) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
              }}
            />
            {/* Center Hole */}
            <View
              style={{
                width: size * 0.24,
                height: size * 0.24,
                borderRadius: (size * 0.24) / 2,
                backgroundColor: color,
              }}
            />
            {/* Teeth Marks */}
            <View
              style={{
                width: size * 0.88,
                height: strokeWidth * 1.5,
                backgroundColor: color,
                position: 'absolute',
              }}
            />
            <View
              style={{
                width: size * 0.88,
                height: strokeWidth * 1.5,
                backgroundColor: color,
                position: 'absolute',
                transform: [{ rotate: '90deg' }],
              }}
            />
            <View
              style={{
                width: size * 0.88,
                height: strokeWidth * 1.5,
                backgroundColor: color,
                position: 'absolute',
                transform: [{ rotate: '45deg' }],
              }}
            />
            <View
              style={{
                width: size * 0.88,
                height: strokeWidth * 1.5,
                backgroundColor: color,
                position: 'absolute',
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );

      case 'search':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Lens Circle */}
            <View
              style={{
                width: size * 0.58,
                height: size * 0.58,
                borderRadius: (size * 0.58) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                top: size * 0.08,
                left: size * 0.08,
              }}
            />
            {/* Handle Line */}
            <View
              style={{
                width: size * 0.36,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                bottom: size * 0.2,
                right: size * 0.06,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );

      case 'back':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Left Chevron Wing */}
            <View
              style={{
                width: size * 0.38,
                height: size * 0.38,
                borderLeftWidth: strokeWidth * 1.2,
                borderBottomWidth: strokeWidth * 1.2,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                position: 'absolute',
                left: size * 0.24,
              }}
            />
            {/* Horizontal Line */}
            <View
              style={{
                width: size * 0.55,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                left: size * 0.24,
              }}
            />
          </View>
        );

      case 'plus':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.65,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
              }}
            />
            <View
              style={{
                width: strokeWidth * 1.2,
                height: size * 0.65,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
              }}
            />
          </View>
        );

      case 'camera':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Top Flash Bump */}
            <View
              style={{
                width: size * 0.28,
                height: size * 0.12,
                backgroundColor: color,
                borderTopLeftRadius: 2,
                borderTopRightRadius: 2,
                position: 'absolute',
                top: size * 0.14,
              }}
            />
            {/* Camera Body */}
            <View
              style={{
                width: size * 0.78,
                height: size * 0.52,
                borderRadius: size * 0.1,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                bottom: size * 0.16,
              }}
            />
            {/* Lens Circle */}
            <View
              style={{
                width: size * 0.28,
                height: size * 0.28,
                borderRadius: (size * 0.28) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                bottom: size * 0.28,
              }}
            />
          </View>
        );

      case 'lock':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Shackle Loop */}
            <View
              style={{
                width: size * 0.42,
                height: size * 0.42,
                borderTopLeftRadius: size * 0.22,
                borderTopRightRadius: size * 0.22,
                borderWidth: strokeWidth,
                borderColor: color,
                borderBottomWidth: 0,
                position: 'absolute',
                top: size * 0.08,
              }}
            />
            {/* Lock Body */}
            <View
              style={{
                width: size * 0.64,
                height: size * 0.46,
                borderRadius: size * 0.1,
                backgroundColor: color,
                position: 'absolute',
                bottom: size * 0.12,
              }}
            />
          </View>
        );

      case 'shield':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Shield Outline */}
            <View
              style={{
                width: size * 0.66,
                height: size * 0.76,
                borderWidth: strokeWidth,
                borderColor: color,
                borderTopLeftRadius: size * 0.1,
                borderTopRightRadius: size * 0.1,
                borderBottomLeftRadius: size * 0.35,
                borderBottomRightRadius: size * 0.35,
              }}
            />
            {/* Inner Bar */}
            <View
              style={{
                width: strokeWidth,
                height: size * 0.42,
                backgroundColor: color,
                position: 'absolute',
              }}
            />
          </View>
        );

      case 'refresh':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.66,
                height: size * 0.66,
                borderRadius: (size * 0.66) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                borderRightColor: 'transparent',
              }}
            />
            <View
              style={{
                width: size * 0.22,
                height: size * 0.22,
                borderTopWidth: strokeWidth * 1.2,
                borderRightWidth: strokeWidth * 1.2,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                position: 'absolute',
                top: size * 0.14,
                right: size * 0.18,
              }}
            />
          </View>
        );

      case 'check':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.3,
                height: size * 0.5,
                borderRightWidth: strokeWidth * 1.3,
                borderBottomWidth: strokeWidth * 1.3,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginBottom: size * 0.08,
              }}
            />
          </View>
        );

      case 'double-check':
        return (
          <View style={[styles.center, { width: size, height: size, flexDirection: 'row' }]}>
            <View
              style={{
                width: size * 0.24,
                height: size * 0.44,
                borderRightWidth: strokeWidth * 1.2,
                borderBottomWidth: strokeWidth * 1.2,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginRight: -size * 0.06,
              }}
            />
            <View
              style={{
                width: size * 0.24,
                height: size * 0.44,
                borderRightWidth: strokeWidth * 1.2,
                borderBottomWidth: strokeWidth * 1.2,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );

      case 'clock':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.78,
                height: size * 0.78,
                borderRadius: (size * 0.78) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
              }}
            />
            {/* Hour hand */}
            <View
              style={{
                width: strokeWidth,
                height: size * 0.24,
                backgroundColor: color,
                position: 'absolute',
                top: size * 0.28,
              }}
            />
            {/* Minute hand */}
            <View
              style={{
                width: size * 0.24,
                height: strokeWidth,
                backgroundColor: color,
                position: 'absolute',
                right: size * 0.28,
              }}
            />
          </View>
        );

      case 'chevron-right':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.34,
                height: size * 0.34,
                borderTopWidth: strokeWidth * 1.2,
                borderRightWidth: strokeWidth * 1.2,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginRight: size * 0.08,
              }}
            />
          </View>
        );

      case 'close':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.65,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                transform: [{ rotate: '45deg' }],
              }}
            />
            <View
              style={{
                width: size * 0.65,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );

      case 'send':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.42,
                height: size * 0.42,
                borderTopWidth: strokeWidth * 1.3,
                borderRightWidth: strokeWidth * 1.3,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
                marginLeft: -size * 0.1,
              }}
            />
            <View
              style={{
                width: size * 0.58,
                height: strokeWidth * 1.3,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
              }}
            />
          </View>
        );

      case 'mic':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Capsule */}
            <View
              style={{
                width: size * 0.32,
                height: size * 0.48,
                borderRadius: size * 0.16,
                backgroundColor: color,
                position: 'absolute',
                top: size * 0.1,
              }}
            />
            {/* Arch Holder */}
            <View
              style={{
                width: size * 0.54,
                height: size * 0.36,
                borderBottomLeftRadius: size * 0.27,
                borderBottomRightRadius: size * 0.27,
                borderWidth: strokeWidth,
                borderColor: color,
                borderTopWidth: 0,
                position: 'absolute',
                top: size * 0.28,
              }}
            />
            {/* Stand */}
            <View
              style={{
                width: strokeWidth,
                height: size * 0.18,
                backgroundColor: color,
                position: 'absolute',
                bottom: size * 0.12,
              }}
            />
          </View>
        );

      case 'user':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Head */}
            <View
              style={{
                width: size * 0.34,
                height: size * 0.34,
                borderRadius: (size * 0.34) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                top: size * 0.12,
              }}
            />
            {/* Shoulder Curve */}
            <View
              style={{
                width: size * 0.62,
                height: size * 0.32,
                borderTopLeftRadius: size * 0.31,
                borderTopRightRadius: size * 0.31,
                borderWidth: strokeWidth,
                borderColor: color,
                borderBottomWidth: 0,
                position: 'absolute',
                bottom: size * 0.12,
              }}
            />
          </View>
        );

      case 'storage':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.72,
                height: size * 0.28,
                borderRadius: size * 0.08,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                top: size * 0.16,
              }}
            />
            <View
              style={{
                width: size * 0.72,
                height: size * 0.28,
                borderRadius: size * 0.08,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
                bottom: size * 0.16,
              }}
            />
          </View>
        );

      case 'info':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.76,
                height: size * 0.76,
                borderRadius: (size * 0.76) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
              }}
            />
            <View
              style={{
                width: strokeWidth * 1.2,
                height: strokeWidth * 1.2,
                borderRadius: (strokeWidth * 1.2) / 2,
                backgroundColor: color,
                position: 'absolute',
                top: size * 0.26,
              }}
            />
            <View
              style={{
                width: strokeWidth * 1.2,
                height: size * 0.24,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                bottom: size * 0.26,
              }}
            />
          </View>
        );

      case 'pin':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.32,
                height: size * 0.38,
                borderRadius: size * 0.06,
                backgroundColor: color,
                position: 'absolute',
                top: size * 0.16,
              }}
            />
            <View
              style={{
                width: strokeWidth,
                height: size * 0.32,
                backgroundColor: color,
                position: 'absolute',
                bottom: size * 0.12,
              }}
            />
          </View>
        );

      case 'trash':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            {/* Lid Bar */}
            <View
              style={{
                width: size * 0.68,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                top: size * 0.22,
              }}
            />
            {/* Can Body */}
            <View
              style={{
                width: size * 0.52,
                height: size * 0.48,
                borderWidth: strokeWidth,
                borderColor: color,
                borderTopWidth: 0,
                borderBottomLeftRadius: size * 0.08,
                borderBottomRightRadius: size * 0.08,
                position: 'absolute',
                bottom: size * 0.16,
              }}
            />
          </View>
        );

      case 'attachment':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.36,
                height: size * 0.64,
                borderRadius: size * 0.18,
                borderWidth: strokeWidth,
                borderColor: color,
                transform: [{ rotate: '-35deg' }],
              }}
            />
          </View>
        );

      default:
        return (
          <View
            style={{
              width: size * 0.36,
              height: size * 0.36,
              borderRadius: (size * 0.36) / 2,
              backgroundColor: color,
            }}
          />
        );
    }
  };

  return <View style={[styles.container, { width: size, height: size }, style]}>{renderIconContent()}</View>;
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
});
