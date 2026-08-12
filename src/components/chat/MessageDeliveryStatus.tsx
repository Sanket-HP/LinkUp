import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { DeliveryStatus } from '../../models/types';
import { useSettingsStore } from '../../store/settingsStore';
import { colors } from '../../theme';

interface MessageDeliveryStatusProps {
  status: DeliveryStatus;
  timestamp?: number;
  compact?: boolean;
}

export const MessageDeliveryStatus: React.FC<MessageDeliveryStatusProps> = ({
  status,
  compact = true,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const arrowAnim = useRef(new Animated.Value(0)).current;

  // Normalize legacy status names for UI rendering
  const currentStatus: DeliveryStatus =
    status === 'delivered' ? 'received' : status === 'read' ? 'opened' : status;

  useEffect(() => {
    let animLoop: Animated.CompositeAnimation | null = null;

    if (currentStatus === 'queued') {
      animLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.3, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.0, duration: 800, useNativeDriver: true }),
        ])
      );
      animLoop.start();
    } else if (currentStatus === 'sending') {
      animLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(arrowAnim, { toValue: -4, duration: 500, useNativeDriver: true }),
          Animated.timing(arrowAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
        ])
      );
      animLoop.start();
    } else if (currentStatus === 'opened') {
      animLoop = Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.4, duration: 300, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 300, useNativeDriver: true }),
      ]);
      animLoop.start();
    }

    return () => {
      if (animLoop) animLoop.stop();
    };
  }, [currentStatus]);

  const getAccessibilityLabel = (): string => {
    switch (currentStatus) {
      case 'queued':
        return 'Waiting to send';
      case 'sending':
        return 'Sending';
      case 'sent':
        return 'Sent from this device';
      case 'received':
        return 'Received by recipient device';
      case 'opened':
        return 'Message opened';
      case 'failed':
        return 'Message failed to send';
      default:
        return 'Sent';
    }
  };

  const primaryColor = themeColors.primary;
  const size = compact ? 12 : 16;
  const diamondSize = compact ? 8 : 10;

  return (
    <View
      style={styles.container}
      accessibilityLabel={getAccessibilityLabel()}
      accessibilityRole="text"
    >
      {/* QUEUED: Hollow circle with subtle pulse */}
      {currentStatus === 'queued' && (
        <Animated.View
          style={[
            styles.hollowCircle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: themeColors.textMuted,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />
      )}

      {/* SENDING: Small upward data arrow */}
      {currentStatus === 'sending' && (
        <Animated.View style={[styles.center, { transform: [{ translateY: arrowAnim }] }]}>
          <View style={[styles.arrowHead, { borderColor: primaryColor }]} />
          <View style={[styles.arrowStem, { backgroundColor: primaryColor }]} />
        </Animated.View>
      )}

      {/* SENT: Outlined LinkUp diamond / node (◇) */}
      {currentStatus === 'sent' && (
        <View style={styles.center}>
          <View
            style={[
              styles.diamondOutline,
              {
                width: diamondSize,
                height: diamondSize,
                borderColor: themeColors.textMuted,
              },
            ]}
          />
        </View>
      )}

      {/* RECEIVED: Filled LinkUp diamond / connected node (◆) */}
      {currentStatus === 'received' && (
        <View style={styles.center}>
          <View
            style={[
              styles.diamondFilled,
              {
                width: diamondSize,
                height: diamondSize,
                backgroundColor: primaryColor,
              },
            ]}
          />
        </View>
      )}

      {/* OPENED: Filled diamond with subtle inner pulse (◆ glowing) */}
      {currentStatus === 'opened' && (
        <View style={styles.center}>
          <Animated.View
            style={[
              styles.diamondGlow,
              {
                width: diamondSize + 4,
                height: diamondSize + 4,
                backgroundColor: 'rgba(16, 185, 129, 0.25)',
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <View
            style={[
              styles.diamondFilled,
              {
                width: diamondSize,
                height: diamondSize,
                backgroundColor: '#10B981',
              },
            ]}
          />
        </View>
      )}

      {/* FAILED: Warning alert icon */}
      {currentStatus === 'failed' && (
        <View style={styles.center}>
          <View style={styles.failedDot}>
            <View style={styles.failedExclamation} />
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hollowCircle: {
    borderWidth: 1.5,
    backgroundColor: 'transparent',
  },
  arrowHead: {
    width: 6,
    height: 6,
    borderTopWidth: 1.8,
    borderLeftWidth: 1.8,
    transform: [{ rotate: '45deg' }],
  },
  arrowStem: {
    width: 1.8,
    height: 6,
    marginTop: -2,
  },
  diamondOutline: {
    borderWidth: 1.6,
    backgroundColor: 'transparent',
    transform: [{ rotate: '45deg' }],
    borderRadius: 1,
  },
  diamondFilled: {
    transform: [{ rotate: '45deg' }],
    borderRadius: 1,
    position: 'absolute',
  },
  diamondGlow: {
    transform: [{ rotate: '45deg' }],
    borderRadius: 2,
    position: 'absolute',
  },
  failedDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  failedExclamation: {
    width: 2,
    height: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 1,
  },
});
