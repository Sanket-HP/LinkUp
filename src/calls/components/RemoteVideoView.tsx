import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';

interface RemoteVideoViewProps {
  peerName: string;
  peerAvatar?: string;
  isConnected: boolean;
}

export const RemoteVideoView: React.FC<RemoteVideoViewProps> = ({ peerName, peerAvatar, isConnected }) => {
  return (
    <View style={styles.container}>
      {isConnected ? (
        <View style={styles.activeVideoSurface}>
          <Icon name="camera" size={48} color="rgba(255,255,255,0.4)" />
          <AppText
            variant="sm"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ color: 'rgba(255,255,255,0.7)', marginTop: 8, paddingHorizontal: 24 }}
          >
            Live Video Stream from {peerName}
          </AppText>
        </View>
      ) : (
        <View style={styles.privacySurface}>
          <AppAvatar name={peerName} uri={peerAvatar} size={110} />
          <AppText
            variant="md"
            weight="bold"
            numberOfLines={1}
            ellipsizeMode="tail"
            style={{ color: '#FFFFFF', marginTop: 12, paddingHorizontal: 24 }}
          >
            {peerName}
          </AppText>
          <AppText variant="xs" style={{ color: 'rgba(255,255,255,0.6)', marginTop: 4 }}>
            Camera Off / Connecting...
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
  activeVideoSurface: {
    flex: 1,
    width: '100%',
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacySurface: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
