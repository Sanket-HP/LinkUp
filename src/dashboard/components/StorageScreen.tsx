import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon } from '../../components/common/Icon';
import mediaStorageService from '../../media/services/MediaStorageService';
import mediaQueueService from '../../media/services/MediaQueueService';
import { formatBytes } from '../../utils/formatters';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';

interface StorageScreenProps {
  onClose: () => void;
}

export const StorageScreen: React.FC<StorageScreenProps> = ({ onClose }) => {
  const [photoBytes, setPhotoBytes] = useState(0);
  const [docBytes, setDocBytes] = useState(0);
  const [voiceBytes, setVoiceBytes] = useState(0);
  const [tempBytes, setTempBytes] = useState(0);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const refreshStorageMetrics = async () => {
    const list = mediaQueueService.getAllTransfers();
    let pBytes = 0;
    let dBytes = 0;
    let vBytes = 0;
    let tBytes = 0;

    for (const item of list) {
      if (item.status === 'completed') {
        if (item.mimeType.startsWith('image/')) pBytes += item.totalBytes;
        else if (item.mimeType.startsWith('audio/')) vBytes += item.totalBytes;
        else dBytes += item.totalBytes;
      } else {
        tBytes += item.transferredBytes;
      }
    }

    setPhotoBytes(pBytes);
    setDocBytes(dBytes);
    setVoiceBytes(vBytes);
    setTempBytes(tBytes);
  };

  useEffect(() => {
    refreshStorageMetrics();
  }, []);

  const handleClearTempStorage = async () => {
    mediaStorageService.cleanTempFiles();
    refreshStorageMetrics();
  };

  const totalBytes = photoBytes + docBytes + voiceBytes + tempBytes;

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          Storage Dashboard
        </AppText>
        <TouchableOpacity onPress={refreshStorageMetrics}>
          <Icon name="refresh" size={20} color={themeColors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Total Storage Usage Card */}
        <View style={[styles.card, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
          <AppText variant="xs" colorKey="textMuted">
            TOTAL LINKUP LOCAL DISK USAGE
          </AppText>
          <AppText variant="xxl" weight="bold" colorKey="primary" style={{ marginTop: 4 }}>
            {formatBytes(totalBytes)}
          </AppText>

          {/* Breakdown Rows */}
          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              📷 PHOTOS & IMAGES
            </AppText>
            <AppText variant="sm" weight="bold">
              {formatBytes(photoBytes)}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              📄 DOCUMENTS & FILES
            </AppText>
            <AppText variant="sm" weight="bold">
              {formatBytes(docBytes)}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              🎙️ VOICE NOTES
            </AppText>
            <AppText variant="sm" weight="bold">
              {formatBytes(voiceBytes)}
            </AppText>
          </View>

          <View style={styles.metricRow}>
            <AppText variant="xs" colorKey="textMuted">
              ⏳ TEMP STAGING CACHE
            </AppText>
            <AppText variant="sm" weight="bold" style={{ color: '#F59E0B' }}>
              {formatBytes(tempBytes)}
            </AppText>
          </View>
        </View>

        <AppButton
          title="Clear Temporary Staging Cache"
          onPress={handleClearTempStorage}
          variant="secondary"
          style={{ marginTop: spacing.lg }}
        />

        <AppButton
          title="Done"
          onPress={onClose}
          variant="primary"
          style={{ marginTop: spacing.md }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  card: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.lg,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.08)',
  },
});
