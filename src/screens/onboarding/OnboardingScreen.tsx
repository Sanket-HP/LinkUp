import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  Image,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { AppButton } from '../../components/common/AppButton';
import { Icon, IconName } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { useAppStore } from '../../store/appStore';
import { BRAND_ASSETS } from '../../constants/assets';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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
    description: 'Discover people around you without depending on traditional cloud messaging infrastructure.',
    badge: 'P2P Discovery',
  },
  {
    id: '2',
    icon: 'wifi',
    title: 'Chat Offline',
    description: 'Designed for robust communication even when cellular signal or internet access is completely unavailable.',
    badge: '100% Offline',
  },
  {
    id: '3',
    icon: 'shield',
    title: 'Your Data Stays With You',
    description: 'Conversations and your personal profile stay saved safely on your device.',
    badge: 'Zero Cloud Storage',
  },
];

export const OnboardingScreen: React.FC<Props> = ({ navigation }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const setOnboardingCompleted = useAppStore((s) => s.setOnboardingCompleted);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const handleFinish = async () => {
    await setOnboardingCompleted(true);
    navigation.replace('ProfileSetup');
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      handleFinish();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <View style={styles.header}>
        <View style={styles.brandHeaderRow}>
          <Image source={BRAND_ASSETS.smallAppMark} style={styles.headerLogo} resizeMode="contain" />
          <AppText variant="md" weight="bold" colorKey="primary" style={{ marginLeft: spacing.xs }}>
            LinkUp
          </AppText>
        </View>

        {currentIndex < SLIDES.length - 1 ? (
          <TouchableOpacity onPress={handleFinish} style={styles.skipBtn}>
            <AppText variant="sm" weight="medium" colorKey="textMuted">
              Skip
            </AppText>
          </TouchableOpacity>
        ) : (
          <View style={{ height: 32 }} />
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
          setCurrentIndex(newIndex);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
            <View style={[styles.illustrationCircle, { backgroundColor: themeColors.primaryContainer }]}>
              <Icon name={item.icon} size={70} color={themeColors.primary} />
            </View>

            <View style={[styles.badge, { backgroundColor: themeColors.surfaceVariant }]}>
              <AppText variant="xs" weight="semiBold" colorKey="primary">
                {item.badge}
              </AppText>
            </View>

            <AppText variant="xxl" weight="bold" align="center" style={styles.title}>
              {item.title}
            </AppText>

            <AppText variant="md" colorKey="textSecondary" align="center" style={styles.description}>
              {item.description}
            </AppText>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.indicatorRow}>
          {SLIDES.map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.indicatorDot,
                {
                  backgroundColor:
                    idx === currentIndex ? themeColors.primary : themeColors.border,
                  width: idx === currentIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        <AppButton
          title={currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          onPress={handleNext}
          fullWidth
          size="lg"
          rightIcon={
            currentIndex < SLIDES.length - 1 ? (
              <Icon name="send" size={16} color={isDark ? themeColors.textOnPrimary : '#FFFFFF'} />
            ) : undefined
          }
        />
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
    paddingTop: spacing.xl,
    height: 70,
  },
  brandHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogo: {
    width: 28,
    height: 28,
    borderRadius: 6,
  },
  skipBtn: {
    padding: spacing.xs,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  illustrationCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  title: {
    marginBottom: spacing.md,
  },
  description: {
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  indicatorDot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
});
