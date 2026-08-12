import React, { useRef, useState } from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, Animated, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { CallAvatar } from './CallAvatar';
import { ParticipantSelectorModal } from './ParticipantSelectorModal';
import { useCallStore } from '../store/callStore';
import callService from '../services/CallService';
import { radius, spacing } from '../../theme';
import { formatDuration } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { scalePress, scaleRelease } from '../../utils/animations';

interface CallScreenProps {
  peerName: string;
  peerAvatar?: string;
}

export const CallScreen: React.FC<CallScreenProps> = ({ peerName, peerAvatar }) => {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const activeCall = useCallStore((s) => s.activeCall);

  const [showParticipantModal, setShowParticipantModal] = useState(false);

  const muteScale = useRef(new Animated.Value(1)).current;
  const speakerScale = useRef(new Animated.Value(1)).current;
  const recordScale = useRef(new Animated.Value(1)).current;
  const addScale = useRef(new Animated.Value(1)).current;
  const endScale = useRef(new Animated.Value(1)).current;

  if (!activeCall || activeCall.type !== 'audio' || activeCall.state === 'idle') return null;

  const isConnected = activeCall.state === 'connected';
  const isCalling = activeCall.state === 'calling';
  const isConnecting = activeCall.state === 'connecting';
  const durationText = isConnected ? formatDuration(activeCall.durationSeconds) : '';

  const getStatusSubtitle = () => {
    switch (activeCall.state) {
      case 'calling':
        return 'Calling nearby peer...';
      case 'ringing':
        return 'Ringing...';
      case 'connecting':
        return 'Establishing nearby P2P connection...';
      case 'connected':
        return durationText || 'Connected';
      case 'declined':
        return 'Call Declined';
      case 'busy':
        return 'User is Busy';
      case 'timeout':
        return 'No Answer (Call Timed Out)';
      case 'ended':
        return 'Call Ended';
      default:
        return activeCall.state;
    }
  };

  const topPadding = Math.max(insets.top, spacing.lg);
  const bottomPadding = Math.max(insets.bottom, spacing.xl);

  const avatarSize = screenHeight < 680 ? 90 : screenWidth >= 600 ? 140 : 110;
  const isPulsing = isCalling || isConnecting || activeCall.state === 'ringing';

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent>
      <View style={[styles.container, { paddingTop: topPadding, paddingBottom: bottomPadding }]}>
        <ParticipantSelectorModal visible={showParticipantModal} onClose={() => setShowParticipantModal(false)} />

        {/* Top Status Header */}
        <View style={styles.topBar}>
          <View style={styles.securityBadge}>
            <Icon name="shield" size={14} color="#10B981" style={{ marginRight: 6 }} />
            <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
              P2P Direct Audio Call
            </AppText>
          </View>

          {/* Recording Badge */}
          {activeCall.isRecording && (
            <View style={styles.recordingBadge}>
              <View style={styles.recDot} />
              <AppText variant="xs" weight="bold" style={{ color: '#EF4444' }}>
                REC {durationText}
              </AppText>
            </View>
          )}
        </View>

        {/* Center Peer Profile Box */}
        <View style={styles.centerProfileBox}>
          <CallAvatar name={peerName} uri={peerAvatar} size={avatarSize} pulsing={isPulsing} />

          <AppText
            variant={screenWidth < 360 ? 'lg' : 'xxl'}
            weight="bold"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={styles.peerNameText}
          >
            {peerName}
          </AppText>

          <AppText variant="sm" style={styles.statusSubtitleText}>
            {getStatusSubtitle()}
          </AppText>
        </View>

        {/* Call Controls */}
        <View style={styles.controlsRow}>
          {/* Mute Control */}
          <Animated.View style={{ transform: [{ scale: muteScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(muteScale)}
              onPressOut={() => scaleRelease(muteScale)}
              onPress={() => {
                triggerHaptic('light');
                callService.toggleMute();
              }}
              disabled={!isConnected}
              accessibilityRole="button"
              accessibilityLabel={activeCall.muted ? 'Unmute microphone' : 'Mute microphone'}
              style={[
                styles.actionBtn,
                activeCall.muted && styles.activeActionBtn,
                !isConnected && styles.disabledBtn,
              ]}
            >
              <Icon name={activeCall.muted ? 'mic-off' : 'mic'} size={24} color="#FFFFFF" />
              <AppText variant="xs" style={styles.controlLabel}>
                {activeCall.muted ? 'Muted' : 'Mute'}
              </AppText>
            </TouchableOpacity>
          </Animated.View>

          {/* Speaker Control */}
          <Animated.View style={{ transform: [{ scale: speakerScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(speakerScale)}
              onPressOut={() => scaleRelease(speakerScale)}
              onPress={() => {
                triggerHaptic('light');
                callService.toggleSpeaker();
              }}
              disabled={!isConnected}
              accessibilityRole="button"
              accessibilityLabel={activeCall.speakerEnabled ? 'Turn speaker off' : 'Turn speaker on'}
              style={[
                styles.actionBtn,
                activeCall.speakerEnabled && styles.activeActionBtn,
                !isConnected && styles.disabledBtn,
              ]}
            >
              <Icon name="volume-2" size={24} color="#FFFFFF" />
              <AppText variant="xs" style={styles.controlLabel}>
                Speaker
              </AppText>
            </TouchableOpacity>
          </Animated.View>

          {/* Record Control */}
          <Animated.View style={{ transform: [{ scale: recordScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(recordScale)}
              onPressOut={() => scaleRelease(recordScale)}
              onPress={() => {
                triggerHaptic('medium');
                callService.toggleRecording();
              }}
              disabled={!isConnected}
              accessibilityRole="button"
              accessibilityLabel={activeCall.isRecording ? 'Stop call recording' : 'Start call recording'}
              style={[
                styles.actionBtn,
                activeCall.isRecording && styles.recordingActionBtn,
                !isConnected && styles.disabledBtn,
              ]}
            >
              <Icon name="camera" size={22} color="#FFFFFF" />
              <AppText variant="xs" style={styles.controlLabel}>
                {activeCall.isRecording ? 'Recording' : 'Record'}
              </AppText>
            </TouchableOpacity>
          </Animated.View>

          {/* Add Person Control */}
          <Animated.View style={{ transform: [{ scale: addScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(addScale)}
              onPressOut={() => scaleRelease(addScale)}
              onPress={() => {
                triggerHaptic('light');
                setShowParticipantModal(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Add person to call"
              style={styles.actionBtn}
            >
              <Icon name="plus" size={22} color="#FFFFFF" />
              <AppText variant="xs" style={styles.controlLabel}>
                Add
              </AppText>
            </TouchableOpacity>
          </Animated.View>

          {/* End Call Button */}
          <Animated.View style={{ transform: [{ scale: endScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(endScale)}
              onPressOut={() => scaleRelease(endScale)}
              onPress={() => {
                triggerHaptic('medium');
                callService.endCall();
              }}
              accessibilityRole="button"
              accessibilityLabel="End call"
              style={styles.endCallBtn}
            >
              <Icon name="phone-off" size={28} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090D16',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  topBar: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: radius.full,
  },
  recordingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: radius.full,
    marginTop: spacing.xs,
  },
  recDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginRight: 6,
  },
  centerProfileBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  peerNameText: {
    color: '#FFFFFF',
    marginTop: spacing.md,
    textAlign: 'center',
  },
  statusSubtitleText: {
    color: 'rgba(255, 255, 255, 0.75)',
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  activeActionBtn: {
    backgroundColor: '#3B82F6',
  },
  recordingActionBtn: {
    backgroundColor: '#EF4444',
  },
  disabledBtn: {
    opacity: 0.4,
  },
  endCallBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  controlLabel: {
    color: '#FFFFFF',
    marginTop: 2,
    fontSize: 10,
  },
});
