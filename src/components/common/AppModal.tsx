import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  Animated,
  useWindowDimensions,
  ScrollView,
} from 'react-native';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { colors, radius, shadows, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { fadeIn, fadeOut, slideUp } from '../../utils/animations';
import { triggerHaptic } from '../../utils/haptics';

interface AppModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const AppModal: React.FC<AppModalProps> = ({
  visible,
  onClose,
  title,
  children,
}) => {
  const { height } = useWindowDimensions();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (visible) {
      fadeIn(fadeAnim, 200).start();
      slideUp(slideAnim, 30, 220).start();
    } else {
      fadeOut(fadeAnim, 150).start();
    }
  }, [visible]);

  const handleClose = () => {
    triggerHaptic('light');
    onClose();
  };

  const maxModalHeight = Math.round(height * 0.82);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.backdrop, { backgroundColor: themeColors.overlay, opacity: fadeAnim }]}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View
              style={[
                styles.container,
                {
                  backgroundColor: themeColors.card,
                  maxHeight: maxModalHeight,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              {title && (
                <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
                  <AppText variant="lg" weight="bold" style={{ flex: 1 }} numberOfLines={1}>
                    {title}
                  </AppText>
                  <TouchableOpacity
                    onPress={handleClose}
                    style={styles.closeBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Close dialog"
                  >
                    <Icon name="plus" size={18} color={themeColors.textMuted} style={{ transform: [{ rotate: '45deg' }] }} />
                  </TouchableOpacity>
                </View>
              )}
              <ScrollView
                style={styles.scrollWrapper}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {children}
              </ScrollView>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  container: {
    width: '100%',
    maxWidth: 440,
    borderRadius: radius.xl,
    overflow: 'hidden',
    ...shadows.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  closeBtn: {
    padding: spacing.xs,
    marginLeft: spacing.xs,
  },
  scrollWrapper: {
    flexShrink: 1,
  },
  content: {
    padding: spacing.lg,
  },
});
