import React from 'react';
import { View, Modal, TouchableOpacity, StyleSheet, FlatList, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/common/AppText';
import { AppAvatar } from '../../components/common/AppAvatar';
import { Icon } from '../../components/common/Icon';
import { usePeerStore } from '../../store/peerStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

interface ParticipantSelectorModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ParticipantSelectorModal: React.FC<ParticipantSelectorModalProps> = ({ visible, onClose }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const peers = usePeerStore((s) => s.peers);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const topPadding = Math.max(insets.top, spacing.md);
  const bottomPadding = Math.max(insets.bottom, spacing.md);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={[styles.overlayContainer, { paddingTop: topPadding, paddingBottom: bottomPadding }]}>
        <View style={[styles.cardContainer, { backgroundColor: themeColors.surface, borderColor: themeColors.border, maxWidth: Math.min(width - 32, 420) }]}>
          {/* Modal Header */}
          <View style={[styles.headerRow, { borderBottomColor: themeColors.border }]}>
            <AppText variant="md" weight="bold">
              Add Call Participant
            </AppText>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Close participant selector">
              <Icon name="close" size={22} color={themeColors.text} />
            </TouchableOpacity>
          </View>

          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <Icon name="info" size={16} color="#3B82F6" style={{ marginRight: 6 }} />
            <AppText variant="xs" style={{ color: '#1E40AF', flex: 1 }}>
              Group calling is not available in the current direct P2P session.
            </AppText>
          </View>

          {/* Discovered / Connected Peer List */}
          <View style={{ maxHeight: 280, width: '100%', marginVertical: spacing.xs }}>
            {peers.length === 0 ? (
              <View style={styles.emptyBox}>
                <AppText variant="xs" colorKey="textMuted">
                  No additional P2P devices discovered nearby.
                </AppText>
              </View>
            ) : (
              <FlatList
                data={peers}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={[styles.peerRow, { borderColor: themeColors.border }]}>
                    <AppAvatar name={item.name} uri={item.avatar} size={40} />
                    <View style={styles.peerTextInfo}>
                      <AppText variant="sm" weight="bold" numberOfLines={1}>
                        {item.name}
                      </AppText>
                      <AppText variant="xs" colorKey="textSecondary" numberOfLines={1}>
                        {item.username || '@peer'}
                      </AppText>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        triggerHaptic('light');
                      }}
                      style={[styles.addBtn, { backgroundColor: themeColors.surfaceVariant }]}
                      accessibilityRole="button"
                      accessibilityLabel={`Add ${item.name} to call`}
                    >
                      <Icon name="plus" size={16} color={themeColors.primary} />
                    </TouchableOpacity>
                  </View>
                )}
              />
            )}
          </View>

          <TouchableOpacity onPress={onClose} style={[styles.doneBtn, { backgroundColor: themeColors.primary }]} accessibilityRole="button" accessibilityLabel="Done">
            <AppText variant="sm" weight="bold" style={{ color: '#FFFFFF' }}>
              Done
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlayContainer: {
    flex: 1,
    backgroundColor: 'rgba(9, 13, 22, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  cardContainer: {
    width: '100%',
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.md,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    padding: spacing.xs,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },
  emptyBox: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
  },
  peerTextInfo: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtn: {
    width: '100%',
    height: 44,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
});
