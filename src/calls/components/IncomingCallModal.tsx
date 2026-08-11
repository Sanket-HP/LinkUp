import React from 'react';
import { View, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { useCallStore } from '../store/callStore';
import callService from '../services/CallService';
import { radius, spacing } from '../../theme';

interface IncomingCallModalProps {
  callerName: string;
  callerAvatar?: string;
}

export const IncomingCallModal: React.FC<IncomingCallModalProps> = ({ callerName, callerAvatar }) => {
  const activeCall = useCallStore((s) => s.activeCall);

  if (!activeCall || activeCall.state !== 'ringing') return null;

  return (
    <Modal visible transparent animationType="slide">
      <View style={styles.container}>
        <View style={styles.card}>
          <AppAvatar name={callerName} uri={callerAvatar} size={80} />
          <AppText variant="lg" weight="bold" style={{ marginTop: spacing.md, color: '#0F172A' }}>
            {callerName}
          </AppText>
          <AppText variant="sm" colorKey="textMuted" style={{ marginTop: 2 }}>
            Incoming LinkUp Voice Call...
          </AppText>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              onPress={() => callService.declineCall(activeCall.callId)}
              style={[styles.btn, styles.declineBtn]}
            >
              <Icon name="close" size={24} color="#FFFFFF" />
              <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', marginTop: 2 }}>
                Decline
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => callService.acceptCall(activeCall.callId)}
              style={[styles.btn, styles.acceptBtn]}
            >
              <Icon name="check" size={24} color="#FFFFFF" />
              <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF', marginTop: 2 }}>
                Accept
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    marginTop: spacing.xl,
  },
  btn: {
    width: 90,
    height: 64,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: '#EF4444',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
  },
});
