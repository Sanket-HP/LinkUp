import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { AnimatedAvatar } from './AnimatedAvatar';
import { AVATAR_REGISTRY } from '../../constants/avatarRegistry';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { triggerHaptic } from '../../utils/haptics';

interface AvatarSelectorModalProps {
  visible: boolean;
  selectedAvatarId: string;
  onSelectAvatar: (avatarId: string) => void;
  onClose: () => void;
}

const CATEGORIES = ['All', 'Minimal', 'Cyber', 'Neon', 'Nature', 'Space', 'Robot', 'Abstract', 'Professional'];

export const AvatarSelectorModal: React.FC<AvatarSelectorModalProps> = ({
  visible,
  selectedAvatarId,
  onSelectAvatar,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [activeCategory, setActiveCategory] = useState('All');

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const numColumns = width < 380 ? 3 : width > 600 ? 5 : 4;

  const filteredAvatars = AVATAR_REGISTRY.filter(
    (a) => activeCategory === 'All' || a.category === activeCategory
  );

  const handleSelect = (id: string) => {
    triggerHaptic('light');
    onSelectAvatar(id);
  };

  const topPadding = Math.max(insets.top, spacing.md);
  const bottomPadding = Math.max(insets.bottom + spacing.xl, spacing.xxl);

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: themeColors.background }]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close avatar selector">
            <Icon name="close" size={24} color={themeColors.text} />
          </TouchableOpacity>
          <AppText variant="lg" weight="bold">
            Choose Your Avatar
          </AppText>
          <TouchableOpacity onPress={onClose} style={styles.doneBtn} accessibilityLabel="Done selecting avatar">
            <AppText variant="sm" weight="bold" colorKey="primary">
              Done
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Category Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => {
                  triggerHaptic('light');
                  setActiveCategory(cat);
                }}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor:
                      activeCategory === cat ? themeColors.primary : themeColors.surfaceVariant,
                  },
                ]}
              >
                <AppText
                  variant="xs"
                  weight={activeCategory === cat ? 'bold' : 'medium'}
                  style={{
                    color: activeCategory === cat ? '#FFFFFF' : themeColors.textSecondary,
                  }}
                >
                  {cat}
                </AppText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Avatar Grid */}
        <ScrollView contentContainerStyle={[styles.gridContent, { paddingBottom: bottomPadding }]}>
          <View style={styles.gridRow}>
            {filteredAvatars.map((item) => {
              const isSelected = selectedAvatarId === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  onPress={() => handleSelect(item.id)}
                  accessibilityLabel={`Select avatar ${item.name}`}
                  style={[
                    styles.avatarGridItem,
                    {
                      width: `${100 / numColumns - 3}%`,
                      borderColor: isSelected ? themeColors.primary : themeColors.border,
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(59, 130, 246, 0.15)'
                          : 'rgba(59, 130, 246, 0.08)'
                        : themeColors.surface,
                    },
                  ]}
                >
                  <AnimatedAvatar avatarId={item.id} size={54} />
                  <AppText variant="xs" weight={isSelected ? 'bold' : 'medium'} align="center" style={{ marginTop: 6 }}>
                    {item.name}
                  </AppText>
                  {isSelected && (
                    <View style={[styles.selectedCheck, { backgroundColor: themeColors.primary }]}>
                      <Icon name="check" size={10} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>
    </Modal>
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
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  closeBtn: {
    padding: spacing.xs,
  },
  doneBtn: {
    padding: spacing.xs,
  },
  tabsContainer: {
    paddingVertical: spacing.sm,
  },
  tabsScroll: {
    paddingHorizontal: spacing.md,
  },
  tabChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    marginRight: spacing.xs,
  },
  gridContent: {
    paddingHorizontal: spacing.md,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  avatarGridItem: {
    margin: '1.5%',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xs,
    minHeight: 110,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  selectedCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
