import React, { useEffect } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SplashScreen } from './src/screens/splash/SplashScreen';
import { RegistrationScreen } from './src/screens/auth/RegistrationScreen';
import { BiometricEnrollmentScreen } from './src/screens/auth/BiometricEnrollmentScreen';
import { AuthLockScreen } from './src/screens/auth/AuthLockScreen';
import { colors } from './src/theme';
import { useSettingsStore } from './src/store/settingsStore';
import { useAuthStore } from './src/store/authStore';
import { logger } from './src/utils/logger';

import { CallOverlayContainer } from './src/calls/components/CallOverlayContainer';
import { InAppNotificationBanner } from './src/components/common/InAppNotificationBanner';

export function App(): React.JSX.Element {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const authStatus = useAuthStore((s) => s.authStatus);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  useEffect(() => {
    initializeAuth();
  }, []);

  const renderContent = () => {
    switch (authStatus) {
      case 'INITIALIZING':
        return <SplashScreen navigation={undefined as any} route={undefined as any} />;
      case 'REGISTERING':
        return <RegistrationScreen />;
      case 'BIOMETRIC_ENROLLMENT':
        return <BiometricEnrollmentScreen />;
      case 'AUTH_REQUIRED':
      case 'LOCKED':
        return <AuthLockScreen />;
      case 'AUTHENTICATED':
      default:
        return (
          <NavigationContainer
            onReady={() => {
              logger.info('Startup', 'step=navigation status=success');
            }}
          >
            <RootNavigator />
          </NavigationContainer>
        );
    }
  };

  return (
    <SafeAreaProvider style={[styles.container, { backgroundColor: themeColors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={themeColors.background}
      />
      {renderContent()}
      <CallOverlayContainer />
      <InAppNotificationBanner />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;
