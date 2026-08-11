import React from 'react';
import { View, TouchableOpacity, StyleSheet, Image, useWindowDimensions } from 'react-native';
import { AppText } from '../common/AppText';
import { Icon } from '../common/Icon';
import { Message, DeliveryStatus } from '../../models/types';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { format12HourTime } from '../../utils/formatters';

interface MessageBubbleProps {
  message: Message;
  onRetry?: (message: Message) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, onRetry }) => {
  const { width: screenWidth } = useWindowDimensions();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const isOutgoing = message.isOutgoing;
  const isAttachment =
    message.type === 'image' ||
    message.type === 'file' ||
    message.type === 'voice' ||
    message.type === 'location' ||
    !!message.attachment ||
    !!message.filePath;

  const renderStatusIcon = (status: DeliveryStatus) => {
    switch (status) {
      case 'queued':
      case 'sending':
        return <Icon name="clock" size={11} color={isOutgoing ? '#FFFFFF' : themeColors.textMuted} />;
      case 'sent':
        return <AppText variant="xs" style={{ color: isOutgoing ? '#FFFFFF' : themeColors.textMuted }}>✓</AppText>;
      case 'delivered':
        return <AppText variant="xs" style={{ color: isOutgoing ? '#FFFFFF' : themeColors.textMuted }}>✓✓</AppText>;
      case 'read':
        return <AppText variant="xs" style={{ color: isOutgoing ? '#FFFFFF' : themeColors.primary, fontWeight: 'bold' }}>✓✓</AppText>;
      case 'failed':
        return <Icon name="alert" size={12} color={themeColors.error} />;
      default:
        return null;
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'File';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const maxBubbleWidth = Math.min(Math.round(screenWidth * 0.82), 480);
  const imageWidth = Math.min(Math.round(screenWidth * 0.65), 240);

  const renderAttachmentContent = () => {
    const type = message.type || message.attachment?.type || 'file';
    const textColor = isOutgoing ? (isDark ? themeColors.textOnPrimary : '#FFFFFF') : themeColors.text;

    if (type === 'image' && message.mediaUrl) {
      return (
        <View style={[styles.imageCard, { width: imageWidth }]}>
          <Image source={{ uri: message.mediaUrl }} style={[styles.attachmentImage, { width: imageWidth }]} resizeMode="cover" />
          {message.text && message.text !== `Sent attachment: ${message.fileName}` && (
            <AppText variant="sm" color={textColor} style={{ marginTop: spacing.xs }}>
              {message.text}
            </AppText>
          )}
        </View>
      );
    }

    if (type === 'voice' || type === 'audio') {
      return (
        <View style={styles.voiceCard}>
          <View style={[styles.voicePlayBtn, { backgroundColor: isOutgoing ? 'rgba(255,255,255,0.2)' : themeColors.primary }]}>
            <Icon name="mic" size={16} color="#FFFFFF" />
          </View>
          <View style={{ marginLeft: spacing.xs, flex: 1, flexShrink: 1 }}>
            <AppText variant="sm" weight="bold" color={textColor} numberOfLines={1}>
              Voice Note ({message.duration ? `${message.duration}s` : 'Audio'})
            </AppText>
            <AppText variant="xs" color={isOutgoing ? 'rgba(255,255,255,0.8)' : themeColors.textMuted} numberOfLines={1}>
              Offline P2P Audio
            </AppText>
          </View>
        </View>
      );
    }

    // Default File Card
    return (
      <View style={styles.fileCard}>
        <View style={[styles.fileIconBox, { backgroundColor: isOutgoing ? 'rgba(255,255,255,0.2)' : themeColors.surface }]}>
          <Icon name="lock" size={18} color={isOutgoing ? '#FFFFFF' : themeColors.primary} />
        </View>
        <View style={{ marginLeft: spacing.xs, flex: 1, flexShrink: 1 }}>
          <AppText variant="sm" weight="bold" color={textColor} numberOfLines={1} ellipsizeMode="tail">
            {message.fileName || message.text || 'File Attachment'}
          </AppText>
          <AppText variant="xs" color={isOutgoing ? 'rgba(255,255,255,0.8)' : themeColors.textMuted} numberOfLines={1}>
            {formatFileSize(message.fileSize)} · P2P Direct
          </AppText>
        </View>
      </View>
    );
  };

  return (
    <View
      style={[
        styles.container,
        isOutgoing ? styles.outgoingContainer : styles.incomingContainer,
      ]}
    >
      <View
        style={[
          styles.bubble,
          { maxWidth: maxBubbleWidth },
          isOutgoing
            ? [styles.outgoingBubble, { backgroundColor: themeColors.primary }]
            : [styles.incomingBubble, { backgroundColor: themeColors.surfaceVariant }],
        ]}
      >
        {isAttachment ? (
          renderAttachmentContent()
        ) : (
          <AppText
            variant="md"
            color={isOutgoing ? (isDark ? themeColors.textOnPrimary : '#FFFFFF') : themeColors.text}
            style={styles.messageText}
          >
            {message.content || message.text}
          </AppText>
        )}

        {/* Transfer Progress Indicator */}
        {message.status === 'sending' && message.transferProgress !== undefined && (
          <View style={styles.progressContainer}>
            <View style={[styles.progressBar, { width: `${message.transferProgress}%`, backgroundColor: isOutgoing ? '#FFFFFF' : themeColors.primary }]} />
            <AppText variant="xs" style={{ fontSize: 9, color: isOutgoing ? '#FFFFFF' : themeColors.textMuted, marginTop: 2 }}>
              {isOutgoing ? `Sending ${message.transferProgress}%` : `Receiving ${message.transferProgress}%`}
            </AppText>
          </View>
        )}

        <View style={styles.footerRow}>
          <AppText
            variant="xs"
            color={
              isOutgoing
                ? isDark
                  ? 'rgba(15, 23, 42, 0.7)'
                  : 'rgba(255, 255, 255, 0.8)'
                : themeColors.textMuted
            }
            style={styles.timestampText}
          >
            {format12HourTime(message.timestamp)}
          </AppText>

          {isOutgoing && (
            <View style={styles.statusContainer}>
              {renderStatusIcon(message.status)}
            </View>
          )}
        </View>
      </View>

      {isOutgoing && message.status === 'failed' && (
        <TouchableOpacity
          onPress={() => onRetry && onRetry(message)}
          style={styles.retryButton}
          accessibilityRole="button"
          accessibilityLabel="Retry failed message"
        >
          <AppText variant="xs" colorKey="error" weight="medium">
            Transfer failed. Tap to retry
          </AppText>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing.xxs,
    width: '100%',
  },
  outgoingContainer: {
    alignItems: 'flex-end',
  },
  incomingContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  outgoingBubble: {
    borderBottomRightRadius: radius.xs,
  },
  incomingBubble: {
    borderBottomLeftRadius: radius.xs,
  },
  messageText: {
    marginBottom: spacing.xxs,
  },
  imageCard: {
    borderRadius: radius.md,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  attachmentImage: {
    height: 140,
    borderRadius: radius.sm,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    minWidth: 160,
  },
  fileIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    minWidth: 150,
  },
  voicePlayBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressContainer: {
    marginTop: spacing.xs,
    width: '100%',
  },
  progressBar: {
    height: 3,
    borderRadius: 1.5,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    alignSelf: 'flex-end',
    marginTop: spacing.xxs,
  },
  timestampText: {
    fontSize: 10,
  },
  statusContainer: {
    marginLeft: spacing.xs,
  },
  retryButton: {
    marginTop: spacing.xxs,
    paddingHorizontal: spacing.xs,
  },
});
