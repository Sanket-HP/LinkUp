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
  | 'mic-off'
  | 'phone'
  | 'phone-off'
  | 'video'
  | 'video-off'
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
  | 'volume-2'
  | 'qr';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

export const Icon: React.FC<IconProps> = ({ name, size = 20, color = '#0F172A', style }) => {
  const renderIconContent = () => {
    const strokeWidth = Math.max(1.8, size / 11);

    switch (name) {
      case 'home':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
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
              }}
            />
          </View>
        );

      case 'contacts':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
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
          </View>
        );

      case 'phone':
      case 'phone-off':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.48,
                height: size * 0.68,
                borderRadius: size * 0.14,
                borderWidth: strokeWidth,
                borderColor: color,
              }}
            />
          </View>
        );

      case 'video':
      case 'video-off':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.58,
                height: size * 0.46,
                borderRadius: size * 0.1,
                borderWidth: strokeWidth,
                borderColor: color,
              }}
            />
          </View>
        );

      case 'mic':
      case 'mic-off':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.32,
                height: size * 0.48,
                borderRadius: size * 0.16,
                backgroundColor: color,
              }}
            />
          </View>
        );

      case 'notifications':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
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
            <View
              style={{
                width: size * 0.78,
                height: strokeWidth,
                backgroundColor: color,
                position: 'absolute',
                top: size * 0.66,
              }}
            />
          </View>
        );

      case 'settings':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.62,
                height: size * 0.62,
                borderRadius: (size * 0.62) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
                position: 'absolute',
              }}
            />
            <View
              style={{
                width: size * 0.22,
                height: size * 0.22,
                borderRadius: (size * 0.22) / 2,
                backgroundColor: color,
                position: 'absolute',
              }}
            />
            <View
              style={{
                width: size * 0.82,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
              }}
            />
            <View
              style={{
                width: size * 0.82,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                transform: [{ rotate: '90deg' }],
              }}
            />
            <View
              style={{
                width: size * 0.82,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                transform: [{ rotate: '45deg' }],
              }}
            />
            <View
              style={{
                width: size * 0.82,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );

      case 'search':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.52,
                height: size * 0.52,
                borderRadius: (size * 0.52) / 2,
                borderWidth: strokeWidth * 1.2,
                borderColor: color,
                position: 'absolute',
                top: size * 0.1,
                left: size * 0.1,
              }}
            />
            <View
              style={{
                width: size * 0.36,
                height: strokeWidth * 1.3,
                backgroundColor: color,
                borderRadius: strokeWidth,
                position: 'absolute',
                bottom: size * 0.18,
                right: size * 0.1,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );

      case 'back':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.38,
                height: size * 0.38,
                borderLeftWidth: strokeWidth * 1.2,
                borderBottomWidth: strokeWidth * 1.2,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );

      case 'plus':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View style={{ width: size * 0.65, height: strokeWidth * 1.2, backgroundColor: color }} />
            <View style={{ width: strokeWidth * 1.2, height: size * 0.65, backgroundColor: color, position: 'absolute' }} />
          </View>
        );

      case 'camera':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.78,
                height: size * 0.52,
                borderRadius: size * 0.1,
                borderWidth: strokeWidth,
                borderColor: color,
              }}
            />
          </View>
        );

      case 'lock':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.64,
                height: size * 0.46,
                borderRadius: size * 0.1,
                backgroundColor: color,
              }}
            />
          </View>
        );

      case 'shield':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.66,
                height: size * 0.76,
                borderWidth: strokeWidth,
                borderColor: color,
                borderTopLeftRadius: size * 0.1,
                borderTopRightRadius: size * 0.1,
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
                transform: [{ rotate: '45deg' }],
                position: 'absolute',
              }}
            />
            <View
              style={{
                width: size * 0.65,
                height: strokeWidth * 1.2,
                backgroundColor: color,
                transform: [{ rotate: '-45deg' }],
                position: 'absolute',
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
              }}
            />
          </View>
        );

      case 'user':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.34,
                height: size * 0.34,
                borderRadius: (size * 0.34) / 2,
                borderWidth: strokeWidth,
                borderColor: color,
              }}
            />
          </View>
        );

      case 'trash':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.52,
                height: size * 0.48,
                borderWidth: strokeWidth,
                borderColor: color,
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

      case 'qr':
        return (
          <View style={[styles.center, { width: size, height: size }]}>
            <View
              style={{
                width: size * 0.36,
                height: size * 0.36,
                borderWidth: strokeWidth * 1.2,
                borderColor: color,
                position: 'absolute',
                top: size * 0.08,
                left: size * 0.08,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View style={{ width: size * 0.14, height: size * 0.14, backgroundColor: color }} />
            </View>
            <View
              style={{
                width: size * 0.36,
                height: size * 0.36,
                borderWidth: strokeWidth * 1.2,
                borderColor: color,
                position: 'absolute',
                top: size * 0.08,
                right: size * 0.08,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View style={{ width: size * 0.14, height: size * 0.14, backgroundColor: color }} />
            </View>
            <View
              style={{
                width: size * 0.36,
                height: size * 0.36,
                borderWidth: strokeWidth * 1.2,
                borderColor: color,
                position: 'absolute',
                bottom: size * 0.08,
                left: size * 0.08,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View style={{ width: size * 0.14, height: size * 0.14, backgroundColor: color }} />
            </View>
            <View
              style={{
                width: size * 0.22,
                height: size * 0.22,
                backgroundColor: color,
                position: 'absolute',
                bottom: size * 0.12,
                right: size * 0.12,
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
