import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, useWindowDimensions, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { useGroupStore } from '../../store/groupStore';
import { useGroupCallStore } from '../../store/groupCallStore';
import { useUserStore } from '../../store/userStore';
import { colors, radius, spacing } from '../../theme';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupVideoCall'>;

export const GroupVideoCallScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { groupId } = route.params;

  const user = useUserStore((s) => s.user);
  const group = useGroupStore((s) => s.groups.find((g) => g.groupId === groupId));
  const activeCall = useGroupCallStore((s) => s.activeGroupCall);
  const endGroupCall = useGroupCallStore((s) => s.endGroupCall);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isFrontCamera, setIsFrontCamera] = useState(true);

  const handleEndCall = async () => {
    triggerHaptic('medium');
    await endGroupCall();
    navigation.goBack();
  };

  const topPadding = Math.max(insets.top, 16);
  const bottomPadding = Math.max(insets.bottom, 24);

  const participants = activeCall?.participants || [
    { userId: user?.id || 'usr_me', displayName: user?.displayName || 'Me', joinedAt: Date.now() },
    ...(group?.members.filter((m) => m.userId !== user?.id).map((m) => ({ userId: m.userId, displayName: m.displayName, joinedAt: Date.now() })) || []),
  ];

  const numColumns = participants.length > 2 ? 2 : 1;

  return (
    <View style={[styles.container, { paddingTop: topPadding, paddingBottom: bottomPadding }]}>
      {/* Header Overlay */}
      <View style={styles.headerOverlay}>
        <AppText variant="md" weight="bold" style={{ color: '#FFFFFF' }}>
          {group?.name || 'Group Video Call'}
        </AppText>
        <AppText variant="xs" style={{ color: '#10B981', marginTop: 2 }}>
          {activeCall?.status === 'active' ? 'HD P2P Encrypted Video' : 'Connecting Mesh Stream...'}
        </AppText>
      </View>

      {/* Video Grid */}
      <View style={styles.gridContainer}>
        <FlatList
          data={participants}
          keyExtractor={(item) => item.userId}
          numColumns={numColumns}
          key={numColumns}
          contentContainerStyle={styles.gridContent}
          renderItem={({ item }) => {
            const isMe = item.userId === user?.id;

            return (
              <View style={[styles.videoTile, { backgroundColor: '#1E293B' }]}>
                <AppAvatar name={item.displayName} size={64} />
                <View style={styles.tileNameBadge}>
                  <AppText variant="xs" weight="bold" style={{ color: '#FFFFFF' }}>
                    {isMe ? 'You' : item.displayName}
                  </AppText>
                </View>
              </View>
            );
          }}
        />
      </View>

      {/* Video Call Controls */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setIsMuted(!isMuted);
          }}
          style={[styles.controlBtn, { backgroundColor: isMuted ? '#EF4444' : '#334155' }]}
        >
          <Icon name={isMuted ? 'mic-off' : 'mic'} size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setIsCameraOn(!isCameraOn);
          }}
          style={[styles.controlBtn, { backgroundColor: !isCameraOn ? '#EF4444' : '#334155' }]}
        >
          <Icon name={isCameraOn ? 'video' : 'video-off'} size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleEndCall} style={[styles.controlBtn, styles.endCallBtn]}>
          <Icon name="phone-off" size={26} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setIsFrontCamera(!isFrontCamera);
          }}
          style={[styles.controlBtn, { backgroundColor: '#334155' }]}
        >
          <Icon name="refresh" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090D16',
    justifyContent: 'space-between',
  },
  headerOverlay: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    zIndex: 10,
  },
  gridContainer: {
    flex: 1,
    marginVertical: spacing.sm,
  },
  gridContent: {
    paddingHorizontal: spacing.sm,
  },
  videoTile: {
    flex: 1,
    height: 180,
    margin: spacing.xs,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  tileNameBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  controlBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.xs,
  },
  endCallBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EF4444',
  },
});
