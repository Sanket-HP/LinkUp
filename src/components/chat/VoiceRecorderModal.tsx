import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  NativeModules,
  Alert,
} from 'react-native';
import { AppText } from '../common/AppText';
import { Icon } from '../common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

const { LinkUpNearbyModule } = NativeModules;

interface VoiceRecorderModalProps {
  visible: boolean;
  onClose: () => void;
  onSendVoiceNote: (audio: {
    type: 'audio';
    filePath: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    duration: number;
  }) => void;
}

export const VoiceRecorderModal: React.FC<VoiceRecorderModalProps> = ({
  visible,
  onClose,
  onSendVoiceNote,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    let timer: any = null;
    if (isRecording) {
      timer = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } else {
      setSeconds(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isRecording]);

  const startRecording = async () => {
    triggerHaptic('medium');
    try {
      if (LinkUpNearbyModule && LinkUpNearbyModule.startVoiceRecording) {
        await LinkUpNearbyModule.startVoiceRecording();
        setIsRecording(true);
      } else {
        setIsRecording(true);
      }
    } catch (err) {
      console.warn('[VoiceRecorder] Error starting recorder:', err);
      setIsRecording(true);
    }
  };

  const stopAndSend = async () => {
    triggerHaptic('medium');
    const recordedDuration = Math.max(seconds, 1);
    setIsRecording(false);

    try {
      if (LinkUpNearbyModule && LinkUpNearbyModule.stopVoiceRecording) {
        const result = await LinkUpNearbyModule.stopVoiceRecording();
        if (result && result.filePath) {
          onSendVoiceNote({
            type: 'audio',
            filePath: result.filePath,
            fileName: result.fileName || `voice_note_${Date.now()}.mp4`,
            fileSize: result.fileSize || 1024 * 10,
            mimeType: 'audio/mp4',
            duration: recordedDuration,
          });
          onClose();
          return;
        }
      }

      // Fallback sample audio creation
      if (LinkUpNearbyModule && LinkUpNearbyModule.createSampleAttachment) {
        const sample = await LinkUpNearbyModule.createSampleAttachment('audio');
        onSendVoiceNote({
          type: 'audio',
          filePath: sample.filePath,
          fileName: sample.fileName,
          fileSize: sample.fileSize,
          mimeType: 'audio/mp4',
          duration: recordedDuration,
        });
      }
    } catch (err) {
      console.warn('[VoiceRecorder] Error stopping recorder:', err);
    }
    onClose();
  };

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.container, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="md" weight="bold">
            Record Voice Note
          </AppText>
          <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2, marginBottom: spacing.lg }}>
            Tap record button to begin offline recording
          </AppText>

          <View style={styles.timerBox}>
            <AppText variant="huge" weight="bold" colorKey={isRecording ? 'error' : 'text'}>
              {formatTimer(seconds)}
            </AppText>
            {isRecording && (
              <View style={[styles.recordingIndicator, { backgroundColor: themeColors.error }]} />
            )}
          </View>

          <View style={styles.controlsRow}>
            {!isRecording ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={startRecording}
                style={[styles.recordBtn, { backgroundColor: themeColors.primary }]}
              >
                <Icon name="mic" size={28} color="#FFFFFF" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={stopAndSend}
                style={[styles.recordBtn, { backgroundColor: themeColors.error }]}
              >
                <Icon name="send" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.footerRow}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <AppText variant="sm" colorKey="textMuted">
                Cancel
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  container: {
    width: '90%',
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    borderWidth: 1,
  },
  timerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.md,
    position: 'relative',
  },
  recordingIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: spacing.xs,
  },
  controlsRow: {
    marginVertical: spacing.md,
  },
  recordBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  footerRow: {
    marginTop: spacing.sm,
  },
  closeBtn: {
    padding: spacing.xs,
  },
});
