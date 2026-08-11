import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { MediaAttachment } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { formatBytes } from '../../utils/formatters';

interface FileMessageProps {
  attachment: MediaAttachment;
  isOutgoing: boolean;
}

export const FileMessage: React.FC<FileMessageProps> = ({ attachment, isOutgoing }) => {
  const ext = attachment.fileName.split('.').pop()?.toUpperCase() || 'FILE';

  return (
    <TouchableOpacity style={[styles.card, isOutgoing ? styles.outgoingCard : styles.incomingCard]}>
      <View style={styles.iconContainer}>
        <Icon name="attachment" size={20} color="#FFFFFF" />
        <AppText variant="xs" weight="bold" style={styles.extBadge}>
          {ext}
        </AppText>
      </View>

      <View style={styles.detailsBox}>
        <AppText variant="sm" weight="bold" numberOfLines={1} style={{ color: isOutgoing ? '#FFFFFF' : '#0F172A' }}>
          {attachment.fileName}
        </AppText>
        <AppText variant="xs" style={{ color: isOutgoing ? 'rgba(255,255,255,0.75)' : '#64748B', marginTop: 2 }}>
          {formatBytes(attachment.sizeBytes)} · Tap to Open
        </AppText>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    minWidth: 180,
    maxWidth: 240,
    marginVertical: spacing.xxs,
  },
  outgoingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  incomingCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: radius.xs,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  extBadge: {
    fontSize: 7,
    color: '#FFFFFF',
    marginTop: -2,
  },
  detailsBox: {
    flex: 1,
  },
});
