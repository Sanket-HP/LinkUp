import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  AccessibilityInfo,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon, IconName } from '../../components/common/Icon';

import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useAppStore } from '../../store/appStore';
import { BRAND_ASSETS } from '../../constants/assets';
import { triggerHaptic } from '../../utils/haptics';
import { responsiveFontSize } from '../../utils/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

interface OnboardingSlide {
  id: string;
  icon: IconName;
  title: string;
  description: string;
  badge: string;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: '1',
    icon: 'nearby',
    title: 'Connect Nearby',
    description:
      'Your public LinkUp identity can be discovered by nearby peers. Private keys and private messages are never broadcast.',
    badge: 'P2P Discovery',
  },
  {
    id: '2',
    icon: 'wifi',
    title: 'Chat Offline',
    description:
      'Offline-first P2P messaging designed for robust communication when cellular signal or internet access is completely unavailable.',
    badge: 'Offline-first P2P',
  },
  {
    id: '3',
    icon: 'shield',
    title: 'Your Data Stays With You',
    description:
      'Messages and profile data are stored locally on your device hardware. Nearby communication does not require cloud messaging.',
    badge: 'Local Persistence',
  },
];

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const flatListRef = useRef<FlatList>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const scrollX = useRef(new Animated.Value(0)).current;

  const setOnboardingCompleted = useAppStore((s) => s.setOnboardingCompleted);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const isSmallScreen = screenHeight < 680 || screenWidth < 360;
  const isTablet = screenWidth >= 600;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );
    return () => subscription.remove();
  }, []);

  const handleFinish = async () => {
    triggerHaptic('medium');
    await setOnboardingCompleted(true);
    navigation.replace('ProfileSetup');
  };

  const handleNext = () => {
    triggerHaptic('light');
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: !reduceMotion,
      });
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => {
    triggerHaptic('light');
    handleFinish();
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const newIndex = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < SLIDES.length) {
      triggerHaptic('light');
      setCurrentIndex(newIndex);
    }
  };

  const topPadding = Math.max(insets.top, spacing.md);
  const bottomPadding = Math.max(insets.bottom, spacing.md);

  const illustrationSize = isSmallScreen ? 150 : isTablet ? 260 : 200;
  const circleSize = isSmallScreen ? 110 : isTablet ? 180 : 140;

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <View style={styles.brandHeaderRow}>
          <View style={[styles.logoContainer, { backgroundColor: themeColors.surfaceVariant }]}>
            <Image source={BRAND_ASSETS.smallAppMark} style={styles.headerLogo} resizeMode="contain" />
          </View>
          <AppText variant="md" weight="bold" colorKey="primary" style={styles.brandName}>
            LinkUp
          </AppText>
        </View>

        {currentIndex < SLIDES.length - 1 ? (
          <TouchableOpacity
            onPress={handleSkip}
            style={styles.skipBtn}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
          >
            <AppText variant="sm" weight="semiBold" colorKey="textMuted">
              Skip
            </AppText>
          </TouchableOpacity>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      {/* Main Slides */}
      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleScrollEnd}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true }
        )}
        getItemLayout={(_, index) => ({
          length: screenWidth,
          offset: screenWidth * index,
          index,
        })}
        renderItem={({ item, index }) => {
          const inputRange = [
            (index - 1) * screenWidth,
            index * screenWidth,
            (index + 1) * screenWidth,
          ];

          const iconTranslateX = scrollX.interpolate({
            inputRange,
            outputRange: [50, 0, -50],
            extrapolate: 'clamp',
          });

          const iconScale = scrollX.interpolate({
            inputRange,
            outputRange: [0.75, 1, 0.75],
            extrapolate: 'clamp',
          });

          const contentOpacity = scrollX.interpolate({
            inputRange,
            outputRange: [0.25, 1, 0.25],
            extrapolate: 'clamp',
          });

          const contentTranslateY = scrollX.interpolate({
            inputRange,
            outputRange: [20, 0, 20],
            extrapolate: 'clamp',
          });

          return (
            <View style={[styles.slide, { width: screenWidth }]}>
              {/* Illustration */}
              <Animated.View
                style={[
                  styles.illustrationWrapper,
                  {
                    width: illustrationSize,
                    height: illustrationSize,
                    transform: [{ translateX: iconTranslateX }],
                  },
                ]}
              >
                <Animated.View
                  style={[
                    styles.illustrationGlow,
                    {
                      width: illustrationSize - 30,
                      height: illustrationSize - 30,
                      borderRadius: (illustrationSize - 30) / 2,
                      backgroundColor: themeColors.primaryContainer,
                      transform: [{ scale: iconScale }],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.illustrationCircle,
                    {
                      width: circleSize,
                      height: circleSize,
                      borderRadius: circleSize / 2,
                      backgroundColor: themeColors.primaryContainer,
                      borderColor: themeColors.border,
                      transform: [{ scale: iconScale }],
                    },
                  ]}
                >
                  <Icon name={item.icon} size={isSmallScreen ? 48 : 64} color={themeColors.primary} />
                </Animated.View>
              </Animated.View>

              {/* Text content */}
              <Animated.View
                style={[
                  styles.textContent,
                  {
                    opacity: contentOpacity,
                    transform: [{ translateY: contentTranslateY }],
                  },
                ]}
              >
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: themeColors.surfaceVariant,
                      borderColor: themeColors.border,
                    },
                  ]}
                >
                  <View style={[styles.badgeDot, { backgroundColor: themeColors.primary }]} />
                  <AppText variant="xs" weight="bold" colorKey="primary">
                    {item.badge}
                  </AppText>
                </View>

                <AppText
                  variant={isSmallScreen ? 'xl' : 'xxl'}
                  weight="bold"
                  align="center"
                  style={styles.title}
                >
                  {item.title}
                </AppText>

                <AppText
                  variant="sm"
                  colorKey="textSecondary"
                  align="center"
                  style={[styles.description, { maxWidth: Math.min(screenWidth - 48, 420) }]}
                >
                  {item.description}
                </AppText>
              </Animated.View>
            </View>
          );
        }}
      />

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: bottomPadding }]}>
        <View style={styles.paginationContainer}>
          {SLIDES.map((_, index) => {
            const inputRange = [
              (index - 1) * screenWidth,
              index * screenWidth,
              (index + 1) * screenWidth,
            ];

            const dotWidth = scrollX.interpolate({
              inputRange,
              outputRange: [8, 28, 8],
              extrapolate: 'clamp',
            });

            const dotOpacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.35, 1, 0.35],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={index}
                style={[
                  styles.indicatorDot,
                  {
                    width: dotWidth,
                    opacity: dotOpacity,
                    backgroundColor: themeColors.primary,
                  },
                ]}
              />
            );
          })}
        </View>

        <AppText variant="xs" colorKey="textMuted" align="center" style={styles.progressText}>
          {currentIndex + 1} of {SLIDES.length}
        </AppText>

        <AppButton
          title={currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          fullWidth
          size={isSmallScreen ? 'md' : 'lg'}
          rightIcon={
            <Icon
              name="send"
              size={16}
              color={isDark ? themeColors.textOnPrimary : '#FFFFFF'}
            />
          }
        />

        <AppText variant="xs" colorKey="textMuted" align="center" style={styles.swipeHint}>
          Swipe to explore
        </AppText>
      </View>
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
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
  brandHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoContainer: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    width: 26,
    height: 26,
    borderRadius: 7,
  },
  brandName: {
    marginLeft: spacing.xs,
    letterSpacing: 0.3,
  },
  skipBtn: {
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipPlaceholder: {
    width: 55,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  illustrationWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  illustrationGlow: {
    position: 'absolute',
    opacity: 0.35,
  },
  illustrationCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  textContent: {
    width: '100%',
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs,
  },
  title: {
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
    letterSpacing: -0.3,
  },
  description: {
    lineHeight: 22,
    paddingHorizontal: spacing.xs,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 14,
    marginBottom: spacing.xxs,
  },
  indicatorDot: {
    height: 7,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  progressText: {
    marginBottom: spacing.xs,
  },
  swipeHint: {
    marginTop: spacing.xs,
  },
});