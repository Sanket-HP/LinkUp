import React from 'react';
import { View, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { useCallStore } from '../store/callStore';
import callService from '../services/CallService';
import { colors, radius, spacing } from '../../theme';
import { formatDuration } from '../../utils/formatters';

interface CallScreenProps {
  peerName: string;
  peerAvatar?: string;
}

export const CallScreen: React.FC<CallScreenProps> = ({ peerName, peerAvatar }) => {
  const activeCall = useCallStore((s) => s.activeCall);

  if (!activeCall || activeCall.state === 'idle') return null;

  const isConnected = activeCall.state === 'connected';
  const durationText = isConnected ? formatDuration(activeCall.durationSeconds) : '';

  const getStatusSubtitle = () => {
    switch (activeCall.state) {
      case 'calling':
        return 'Calling...';
      case 'ringing':
        return 'Ringing...';
      case 'connecting':
        return 'Connecting audio...';
      case 'connected':
        return durationText;
      case 'declined':
        return 'Call Declined';
      case 'busy':
        return 'User is Busy';
      case 'ended':
        return 'Call Ended';
      default:
        return activeCall.state;
    }
  };

  return (
    <Modal visible transparent animationType="slide">
      <View style={styles.container}>
        <View style={styles.topBar}>
          <View style={styles.securityBadge}>
            <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
              🔒 End-to-End Encrypted Voice P2P
            </AppText>
          </View>
        </View>

        {/* Peer Info */}
        <View style={styles.centerProfileBox}>
          <AppAvatar name={peerName} uri={peerAvatar} size={110} />
          <AppText variant="xl" weight="bold" style={{ color: '#FFFFFF', marginTop: spacing.md }}>
            {peerName}
          </AppText>
          <AppText variant="sm" style={{ color: 'rgba(255,255,255,0.75)', marginTop: spacing.xs }}>
            {getStatusSubtitle()}
          </AppText>
        </View>

        {/* Controls */}
        <View style={styles.controlsRow}>
          <TouchableOpacity
            onPress={() => callService.toggleMute()}
            style={[styles.actionBtn, activeCall.muted && styles.activeActionBtn]}
          >
            <Icon name="mic" size={24} color="#FFFFFF" />
            <AppText variant="xs" style={{ color: '#FFFFFF', marginTop: 4 }}>
              {activeCall.muted ? 'Muted' : 'Mute'}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => callService.endCall()}
            style={styles.endCallBtn}
          >
            <Icon name="close" size={28} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => callService.toggleSpeaker()}
            style={[styles.actionBtn, activeCall.speakerEnabled && styles.activeActionBtn]}
          >
            <Icon name="volume-2" size={24} color="#FFFFFF" />
            <AppText variant="xs" style={{ color: '#FFFFFF', marginTop: 4 }}>
              Speaker
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },
  topBar: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  securityBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: radius.md,
  },
  centerProfileBox: {
    alignItems: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: spacing.xl,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  activeActionBtn: {
    backgroundColor: '#3B82F6',
  },
  endCallBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
