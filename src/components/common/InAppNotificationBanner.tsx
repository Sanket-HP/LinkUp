import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { AppAvatar } from './AppAvatar';
import { Icon } from './Icon';
import { useNotificationStore } from '../../store/notificationStore';
import friendService from '../../services/FriendService';
import { colors, radius, spacing } from '../../theme';
import { triggerHaptic } from '../../utils/haptics';

export const InAppNotificationBanner: React.FC = () => {
  const insets = useSafeAreaInsets();
  const activeNotification = useNotificationStore((s) => s.activeNotification);
  const clearNotification = useNotificationStore((s) => s.clearNotification);

  const slideAnim = useRef(new Animated.Value(-120)).current;

  useEffect(() => {
    if (activeNotification) {
      triggerHaptic('medium');
      Animated.spring(slideAnim, {
        toValue: Math.max(insets.top, 12),
        useNativeDriver: true,
        bounciness: 6,
      }).start();

      // Auto dismiss after 10s if user does not interact
      const timer = setTimeout(() => {
        handleDismiss();
      }, 10000);
      return () => clearTimeout(timer);
    } else {
      slideAnim.setValue(-120);
    }
  }, [activeNotification]);

  if (!activeNotification) return null;

  const handleDismiss = () => {
    Animated.timing(slideAnim, {
      toValue: -120,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      clearNotification();
    });
  };

  const handleAccept = async () => {
    triggerHaptic('medium');
    if (activeNotification.requestId && activeNotification.requesterId) {
      await friendService.acceptFriendRequest(activeNotification.requestId, activeNotification.requesterId);
    }
    handleDismiss();
  };

  const handleReject = async () => {
    triggerHaptic('light');
    if (activeNotification.requestId && activeNotification.requesterId) {
      await friendService.rejectFriendRequest(activeNotification.requestId, activeNotification.requesterId);
    }
    handleDismiss();
  };

  const isFriendRequest = activeNotification.type === 'friend_request';

  return (
    <Animated.View style={[styles.bannerContainer, { transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.contentRow}>
        <AppAvatar name={activeNotification.peerName || 'Peer'} uri={activeNotification.peerAvatar} size={42} />

        <View style={styles.textContainer}>
          <AppText variant="xs" weight="bold" style={{ color: '#3B82F6', letterSpacing: 0.5 }}>
            {activeNotification.title.toUpperCase()}
          </AppText>
          <AppText variant="sm" weight="bold" numberOfLines={1} style={{ color: '#FFFFFF' }}>
            {activeNotification.peerName || 'Nearby LinkUp User'}
          </AppText>
          <AppText variant="xs" numberOfLines={2} style={{ color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 }}>
            {activeNotification.body}
          </AppText>
        </View>

        <TouchableOpacity onPress={handleDismiss} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Dismiss notification">
          <Icon name="close" size={18} color="#94A3B8" />
        </TouchableOpacity>
      </View>

      {/* Friend Request Action Buttons */}
      {isFriendRequest && (
        <View style={styles.actionRow}>
          <TouchableOpacity onPress={handleReject} style={[styles.btn, styles.rejectBtn]} accessibilityRole="button" accessibilityLabel="Reject friend request">
            <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF' }}>
              Decline
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleAccept} style={[styles.btn, styles.acceptBtn]} accessibilityRole="button" accessibilityLabel="Accept friend request">
            <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF' }}>
              Accept Friend Request
            </AppText>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    backgroundColor: '#0F172A',
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#3B82F6',
    zIndex: 999,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    marginLeft: spacing.sm,
    marginRight: spacing.xs,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: spacing.sm,
  },
  btn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    marginLeft: spacing.xs,
  },
  rejectBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
  },
});
