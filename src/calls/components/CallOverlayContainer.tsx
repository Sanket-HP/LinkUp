import React from 'react';
import { View } from 'react-native';
import { useCallStore } from '../store/callStore';
import { CallScreen } from './CallScreen';
import { VideoCallScreen } from './VideoCallScreen';
import { IncomingCallModal } from './IncomingCallModal';
import { usePeerStore } from '../../store/peerStore';

export const CallOverlayContainer: React.FC = () => {
  const activeCall = useCallStore((s) => s.activeCall);
  const peers = usePeerStore((s) => s.peers);

  if (!activeCall || activeCall.state === 'idle') return null;

  const peerId = activeCall.callerId === activeCall.receiverId ? activeCall.callerId : activeCall.receiverId;
  const peerObj = peers.find((p) => p.id === peerId || p.deviceId === peerId);
  const peerName = peerObj?.displayName || peerObj?.name || peerId;
  const peerAvatar = peerObj?.avatar;

  if (activeCall.state === 'ringing') {
    return <IncomingCallModal callerName={peerName} callerAvatar={peerAvatar} />;
  }

  if (activeCall.type === 'video') {
    return <VideoCallScreen peerName={peerName} peerAvatar={peerAvatar} />;
  }

  return <CallScreen peerName={peerName} peerAvatar={peerAvatar} />;
};
