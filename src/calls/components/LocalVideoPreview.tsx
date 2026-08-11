import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import videoEngine from '../services/VideoEngine';
import { radius, spacing } from '../../theme';

interface LocalVideoPreviewProps {
  cameraEnabled: boolean;
}

export const LocalVideoPreview: React.FC<LocalVideoPreviewProps> = ({ cameraEnabled }) => {
  const insets = useSafeAreaInsets();
  const isFront = videoEngine.getIsFrontCamera();
  const topInset = Math.max(insets.top + spacing.xs, 50);

  return (
    <View style={[styles.previewBox, { top: topInset }]}>
      {cameraEnabled ? (
        <View style={styles.cameraSurface}>
          <Icon name="camera" size={24} color="#FFFFFF" />
          <AppText variant="xs" style={{ color: '#FFFFFF', marginTop: 4, fontSize: 10 }}>
            {isFront ? 'YOU (Front)' : 'YOU (Rear)'}
          </AppText>
        </View>
      ) : (
        <View style={styles.offSurface}>
          <Icon name="camera" size={20} color="#94A3B8" />
          <AppText variant="xs" colorKey="textMuted" style={{ fontSize: 9, marginTop: 2 }}>
            Camera Off
          </AppText>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  previewBox: {
    position: 'absolute',
    right: 20,
    width: 100,
    height: 140,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#3B82F6',
    backgroundColor: '#0F172A',
    zIndex: 20,
    elevation: 6,
  },
  cameraSurface: {
    flex: 1,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offSurface: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
