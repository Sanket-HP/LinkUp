import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import { AppText } from '../common/AppText';
import { AppButton } from '../common/AppButton';
import { Icon } from '../common/Icon';
import { MessageDeliveryStatus } from './MessageDeliveryStatus';
import { Message } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTimestamp, formatBytes } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

interface MessageDeliveryDetailsProps {
  visible: boolean;
  message: Message | null;
  onClose: () => void;
  onRetry?: (message: Message) => void;
}

export const MessageDeliveryDetails: React.FC<MessageDeliveryDetailsProps> = ({
  visible,
  message,
  onClose,
  onRetry,
}) => {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  if (!message) return null;

  const currentStatus =
    message.status === 'delivered' ? 'received' : message.status === 'read' ? 'opened' : message.status;

  const handleRetry = () => {
    triggerHaptic('medium');
    onClose();
    if (onRetry) {
      onRetry(message);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheetContainer,
            { backgroundColor: themeColors.surface, borderTopColor: themeColors.border },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={[styles.handleBar, { backgroundColor: themeColors.border }]} />

          {/* Header */}
          <View style={styles.headerRow}>
            <AppText variant="md" weight="bold">
              Message Details
            </AppText>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Icon name="close" size={18} color={themeColors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Message Content Preview */}
          <View style={[styles.previewCard, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
            <AppText variant="sm" numberOfLines={3} style={{ color: themeColors.text }}>
              {message.text || message.content || message.fileName || 'Attachment Payload'}
            </AppText>
            {message.fileSize ? (
              <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 4 }}>
                Size: {formatBytes(message.fileSize)}
              </AppText>
            ) : null}
          </View>

          {/* Delivery Lifecycle Timeline */}
          <View style={styles.timelineSection}>
            <AppText variant="xs" colorKey="textMuted" style={{ marginBottom: spacing.sm, letterSpacing: 0.5 }}>
              DELIVERY TIMELINE
            </AppText>

            {/* Created */}
            <View style={styles.timelineRow}>
              <View style={styles.timelineIconBox}>
                <Icon name="check" size={14} color="#10B981" />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="sm" weight="semiBold">Created</AppText>
                <AppText variant="xs" colorKey="textMuted">{formatTimestamp(message.timestamp)}</AppText>
              </View>
            </View>

            {/* Sent */}
            <View style={styles.timelineRow}>
              <View style={styles.timelineIconBox}>
                <MessageDeliveryStatus status="sent" compact={false} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="sm" weight="semiBold">Sent</AppText>
                <AppText variant="xs" colorKey="textMuted">
                  {message.sentAt ? formatTimestamp(message.sentAt) : currentStatus === 'queued' || currentStatus === 'sending' ? 'Waiting to send...' : formatTimestamp(message.timestamp)}
                </AppText>
              </View>
            </View>

            {/* Received */}
            <View style={styles.timelineRow}>
              <View style={styles.timelineIconBox}>
                <MessageDeliveryStatus status={currentStatus === 'received' || currentStatus === 'opened' ? 'received' : 'sent'} compact={false} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="sm" weight="semiBold">Received by recipient device</AppText>
                <AppText variant="xs" colorKey="textMuted">
                  {message.receivedAt || message.deliveredAt
                    ? formatTimestamp(message.receivedAt || message.deliveredAt || Date.now())
                    : 'Waiting for device delivery...'}
                </AppText>
              </View>
            </View>

            {/* Opened */}
            <View style={styles.timelineRow}>
              <View style={styles.timelineIconBox}>
                <MessageDeliveryStatus status={currentStatus === 'opened' ? 'opened' : 'sent'} compact={false} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="sm" weight="semiBold">Opened by recipient</AppText>
                <AppText variant="xs" colorKey="textMuted">
                  {message.openedAt || message.readAt
                    ? formatTimestamp(message.openedAt || message.readAt || Date.now())
                    : 'Waiting for recipient to view message...'}
                </AppText>
              </View>
            </View>
          </View>

          {/* Security & Route Info */}
          <View style={[styles.infoBox, { backgroundColor: themeColors.surfaceVariant, borderColor: themeColors.border }]}>
            <View style={styles.infoRow}>
              <AppText variant="xs" colorKey="textMuted">Delivery Route</AppText>
              <AppText variant="xs" weight="bold" colorKey="primary">Nearby P2P Direct</AppText>
            </View>
            <View style={[styles.infoRow, { marginTop: 4 }]}>
              <AppText variant="xs" colorKey="textMuted">Security</AppText>
              <AppText variant="xs" weight="bold" style={{ color: '#10B981' }}>ECDH AEAD Encrypted</AppText>
            </View>
          </View>

          {/* Failure Alert & Retry */}
          {currentStatus === 'failed' && (
            <View style={styles.failureContainer}>
              <AppText variant="xs" weight="bold" style={{ color: '#EF4444', marginBottom: spacing.xs }}>
                Failure Reason: {message.deliveryError || 'Unable to reach recipient over Nearby P2P mesh.'}
              </AppText>
              <AppButton title="Retry Transmission" onPress={handleRetry} variant="primary" size="md" fullWidth />
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  closeBtn: {
    padding: 4,
  },
  previewCard: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  timelineSection: {
    marginBottom: spacing.md,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  timelineIconBox: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBox: {
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  failureContainer: {
    marginTop: spacing.xs,
  },
});
