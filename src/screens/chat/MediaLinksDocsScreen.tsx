import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Modal,
  Linking,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { Icon } from '../../components/common/Icon';
import { useMessageStore } from '../../store/messageStore';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { formatTimestamp, formatBytes } from '../../utils/formatters';
import { triggerHaptic } from '../../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'MediaLinksDocs'>;

export const MediaLinksDocsScreen: React.FC<Props> = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { conversationId, peerName } = route.params;

  const [activeTab, setActiveTab] = useState<'media' | 'links' | 'docs' | 'audio'>('media');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const messagesMap = useMessageStore((s) => s.messagesMap);
  const conversationMessages = messagesMap[conversationId] || [];

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  // Media items (photos & videos)
  const mediaItems = conversationMessages.filter(
    (m) => m.type === 'image' || m.type === 'video' || (m.mediaUrl && !m.mediaUrl.endsWith('.pdf'))
  );

  // Link items (extracted URLs)
  const linkItems = conversationMessages.filter((m) => {
    const text = m.content || m.text || '';
    return text.match(/https?:\/\/[^\s]+/);
  });

  // Document items
  const docItems = conversationMessages.filter(
    (m) => m.type === 'file' || (m.mimeType && !m.mimeType.startsWith('image/') && !m.mimeType.startsWith('audio/'))
  );

  // Audio items (voice notes & music)
  const audioItems = conversationMessages.filter(
    (m) => m.type === 'audio' || (m.mimeType && m.mimeType.startsWith('audio/'))
  );

  const numColumns = width > 600 ? 4 : 3;
  const gridItemSize = (width - spacing.md * 2 - (numColumns - 1) * spacing.xs) / numColumns;
  const topPadding = Math.max(insets.top, 16);

  const extractUrl = (text: string) => {
    const match = text.match(/https?:\/\/[^\s]+/);
    return match ? match[0] : text;
  };

  const handleOpenLink = (url: string) => {
    triggerHaptic('medium');
    Linking.openURL(url).catch((err) => console.warn('Failed to open URL:', err));
  };

  const handleOpenDocument = (filePath?: string, uri?: string) => {
    triggerHaptic('medium');
    const target = uri || (filePath ? `file://${filePath}` : null);
    if (target) {
      Linking.openURL(target).catch((err) => console.warn('Failed to open document:', err));
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          {peerName} — Shared Files
        </AppText>
        <View style={{ width: 32 }} />
      </View>

      {/* 4 Tabs Header */}
      <View style={[styles.tabRow, { backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setActiveTab('media');
          }}
          style={[styles.tabItem, activeTab === 'media' && [styles.activeTab, { borderBottomColor: themeColors.primary }]]}
        >
          <AppText variant="xs" weight="bold" colorKey={activeTab === 'media' ? 'primary' : 'textMuted'}>
            Media ({mediaItems.length})
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setActiveTab('links');
          }}
          style={[styles.tabItem, activeTab === 'links' && [styles.activeTab, { borderBottomColor: themeColors.primary }]]}
        >
          <AppText variant="xs" weight="bold" colorKey={activeTab === 'links' ? 'primary' : 'textMuted'}>
            Links ({linkItems.length})
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setActiveTab('docs');
          }}
          style={[styles.tabItem, activeTab === 'docs' && [styles.activeTab, { borderBottomColor: themeColors.primary }]]}
        >
          <AppText variant="xs" weight="bold" colorKey={activeTab === 'docs' ? 'primary' : 'textMuted'}>
            Docs ({docItems.length})
          </AppText>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            triggerHaptic('light');
            setActiveTab('audio');
          }}
          style={[styles.tabItem, activeTab === 'audio' && [styles.activeTab, { borderBottomColor: themeColors.primary }]]}
        >
          <AppText variant="xs" weight="bold" colorKey={activeTab === 'audio' ? 'primary' : 'textMuted'}>
            Audio ({audioItems.length})
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {activeTab === 'media' && (
          <FlatList
            key={`grid_${numColumns}`}
            data={mediaItems}
            numColumns={numColumns}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.mediaGrid}
            renderItem={({ item }) => {
              const uri = item.mediaUrl || (item.filePath ? `file://${item.filePath}` : null);
              return (
                <TouchableOpacity
                  onPress={() => uri && setSelectedImage(uri)}
                  style={[styles.gridCell, { width: gridItemSize, height: gridItemSize }]}
                >
                  {uri ? (
                    <Image source={{ uri }} style={styles.cellImage} resizeMode="cover" />
                  ) : (
                    <View style={[styles.cellFallback, { backgroundColor: themeColors.surfaceVariant }]}>
                      <Icon name="camera" size={24} color={themeColors.textMuted} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Icon name="camera" size={48} color={themeColors.textMuted} />
                <AppText variant="sm" colorKey="textMuted" style={{ marginTop: spacing.md }}>
                  No media shared in this chat yet.
                </AppText>
              </View>
            }
          />
        )}

        {activeTab === 'links' && (
          <FlatList
            data={linkItems}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listPadding}
            renderItem={({ item }) => {
              const url = extractUrl(item.content || item.text || '');
              return (
                <TouchableOpacity
                  onPress={() => handleOpenLink(url)}
                  style={[styles.listItem, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
                >
                  <Icon name="send" size={20} color={themeColors.primary} style={{ marginRight: spacing.sm }} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="sm" weight="bold" colorKey="primary" numberOfLines={1}>
                      {url}
                    </AppText>
                    <AppText variant="xs" colorKey="textMuted" numberOfLines={2} style={{ marginTop: 2 }}>
                      {item.content || item.text}
                    </AppText>
                    <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 4, fontSize: 10 }}>
                      {formatTimestamp(item.timestamp)}
                    </AppText>
                  </View>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Icon name="send" size={48} color={themeColors.textMuted} />
                <AppText variant="sm" colorKey="textMuted" style={{ marginTop: spacing.md }}>
                  No links shared in this chat yet.
                </AppText>
              </View>
            }
          />
        )}

        {activeTab === 'docs' && (
          <FlatList
            data={docItems}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listPadding}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => handleOpenDocument(item.filePath, item.mediaUrl)}
                style={[styles.listItem, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
              >
                <Icon name="document" size={24} color={themeColors.primary} style={{ marginRight: spacing.sm }} />
                <View style={{ flex: 1 }}>
                  <AppText variant="sm" weight="bold" numberOfLines={1}>
                    {item.fileName || item.content || 'Document Attachment'}
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                    {formatBytes(item.fileSize || 0)} • {formatTimestamp(item.timestamp)}
                  </AppText>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Icon name="document" size={48} color={themeColors.textMuted} />
                <AppText variant="sm" colorKey="textMuted" style={{ marginTop: spacing.md }}>
                  No documents shared in this chat yet.
                </AppText>
              </View>
            }
          />
        )}

        {activeTab === 'audio' && (
          <FlatList
            data={audioItems}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listPadding}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => handleOpenDocument(item.filePath, item.mediaUrl)}
                style={[styles.listItem, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}
              >
                <Icon name="music" size={24} color="#EF4444" style={{ marginRight: spacing.sm }} />
                <View style={{ flex: 1 }}>
                  <AppText variant="sm" weight="bold" numberOfLines={1}>
                    {item.fileName || 'Voice Note / Audio'}
                  </AppText>
                  <AppText variant="xs" colorKey="textMuted" style={{ marginTop: 2 }}>
                    {item.duration ? `${item.duration}s • ` : ''}{formatBytes(item.fileSize || 0)} • {formatTimestamp(item.timestamp)}
                  </AppText>
                </View>
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Icon name="mic" size={48} color={themeColors.textMuted} />
                <AppText variant="sm" colorKey="textMuted" style={{ marginTop: spacing.md }}>
                  No audio notes shared in this chat yet.
                </AppText>
              </View>
            }
          />
        )}
      </View>

      {/* Fullscreen Media Viewer Modal */}
      <Modal visible={selectedImage !== null} transparent animationType="fade">
        <View style={styles.viewerModalContainer}>
          <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.viewerCloseBtn}>
            <Icon name="close" size={28} color="#FFFFFF" />
          </TouchableOpacity>
          {selectedImage && (
            <Image source={{ uri: selectedImage }} style={styles.fullscreenImage} resizeMode="contain" />
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  content: {
    flex: 1,
  },
  mediaGrid: {
    padding: spacing.md,
  },
  gridCell: {
    margin: spacing.xxs,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  cellImage: {
    width: '100%',
    height: '100%',
  },
  cellFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listPadding: {
    padding: spacing.md,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  emptyContainer: {
    padding: spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },
  viewerModalContainer: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerCloseBtn: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  fullscreenImage: {
    width: '100%',
    height: '80%',
  },
});

