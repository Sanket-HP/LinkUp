import { NearbyPeer, Conversation } from '../models/types';

export type RootStackParamList = {
  Splash: undefined;
  PermissionSetup: undefined;
  Onboarding: undefined;
  ProfileSetup: undefined;
  Main: undefined;
  UserProfile: { peer: NearbyPeer };
  Chat: { conversationId: string; peer: NearbyPeer };
  EditProfile: undefined;
  Privacy: undefined;
  Storage: undefined;
  About: undefined;
  Radar: undefined;
  NearbyMap: undefined;
  Trust: undefined;
  PendingMessages: undefined;
  Groups: undefined;
  CreateGroup: undefined;
  GroupProfile: { groupId: string };
  GroupChat: { groupId: string };
  GroupVoiceCall: { groupId: string };
  GroupVideoCall: { groupId: string };
  GroupCallHistory: { groupId: string };
  Diagnostics: undefined;
  SecuritySettings: undefined;
  CallHistory: undefined;
  MediaLinksDocs: { conversationId: string; peerName: string };
  BlockedUsers: undefined;
  Transfers: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Nearby: undefined;
  Conversations: undefined;
  Contacts: undefined;
  Notifications: undefined;
  Settings: undefined;
};
