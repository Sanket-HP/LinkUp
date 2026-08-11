import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AppText } from '../common/AppText';
import { AppAvatar } from '../common/AppAvatar';
import { StatusBadge } from '../common/StatusBadge';
import { AppCard } from '../common/AppCard';
import { Icon } from '../common/Icon';
import { NearbyPeer } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { formatDistance, formatSignalStrength } from '../../utils/formatters';

interface NearbyUserCardProps {
  peer: NearbyPeer;
  onPress: (peer: NearbyPeer) => void;
  onMessagePress: (peer: NearbyPeer) => void;
  horizontal?: boolean;
}

export const NearbyUserCard: React.FC<NearbyUserCardProps> = ({
  peer,
  onPress,
  onMessagePress,
  horizontal = false,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  if (horizontal) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => onPress(peer)}
        style={[
          styles.horizontalCard,
          { backgroundColor: themeColors.card, borderColor: themeColors.border },
        ]}
      >
        <AppAvatar name={peer.name} uri={peer.avatar} status={peer.status} size={52} />
        <AppText variant="sm" weight="bold" numberOfLines={1} style={styles.horizontalName}>
          {peer.name}
        </AppText>
        <AppText variant="xs" colorKey="textMuted">
          {formatDistance(peer.distanceMeters)} away
        </AppText>
      </TouchableOpacity>
    );
  }

  return (
    <AppCard onPress={() => onPress(peer)} style={styles.verticalCard}>
      <View style={styles.row}>
        <AppAvatar name={peer.name} uri={peer.avatar} status={peer.status} size={48} />

        <View style={styles.infoContainer}>
          <View style={styles.nameRow}>
            <AppText variant="md" weight="bold" numberOfLines={1} style={styles.name}>
              {peer.name}
            </AppText>
            <StatusBadge status={peer.status} />
          </View>

          <AppText variant="xs" colorKey="textSecondary" numberOfLines={1}>
            {peer.username}
          </AppText>

          <View style={styles.metaRow}>
            <Icon name="nearby" size={12} color={themeColors.primary} />
            <AppText variant="xs" colorKey="textMuted" style={styles.metaText}>
              Nearby · {formatDistance(peer.distanceMeters)}
            </AppText>
            <AppText variant="xs" colorKey="textMuted">
              · {formatSignalStrength(peer.signalStrength)}
            </AppText>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => onMessagePress(peer)}
          style={[styles.messageBtn, { backgroundColor: themeColors.primaryContainer }]}
        >
          <Icon name="messages" size={18} color={themeColors.primary} />
        </TouchableOpacity>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  horizontalCard: {
    width: 110,
    padding: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
    marginRight: spacing.sm,
    borderWidth: 1,
  },
  horizontalName: {
    marginTop: spacing.xs,
    marginBottom: spacing.xxs,
  },
  verticalCard: {
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoContainer: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xxs,
  },
  name: {
    marginRight: spacing.xs,
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  metaText: {
    marginLeft: spacing.xxs,
  },
  messageBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
