import React, { useEffect } from 'react';
import { View, StyleSheet, Animated, Image } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { AppText } from '../../components/common/AppText';
import { colors, spacing } from '../../theme';
import { useAppStore } from '../../store/appStore';
import { useUserStore } from '../../store/userStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useConversationStore } from '../../store/conversationStore';
import { useMessageStore } from '../../store/messageStore';
import storageService from '../../services/StorageService';
import permissionService from '../../services/PermissionService';
import appInitializationService from '../../services/AppInitializationService';
import { BRAND_ASSETS } from '../../constants/assets';
import { logger } from '../../utils/logger';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const scaleAnim = React.useRef(new Animated.Value(0.96)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  const initializeApp = useAppStore((s) => s.initializeApp);
  const initializeUser = useUserStore((s) => s.initializeUser);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadConversations = useConversationStore((s) => s.loadConversations);
  const loadMessages = useMessageStore((s) => s.loadMessages);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Central Initialization Pipeline
    const init = async () => {
      logger.info('Splash', 'Beginning offline initialization sequence');
      await storageService.initialize();
      await initializeApp();
      await loadSettings();
      await initializeUser();
      await loadConversations();
      await loadMessages();

      const permCheck = await permissionService.checkStartupPermissions();

      setTimeout(() => {
        if (navigation && typeof navigation.replace === 'function') {
          if (!permCheck.isCriticalGranted) {
            navigation.replace('PermissionSetup');
          } else {
            const state = useAppStore.getState();
            if (!state.onboardingCompleted && !state.hasCompletedOnboarding) {
              navigation.replace('Onboarding');
            } else if (!state.setupCompleted) {
              navigation.replace('ProfileSetup');
            } else {
              navigation.replace('Main');
            }
          }
        }
      }, 1400);
    };

    init();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <View style={styles.brandBox}>
          <Image
            source={BRAND_ASSETS.splashLogo}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        <AppText variant="huge" weight="bold" colorKey="primary" style={styles.title}>
          LinkUp
        </AppText>

        <AppText variant="md" colorKey="textSecondary" align="center" style={styles.tagline}>
          Connect Nearby. Chat Anywhere.
        </AppText>
      </Animated.View>

      <View style={styles.footer}>
        <AppText variant="xs" colorKey="textMuted">
          Offline-First Mesh Messaging
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBox: {
    width: 110,
    height: 110,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
  },
  title: {
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  tagline: {
    letterSpacing: 0.2,
  },
  footer: {
    position: 'absolute',
    bottom: spacing.xxl,
  },
});
