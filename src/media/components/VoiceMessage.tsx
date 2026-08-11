import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { MediaAttachment } from '../../models/types';
import { radius, spacing } from '../../theme';
import { formatDuration } from '../../utils/formatters';

interface VoiceMessageProps {
  attachment: MediaAttachment;
  isOutgoing: boolean;
}

export const VoiceMessage: React.FC<VoiceMessageProps> = ({ attachment, isOutgoing }) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const durationText = formatDuration(Math.round((attachment.durationMs || 3000) / 1000));

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  return (
    <View style={[styles.card, isOutgoing ? styles.outgoingCard : styles.incomingCard]}>
      <TouchableOpacity onPress={togglePlay} style={styles.playBtn}>
        <Icon name={isPlaying ? 'close' : 'check'} size={16} color="#FFFFFF" />
      </TouchableOpacity>

      <View style={styles.waveformBox}>
        <View style={styles.waveformBars}>
          {[40, 70, 30, 90, 60, 80, 50, 90, 40, 70, 30, 60].map((h, i) => (
            <View
              key={i}
              style={[
                styles.bar,
                { height: (h / 100) * 20 },
                { backgroundColor: isOutgoing ? 'rgba(255,255,255,0.7)' : '#64748B' },
              ]}
            />
          ))}
        </View>
        <AppText variant="xs" style={{ color: isOutgoing ? 'rgba(255,255,255,0.85)' : '#64748B', marginTop: 2, fontSize: 10 }}>
          {durationText}
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radius.md,
    minWidth: 160,
    maxWidth: 220,
    marginVertical: spacing.xxs,
  },
  outgoingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  incomingCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  waveformBox: {
    flex: 1,
  },
  waveformBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  bar: {
    width: 3,
    borderRadius: 1.5,
  },
});
