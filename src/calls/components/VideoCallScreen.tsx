import React, { useRef } from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, Animated, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { RemoteVideoView } from './RemoteVideoView';
import { LocalVideoPreview } from './LocalVideoPreview';
import { useCallStore } from '../store/callStore';
import callService from '../services/CallService';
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

  const muteScale = useRef(new Animated.Value(1)).current;
  const cameraScale = useRef(new Animated.Value(1)).current;
  const switchScale = useRef(new Animated.Value(1)).current;
  const speakerScale = useRef(new Animated.Value(1)).current;
  const endScale = useRef(new Animated.Value(1)).current;

  if (!activeCall || activeCall.type !== 'video' || activeCall.state === 'idle') return null;

  const isConnected = activeCall.state === 'connected';
  const durationText = isConnected ? formatDuration(activeCall.durationSeconds) : '';

  const topPadding = Math.max(insets.top, spacing.md);
  const bottomPadding = Math.max(insets.bottom, spacing.md);

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        {/* Remote Main Video Stream */}
        <RemoteVideoView peerName={peerName} peerAvatar={peerAvatar} isConnected={isConnected} />

        {/* Local Inset Video Preview */}
        <LocalVideoPreview cameraEnabled={activeCall.cameraEnabled} />

        {/* Header Overlay */}
        <View style={[styles.headerOverlay, { top: topPadding }]}>
          <View style={styles.securityBadge}>
            <Icon name="shield" size={12} color="#10B981" style={{ marginRight: 4 }} />
            <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
              Direct P2P Video Call
            </AppText>
          </View>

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
              <Icon name="mic" size={22} color="#FFFFFF" />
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
              <Icon name={activeCall.cameraEnabled ? 'video' : 'video-off'} size={22} color="#FFFFFF" />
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
              <Icon name="phone-off" size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* Switch Camera */}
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
              <Icon name="refresh" size={22} color="#FFFFFF" />
            </TouchableOpacity>
          </Animated.View>

          {/* Toggle Speaker */}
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
              accessibilityLabel={activeCall.speakerEnabled ? 'Turn speaker off' : 'Turn speaker on'}
              style={[styles.actionBtn, activeCall.speakerEnabled && styles.activeActionBtn]}
            >
              <Icon name="volume-2" size={22} color="#FFFFFF" />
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
    backgroundColor: '#000000',
  },
  headerOverlay: {
    position: 'absolute',
    left: 20,
    alignItems: 'flex-start',
    zIndex: 20,
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: radius.xs,
  },
  controlsOverlay: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.xl,
    zIndex: 20,
    maxWidth: 440,
    alignSelf: 'center',
  },
  actionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeActionBtn: {
    backgroundColor: '#3B82F6',
  },
  disabledActionBtn: {
    backgroundColor: '#EF4444',
  },
  endCallBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
