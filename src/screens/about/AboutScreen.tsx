import React, { useEffect, useRef } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert, Image, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { SettingsItem } from '../../components/settings/SettingsItem';
import { Icon } from '../../components/common/Icon';
import { colors, radius, spacing } from '../../theme';
import { useSettingsStore } from '../../store/settingsStore';
import { BRAND_ASSETS } from '../../constants/assets';
import { fadeIn, slideUp } from '../../utils/animations';

type Props = NativeStackScreenProps<RootStackParamList, 'About'>;

export const AboutScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    fadeIn(fadeAnim, 250).start();
    slideUp(slideAnim, 20, 280).start();
  }, []);

  const handleOpenDoc = (title: string, text: string) => {
    Alert.alert(title, text);
  };

  const topPadding = Math.max(insets.top, 16);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: themeColors.surface, borderBottomColor: themeColors.border }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Icon name="back" size={22} color={themeColors.text} />
        </TouchableOpacity>
        <AppText variant="lg" weight="bold">
          About LinkUp
        </AppText>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* App Hero Box */}
          <View style={styles.heroBox}>
            <View style={styles.logoBox}>
              <Image source={BRAND_ASSETS.smallAppMark} style={styles.heroLogo} resizeMode="contain" />
            </View>
            <AppText variant="xxl" weight="bold" colorKey="primary" style={styles.brandName}>
              LinkUp
            </AppText>
            <AppText variant="sm" colorKey="textSecondary" align="center" style={styles.tagline}>
              Connect Nearby. Chat Anywhere.
            </AppText>
            <View style={[styles.versionBadge, { backgroundColor: themeColors.surfaceVariant }]}>
              <AppText variant="xs" weight="semiBold" colorKey="textMuted">
                Version 1.0.0 (Build 100)
              </AppText>
            </View>
          </View>

          {/* Tech Stack Info */}
          <View style={[styles.techCard, { backgroundColor: themeColors.card, borderColor: themeColors.border }]}>
            <AppText variant="xs" colorKey="textMuted" style={{ letterSpacing: 0.5, marginBottom: spacing.xs }}>
              ARCHITECTURE & STACK
            </AppText>
            <AppText variant="sm" colorKey="text" style={{ lineHeight: 22 }}>
              Built with React Native CLI, TypeScript, Zustand, SQLite local persistence, Android Keystore, and modular nearby P2P transports.
            </AppText>
          </View>

          {/* Legal & Docs */}
          <AppText variant="xs" weight="bold" colorKey="textMuted" style={styles.sectionTitle}>
            LEGAL & LICENSES
          </AppText>

          <SettingsItem
            icon="shield"
            title="Privacy Policy"
            subtitle="Zero-cloud storage & local privacy rules"
            onPress={() =>
              handleOpenDoc(
                'Privacy Policy',
                'LinkUp operates entirely offline. Profile information, conversation logs, and media files are stored strictly on your local device hardware and are never transmitted to external cloud servers.'
              )
            }
          />

          <SettingsItem
            icon="info"
            title="Terms of Service"
            subtitle="Peer-to-peer usage guidelines"
            onPress={() =>
              handleOpenDoc(
                'Terms of Service',
                'LinkUp is provided as an open offline-first mesh messaging tool. Users are responsible for local P2P broadcasts in compliance with regional communications regulations.'
              )
            }
          />

          <SettingsItem
            icon="storage"
            title="Open Source Licenses"
            subtitle="React Native, Zustand, React Navigation"
            onPress={() =>
              handleOpenDoc(
                'Open Source Licenses',
                'LinkUp utilizes open-source libraries under MIT licenses:\n- React Native\n- React Navigation\n- Zustand\n- AsyncStorage\n- React Native Safe Area Context'
              )
            }
          />

          <View style={styles.copyrightBox}>
            <AppText variant="xs" colorKey="textMuted" align="center">
              LinkUp Communications © 2026{'\n'}Designed for Decentralized Nearby Connectivity
            </AppText>
          </View>
        </Animated.View>
      </ScrollView>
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
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: spacing.xs,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  heroBox: {
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  logoBox: {
    width: 90,
    height: 90,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  heroLogo: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
  },
  brandName: {
    letterSpacing: 0.5,
    marginBottom: spacing.xxs,
  },
  tagline: {
    marginBottom: spacing.md,
  },
  versionBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
  },
  techCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  copyrightBox: {
    marginVertical: spacing.xl,
  },
});
