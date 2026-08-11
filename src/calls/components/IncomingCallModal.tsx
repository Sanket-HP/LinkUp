import React, { useEffect, useRef } from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { CallAvatar } from './CallAvatar';
import { useCallStore } from '../store/callStore';
import callService from '../services/CallService';
import { radius, spacing } from '../../theme';
import { triggerHaptic } from '../../utils/haptics';
import { scalePress, scaleRelease } from '../../utils/animations';

interface IncomingCallModalProps {
  callerName: string;
  callerAvatar?: string;
}

export const IncomingCallModal: React.FC<IncomingCallModalProps> = ({ callerName, callerAvatar }) => {
  const insets = useSafeAreaInsets();
  const activeCall = useCallStore((s) => s.activeCall);

  const acceptScale = useRef(new Animated.Value(1)).current;
  const declineScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (activeCall?.state === 'ringing') {
      triggerHaptic('warning');
    }
  }, [activeCall?.state]);

  if (!activeCall || activeCall.state !== 'ringing') return null;

  const handleDecline = () => {
    triggerHaptic('medium');
    callService.declineCall(activeCall.callId);
  };

  const handleAccept = () => {
    triggerHaptic('medium');
    callService.acceptCall(activeCall.callId);
  };

  const topPadding = Math.max(insets.top, spacing.lg);
  const bottomPadding = Math.max(insets.bottom, spacing.lg);
  const isVideo = activeCall.type === 'video';

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={[styles.container, { paddingTop: topPadding, paddingBottom: bottomPadding }]}>
        <View style={styles.card}>
          <AppText variant="xs" weight="bold" colorKey="primary" style={styles.brandTitle}>
            LINKUP P2P CALL
          </AppText>

          <CallAvatar name={callerName} uri={callerAvatar} size={90} pulsing={true} />

          <AppText variant="xl" weight="bold" numberOfLines={1} ellipsizeMode="tail" style={styles.callerName}>
            {callerName}
          </AppText>
          <AppText variant="sm" colorKey="textSecondary" style={styles.callTypeSubtitle}>
            Incoming {isVideo ? 'Video' : 'Voice'} Call...
          </AppText>

          <View style={styles.buttonRow}>
            <Animated.View style={{ transform: [{ scale: declineScale }] }}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPressIn={() => scalePress(declineScale)}
                onPressOut={() => scaleRelease(declineScale)}
                onPress={handleDecline}
                accessibilityRole="button"
                accessibilityLabel="Decline incoming call"
                style={[styles.btn, styles.declineBtn]}
              >
                <Icon name="close" size={24} color="#FFFFFF" />
                <AppText variant="xs" weight="bold" style={styles.btnText}>
                  Decline
                </AppText>
              </TouchableOpacity>
            </Animated.View>

            <Animated.View style={{ transform: [{ scale: acceptScale }] }}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPressIn={() => scalePress(acceptScale)}
                onPressOut={() => scaleRelease(acceptScale)}
                onPress={handleAccept}
                accessibilityRole="button"
                accessibilityLabel="Accept incoming call"
                style={[styles.btn, styles.acceptBtn]}
              >
                <Icon name={isVideo ? 'camera' : 'check'} size={24} color="#FFFFFF" />
                <AppText variant="xs" weight="bold" style={styles.btnText}>
                  Accept
                </AppText>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  brandTitle: {
    letterSpacing: 1,
    marginBottom: spacing.md,
  },
  callerName: {
    marginTop: spacing.md,
    color: '#0F172A',
    textAlign: 'center',
  },
  callTypeSubtitle: {
    marginTop: spacing.xxs,
    marginBottom: spacing.md,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: spacing.md,
  },
  btn: {
    width: 104,
    height: 68,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: '#EF4444',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
  },
  btnText: {
    color: '#FFFFFF',
    marginTop: 4,
  },
});
