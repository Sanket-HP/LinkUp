import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import videoEngine from '../services/VideoEngine';

interface RemoteVideoViewProps {
  peerName: string;
  peerAvatar?: string;
  isConnected: boolean;
}

export const RemoteVideoView: React.FC<RemoteVideoViewProps> = ({ peerName, peerAvatar, isConnected }) => {
  const [remoteFrame, setRemoteFrame] = useState<string | null>(null);

  useEffect(() => {
    const unsub = videoEngine.subscribeRemoteFrame((frame) => {
      setRemoteFrame(frame);
    });
    return () => unsub();
  }, []);

  return (
    <View style={styles.container}>
      {isConnected && remoteFrame ? (
        <Image
          source={{ uri: `data:image/jpeg;base64,${remoteFrame}` }}
          style={styles.fullVideoFrame}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.privacySurface}>
          <AppAvatar name={peerName} uri={peerAvatar} size={110} />
          <AppText
            variant="md"
            weight="bold"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ color: '#FFFFFF', marginTop: 16, paddingHorizontal: 24 }}
          >
            {peerName}
          </AppText>
          <AppText variant="xs" style={{ color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>
            {isConnected ? 'Camera Off' : 'Connecting Stream...'}
          </AppText>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullVideoFrame: {
    width: '100%',
    height: '100%',
  },
  privacySurface: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
