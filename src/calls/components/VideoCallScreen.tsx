import React from 'react';
import { View, Modal, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { RemoteVideoView } from './RemoteVideoView';
import { LocalVideoPreview } from './LocalVideoPreview';
import { useCallStore } from '../store/callStore';
import callService from '../services/CallService';
import { radius, spacing } from '../../theme';
import { formatDuration } from '../../utils/formatters';

interface VideoCallScreenProps {
  peerName: string;
  peerAvatar?: string;
}

export const VideoCallScreen: React.FC<VideoCallScreenProps> = ({ peerName, peerAvatar }) => {
  const activeCall = useCallStore((s) => s.activeCall);

  if (!activeCall || activeCall.type !== 'video' || activeCall.state === 'idle') return null;

  const isConnected = activeCall.state === 'connected';
  const durationText = isConnected ? formatDuration(activeCall.durationSeconds) : '';

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.container}>
        {/* Remote Main Video Stream */}
        <RemoteVideoView peerName={peerName} peerAvatar={peerAvatar} isConnected={isConnected} />

        {/* Local Inset Video Preview */}
        <LocalVideoPreview cameraEnabled={activeCall.cameraEnabled} />

        {/* Header Overlay */}
        <View style={styles.headerOverlay}>
          <View style={styles.securityBadge}>
            <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>
              🔒 End-to-End Encrypted Video P2P
            </AppText>
          </View>

          <AppText variant="sm" weight="bold" style={{ color: '#FFFFFF', marginTop: 6 }}>
            {peerName} {durationText ? `· ${durationText}` : ''}
          </AppText>
        </View>

        {/* Video Call Controls Overlay */}
        <View style={styles.controlsOverlay}>
          <TouchableOpacity
            onPress={() => callService.toggleMute()}
            style={[styles.actionBtn, activeCall.muted && styles.activeActionBtn]}
          >
            <Icon name="mic" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => callService.toggleCamera()}
            style={[styles.actionBtn, !activeCall.cameraEnabled && styles.disabledActionBtn]}
          >
            <Icon name="camera" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => callService.endCall()} style={styles.endCallBtn}>
            <Icon name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => callService.switchCamera()} style={styles.actionBtn}>
            <Icon name="refresh" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => callService.toggleSpeaker()}
            style={[styles.actionBtn, activeCall.speakerEnabled && styles.activeActionBtn]}
          >
            <Icon name="volume-2" size={22} color="#FFFFFF" />
          </TouchableOpacity>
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
    top: 50,
    left: 20,
    alignItems: 'flex-start',
    zIndex: 20,
  },
  securityBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: radius.xs,
  },
  controlsOverlay: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.lg,
    zIndex: 20,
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
  },
});
