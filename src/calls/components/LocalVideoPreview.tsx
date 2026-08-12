import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import videoEngine from '../services/VideoEngine';
import identityService from '../../services/IdentityService';
import { radius, spacing } from '../../theme';

interface LocalVideoPreviewProps {
  cameraEnabled: boolean;
}

export const LocalVideoPreview: React.FC<LocalVideoPreviewProps> = ({ cameraEnabled }) => {
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState('Me');
  const [userAvatar, setUserAvatar] = useState<string | undefined>(undefined);
  const [localFrame, setLocalFrame] = useState<string | null>(null);

  const isFront = videoEngine.getIsFrontCamera();
  const topInset = Math.max(insets.top + spacing.xs, 50);

  useEffect(() => {
    identityService.getOrInitializeIdentity().then(({ user }) => {
      if (user) {
        setUserName(user.displayName || user.name || 'Me');
        setUserAvatar(user.avatar);
      }
    });

    const unsub = videoEngine.subscribeLocalFrame((frame) => {
      setLocalFrame(frame);
    });
    return () => unsub();
  }, []);

  return (
    <View style={[styles.previewBox, { top: topInset }]}>
      {cameraEnabled ? (
        localFrame ? (
          <Image
            source={{ uri: `data:image/jpeg;base64,${localFrame}` }}
            style={styles.frameImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.cameraSurface}>
            <Icon name="camera" size={24} color="#FFFFFF" />
            <AppText variant="xs" style={{ color: '#FFFFFF', marginTop: 4, fontSize: 10 }}>
              {isFront ? 'YOU (Front)' : 'YOU (Rear)'}
            </AppText>
          </View>
        )
      ) : (
        <View style={styles.offSurface}>
          <AppAvatar name={userName} uri={userAvatar} size={42} />
          <AppText variant="xs" colorKey="textMuted" style={{ fontSize: 9, marginTop: 4 }}>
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
  frameImage: {
    width: '100%',
    height: '100%',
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
