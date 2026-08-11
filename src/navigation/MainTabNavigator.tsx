import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainTabParamList } from './types';
import { HomeScreen } from '../screens/home/HomeScreen';
import { NearbyScreen } from '../screens/nearby/NearbyScreen';
import { ConversationsScreen } from '../screens/conversations/ConversationsScreen';
import { ContactsScreen } from '../screens/contacts/ContactsScreen';
import { NotificationsScreen } from '../screens/notifications/NotificationsScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { Icon, IconName } from '../components/common/Icon';
import { AppText } from '../components/common/AppText';
import { colors } from '../theme';
import { useConversationStore } from '../store/conversationStore';
import { useSettingsStore } from '../store/settingsStore';

const Tab = createBottomTabNavigator<MainTabParamList>();

export const MainTabNavigator: React.FC = () => {
  const insets = useSafeAreaInsets();
  const conversations = useConversationStore((s) => s.conversations);
  const totalUnread = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';
  const themeColors = isDark ? colors.dark : colors.light;

  const bottomInset = Math.max(insets.bottom, 8);
  const barHeight = 56 + bottomInset;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: themeColors.primary,
        tabBarInactiveTintColor: themeColors.textMuted,
        tabBarActiveBackgroundColor: 'transparent',
        tabBarInactiveBackgroundColor: 'transparent',
        tabBarRippleColor: 'transparent',
        tabBarStyle: {
          backgroundColor: themeColors.surface,
          borderTopColor: themeColors.border,
          borderTopWidth: 1,
          height: barHeight,
          paddingBottom: bottomInset,
          paddingTop: 6,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 3,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          marginTop: 2,
          marginBottom: 1,
          letterSpacing: -0.15,
        },
        tabBarItemStyle: {
          paddingHorizontal: 0,
          paddingVertical: 0,
        },
        tabBarIcon: ({ color }) => {
          let iconName: IconName = 'home';
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Nearby') iconName = 'nearby';
          else if (route.name === 'Conversations') iconName = 'messages';
          else if (route.name === 'Contacts') iconName = 'contacts';
          else if (route.name === 'Notifications') iconName = 'notifications';
          else if (route.name === 'Settings') iconName = 'settings';

          return (
            <View style={styles.iconWrapper}>
              <Icon name={iconName} size={20} color={color} />
              {route.name === 'Conversations' && totalUnread > 0 && (
                <View style={[styles.badge, { backgroundColor: themeColors.error }]}>
                  <AppText variant="xs" weight="bold" color="#FFFFFF" style={styles.badgeText}>
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </AppText>
                </View>
              )}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Nearby" component={NearbyScreen} />
      <Tab.Screen name="Conversations" component={ConversationsScreen} options={{ tabBarLabel: 'Messages' }} />
      <Tab.Screen name="Contacts" component={ContactsScreen} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} options={{ tabBarLabel: 'Notifications' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconWrapper: {
    width: 28,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeText: {
    fontSize: 8,
    lineHeight: 10,
  },
});
