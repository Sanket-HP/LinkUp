import React, { useState } from 'react';
import { View, Image, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { MediaAttachment } from '../../models/types';
import mediaStorageService from '../services/MediaStorageService';
import { colors, radius, spacing } from '../../theme';
import { formatBytes } from '../../utils/formatters';

interface ImageMessageProps {
  attachment: MediaAttachment;
  isOutgoing: boolean;
  progress?: number;
}

export const ImageMessage: React.FC<ImageMessageProps> = ({ attachment, isOutgoing, progress }) => {
  const [fullscreenVisible, setFullscreenVisible] = useState(false);

  const localData = attachment.localUri ? mediaStorageService.getLocalMedia(attachment.localUri) : null;
  const imageSource = localData ? { uri: `data:${attachment.mimeType || 'image/jpeg'};base64,${localData}` } : null;

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => setFullscreenVisible(true)} disabled={!imageSource}>
        <View style={styles.imageWrapper}>
          {imageSource ? (
            <Image source={imageSource} style={styles.thumbnail} resizeMode="cover" />
          ) : (
            <View style={styles.placeholderBox}>
              <Icon name="attachment" size={24} color="#94A3B8" />
              <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 4 }}>
                {attachment.fileName}
              </AppText>
            </View>
          )}

          {progress !== undefined && progress < 100 && (
            <View style={styles.progressOverlay}>
              <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF' }}>
                {progress}%
              </AppText>
              <AppText variant="xs" style={{ color: 'rgba(255,255,255,0.8)', fontSize: 9 }}>
                {formatBytes(attachment.sizeBytes)}
              </AppText>
            </View>
          )}
        </View>
      </TouchableOpacity>

      {/* Fullscreen Image Viewer Modal */}
      <Modal visible={fullscreenVisible} transparent animationType="fade" onRequestClose={() => setFullscreenVisible(false)}>
        <View style={styles.modalBg}>
          <TouchableOpacity onPress={() => setFullscreenVisible(false)} style={styles.closeBtn}>
            <Icon name="close" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          {imageSource && <Image source={imageSource} style={styles.fullscreenImage} resizeMode="contain" />}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.xxs,
  },
  imageWrapper: {
    width: 200,
    height: 150,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  placeholderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xs,
  },
  progressOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 40,
    right: 20,
    padding: 10,
    zIndex: 10,
  },
  fullscreenImage: {
    width: '95%',
    height: '80%',
  },
});
