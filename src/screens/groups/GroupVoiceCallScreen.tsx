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
import { useSettingsStore } from '../../store/settingsStore';
import { colors, radius, spacing } from '../../theme';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'GroupVoiceCall'>;

export const GroupVoiceCallScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { groupId } = route.params;

  const group = useGroupStore((s) => s.groups.find((g) => g.groupId === groupId));
  const activeCall = useGroupCallStore((s) => s.activeGroupCall);
  const endGroupCall = useGroupCallStore((s) => s.endGroupCall);

  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const handleEndCall = async () => {
    triggerHaptic('medium');
    await endGroupCall();
    navigation.goBack();
  };

  const topPadding = Math.max(insets.top, 16);
  const bottomPadding = Math.max(insets.bottom, 24);
  const contentWidth = Math.min(width * 0.92, 480);

  return (
    <View style={[styles.container, { backgroundColor: '#0F172A', paddingTop: topPadding, paddingBottom: bottomPadding }]}>
      {/* Header */}
      <View style={styles.header}>
        <AppText variant="lg" weight="bold" style={{ color: '#FFFFFF' }}>
          Group Voice Call
        </AppText>
        <AppText variant="xs" style={{ color: '#94A3B8', marginTop: 2 }}>
          {group?.name || 'Mesh Group'} • Offline Encrypted P2P
        </AppText>
      </View>

      {/* Main Avatar & Status */}
      <View style={[styles.callCard, { width: contentWidth }]}>
        <View style={styles.avatarPulseWrapper}>
          <AppAvatar name={group?.name || 'Group'} uri={group?.avatar} size={110} />
        </View>

        <AppText variant="xl" weight="bold" style={{ color: '#FFFFFF', marginTop: spacing.lg }}>
          {group?.name || 'LinkUp Group'}
        </AppText>

        <AppText variant="sm" weight="semiBold" style={{ color: '#10B981', marginTop: spacing.xs }}>
          {activeCall?.status === 'active' ? 'Active Group Audio Session' : 'Connecting to P2P Nodes...'}
        </AppText>

        {/* Participant List */}
        <View style={styles.participantSection}>
          <AppText variant="xs" weight="bold" style={{ color: '#64748B', marginBottom: spacing.xs }}>
            PARTICIPANTS ({activeCall?.participants.length || group?.members.length || 1})
          </AppText>

          <FlatList
            data={activeCall?.participants || group?.members.map((m) => ({ userId: m.userId, displayName: m.displayName, joinedAt: Date.now() }))}
            keyExtractor={(item) => item.userId}
            numColumns={3}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <View style={styles.participantTile}>
                <AppAvatar name={item.displayName} size={40} />
                <AppText variant="xs" style={{ color: '#E2E8F0', marginTop: 4 }} numberOfLines={1}>
                  {item.displayName}
                </AppText>
              </View>
            )}
          />
        </View>
      </View>

      {/* Call Controls Bar */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setIsMuted(!isMuted);
          }}
          style={[styles.controlBtn, { backgroundColor: isMuted ? '#EF4444' : '#334155' }]}
        >
          <Icon name={isMuted ? 'mic-off' : 'mic'} size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity onPress={handleEndCall} style={[styles.controlBtn, styles.endCallBtn]}>
          <Icon name="phone-off" size={28} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setIsSpeakerOn(!isSpeakerOn);
          }}
          style={[styles.controlBtn, { backgroundColor: isSpeakerOn ? '#3B82F6' : '#334155' }]}
        >
          <Icon name={isSpeakerOn ? 'volume-2' : 'phone'} size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: spacing.md,
  },
  callCard: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPulseWrapper: {
    padding: 12,
    borderRadius: 75,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
  },
  participantSection: {
    marginTop: spacing.xl,
    width: '100%',
    alignItems: 'center',
  },
  participantTile: {
    alignItems: 'center',
    margin: spacing.xs,
    width: 80,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  controlBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.md,
  },
  endCallBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#EF4444',
  },
});
