import React, { useEffect, useRef, useState } from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, Animated, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { RemoteVideoView } from './RemoteVideoView';
import { LocalVideoPreview } from './LocalVideoPreview';
import { ParticipantSelectorModal } from './ParticipantSelectorModal';
import { useCallStore } from '../store/callStore';
import callService from '../services/CallService';
import videoEngine, { CameraState } from '../services/VideoEngine';
import { radius, spacing } from '../../theme';
import { formatDuration } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';
import { scalePress, scaleRelease } from '../../utils/animations';

interface VideoCallScreenProps {
  peerName: string;
  peerAvatar?: string;
}

export const VideoCallScreen: React.FC<VideoCallScreenProps> = ({ peerName, peerAvatar }) => {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const activeCall = useCallStore((s) => s.activeCall);

  const [cameraState, setCameraState] = useState<CameraState>('CAMERA_RELEASED');
  const [showParticipantModal, setShowParticipantModal] = useState(false);

  const muteScale = useRef(new Animated.Value(1)).current;
  const cameraScale = useRef(new Animated.Value(1)).current;
  const switchScale = useRef(new Animated.Value(1)).current;
  const speakerScale = useRef(new Animated.Value(1)).current;
  const recordScale = useRef(new Animated.Value(1)).current;
  const addScale = useRef(new Animated.Value(1)).current;
  const endScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const unsubscribe = videoEngine.subscribeState(setCameraState);
    return () => unsubscribe();
  }, []);

  if (!activeCall || activeCall.type !== 'video' || activeCall.state === 'idle') return null;

  const isConnected = activeCall.state === 'connected';
  const durationText = isConnected ? formatDuration(activeCall.durationSeconds) : '';

  const getHeaderStatusLabel = (): string => {
    if (activeCall.state === 'calling') return 'Calling peer...';
    if (activeCall.state === 'ringing') return 'Ringing...';
    if (activeCall.state === 'connecting') return 'Establishing P2P video stream...';
    if (cameraState === 'CAMERA_INITIALIZING') return 'Initializing Android Camera2...';
    if (cameraState === 'CAMERA_ERROR') return 'Camera initialization error';
    if (!activeCall.cameraEnabled) return 'Camera Disabled';
    return 'Direct P2P Video Call · E2EE';
  };

  const topPadding = Math.max(insets.top, spacing.md);
  const bottomPadding = Math.max(insets.bottom, spacing.md);

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        <ParticipantSelectorModal visible={showParticipantModal} onClose={() => setShowParticipantModal(false)} />

        {/* Remote Main Video Stream */}
        <RemoteVideoView peerName={peerName} peerAvatar={peerAvatar} isConnected={isConnected} />

        {/* Local Inset Video Preview */}
        <LocalVideoPreview cameraEnabled={activeCall.cameraEnabled} />

        {/* Header Overlay */}
        <View style={[styles.headerOverlay, { top: topPadding }]}>
          <View style={styles.securityBadge}>
            <Icon name="shield" size={12} color="#10B981" style={{ marginRight: 4 }} />
            <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
              {getHeaderStatusLabel()}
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

          <AppText
            variant="sm"
            weight="bold"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ color: '#FFFFFF', marginTop: 6, maxWidth: screenWidth - 140 }}
          >
            {peerName} {durationText ? `· ${durationText}` : ''}
          </AppText>
        </View>

        {/* Video Call Controls Overlay */}
        <View style={[styles.controlsOverlay, { bottom: bottomPadding }]}>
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
              accessibilityRole="button"
              accessibilityLabel={activeCall.muted ? 'Unmute microphone' : 'Mute microphone'}
              style={[styles.actionBtn, activeCall.muted && styles.activeActionBtn]}
            >
              <Icon name="mic" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* Toggle Camera */}
          <Animated.View style={{ transform: [{ scale: cameraScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(cameraScale)}
              onPressOut={() => scaleRelease(cameraScale)}
              onPress={() => {
                triggerHaptic('light');
                callService.toggleCamera();
              }}
              accessibilityRole="button"
              accessibilityLabel={activeCall.cameraEnabled ? 'Turn camera off' : 'Turn camera on'}
              style={[styles.actionBtn, !activeCall.cameraEnabled && styles.disabledActionBtn]}
            >
              <Icon name={activeCall.cameraEnabled ? 'video' : 'video-off'} size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* Speaker Toggle */}
          <Animated.View style={{ transform: [{ scale: speakerScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(speakerScale)}
              onPressOut={() => scaleRelease(speakerScale)}
              onPress={() => {
                triggerHaptic('light');
                callService.toggleSpeaker();
              }}
              accessibilityRole="button"
              accessibilityLabel={activeCall.speakerEnabled ? 'Use earpiece' : 'Use speakerphone'}
              style={[styles.actionBtn, activeCall.speakerEnabled && styles.activeActionBtn]}
            >
              <Icon name="volume-2" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* Switch Camera (Front ↔ Rear) */}
          <Animated.View style={{ transform: [{ scale: switchScale }] }}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPressIn={() => scalePress(switchScale)}
              onPressOut={() => scaleRelease(switchScale)}
              onPress={() => {
                triggerHaptic('light');
                callService.switchCamera();
              }}
              accessibilityRole="button"
              accessibilityLabel="Switch camera"
              style={styles.actionBtn}
            >
              <Icon name="refresh" size={20} color="#FFFFFF" />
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
              accessibilityRole="button"
              accessibilityLabel={activeCall.isRecording ? 'Stop call recording' : 'Start call recording'}
              style={[styles.actionBtn, activeCall.isRecording && styles.recordingActionBtn]}
            >
              <Icon name="camera" size={20} color="#FFFFFF" />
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
              <Icon name="plus" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* End Call */}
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
              accessibilityLabel="End video call"
              style={styles.endCallBtn}
            >
              <Icon name="phone-off" size={24} color="#FFFFFF" />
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
    backgroundColor: '#0F172A',
  },
  headerOverlay: {
    position: 'absolute',
    left: spacing.md,
    zIndex: 30,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  recordingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  recDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginRight: 6,
  },
  controlsOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: spacing.xs,
    zIndex: 30,
  },
  actionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeActionBtn: {
    backgroundColor: '#3B82F6',
  },
  disabledActionBtn: {
    backgroundColor: '#EF4444',
  },
  recordingActionBtn: {
    backgroundColor: '#EF4444',
  },
  endCallBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
