import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { SplashScreen } from '../screens/splash/SplashScreen';
import { PermissionSetupScreen } from '../screens/setup/PermissionSetupScreen';
import { OnboardingScreen } from '../screens/onboarding/OnboardingScreen';
import { ProfileSetupScreen } from '../screens/profile/ProfileSetupScreen';
import { MainTabNavigator } from './MainTabNavigator';
import { UserProfileScreen } from '../screens/profile/UserProfileScreen';
import { ChatScreen } from '../screens/chat/ChatScreen';
import { EditProfileScreen } from '../screens/edit-profile/EditProfileScreen';
import { PrivacyScreen } from '../screens/privacy/PrivacyScreen';
import { StorageScreen } from '../screens/storage/StorageScreen';
import { AboutScreen } from '../screens/about/AboutScreen';
import { LinkUpRadarScreen } from '../screens/radar/LinkUpRadarScreen';
import { NearbyMapScreen } from '../screens/map/NearbyMapScreen';
import { LinkUpTrustScreen } from '../screens/trust/LinkUpTrustScreen';
import { PendingMessagesScreen } from '../screens/queue/PendingMessagesScreen';
import { GroupListScreen } from '../screens/groups/GroupListScreen';
import { CreateGroupScreen } from '../screens/groups/CreateGroupScreen';
import { GroupProfileScreen } from '../screens/groups/GroupProfileScreen';
import { GroupChatScreen } from '../screens/groups/GroupChatScreen';
import { GroupVoiceCallScreen } from '../screens/groups/GroupVoiceCallScreen';
import { GroupVideoCallScreen } from '../screens/groups/GroupVideoCallScreen';
import { GroupCallHistoryScreen } from '../screens/groups/GroupCallHistoryScreen';
import { LinkUpDiagnosticsScreen } from '../screens/network/LinkUpDiagnosticsScreen';
import { LinkUpSecuritySettingsScreen } from '../screens/security/LinkUpSecuritySettingsScreen';
import { CallHistoryScreen } from '../calls/screens/CallHistoryScreen';
import { MediaLinksDocsScreen } from '../screens/chat/MediaLinksDocsScreen';
import { BlockedUsersScreen } from '../screens/settings/BlockedUsersScreen';
import { LinkUpTransfersScreen } from '../transfer/screens/LinkUpTransfersScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="PermissionSetup" component={PermissionSetupScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
      <Stack.Screen name="Main" component={MainTabNavigator} />
      <Stack.Screen name="UserProfile" component={UserProfileScreen} />
      <Stack.Screen name="Chat" component={ChatScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="Storage" component={StorageScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Radar" component={LinkUpRadarScreen} />
      <Stack.Screen name="NearbyMap" component={NearbyMapScreen} />
      <Stack.Screen name="Trust" component={LinkUpTrustScreen} />
      <Stack.Screen name="PendingMessages" component={PendingMessagesScreen} />
      <Stack.Screen name="Groups" component={GroupListScreen} />
      <Stack.Screen name="CreateGroup" component={CreateGroupScreen} />
      <Stack.Screen name="GroupProfile" component={GroupProfileScreen} />
      <Stack.Screen name="GroupChat" component={GroupChatScreen} />
      <Stack.Screen name="GroupVoiceCall" component={GroupVoiceCallScreen} />
      <Stack.Screen name="GroupVideoCall" component={GroupVideoCallScreen} />
      <Stack.Screen name="GroupCallHistory" component={GroupCallHistoryScreen} />
      <Stack.Screen name="Diagnostics" component={LinkUpDiagnosticsScreen} />
      <Stack.Screen name="SecuritySettings" component={LinkUpSecuritySettingsScreen} />
      <Stack.Screen name="CallHistory" component={CallHistoryScreen} />
      <Stack.Screen name="MediaLinksDocs" component={MediaLinksDocsScreen} />
      <Stack.Screen name="BlockedUsers" component={BlockedUsersScreen} />
      <Stack.Screen name="Transfers" component={LinkUpTransfersScreen} />
    </Stack.Navigator>
  );
};
