import { create } from 'zustand';
import groupService from '../services/GroupService';
import { LinkUpGroup } from '../models/groupTypes';

interface GroupState {
  groups: LinkUpGroup[];
  isLoaded: boolean;
  activeGroupId: string | null;

  loadGroups: () => Promise<void>;
  createGroup: (name: string, description?: string, avatar?: string, isPrivate?: boolean) => Promise<LinkUpGroup>;
  addMember: (groupId: string, memberUser: { userId: string; displayName: string; avatar?: string }) => Promise<void>;
  removeMember: (groupId: string, memberId: string) => Promise<void>;
  promoteToAdmin: (groupId: string, memberId: string) => Promise<void>;
  sendGroupMessage: (groupId: string, text: string) => Promise<void>;
  setActiveGroupId: (groupId: string | null) => void;
  joinGroupFromInvite: (payload: string) => Promise<LinkUpGroup>;
}

export const useGroupStore = create<GroupState>((set, get) => ({
  groups: [],
  isLoaded: false,
  activeGroupId: null,

  loadGroups: async () => {
    const loaded = await groupService.loadGroups();
    set({ groups: loaded, isLoaded: true });
  },

  createGroup: async (name, description, avatar, isPrivate) => {
    const newGroup = await groupService.createGroup(name, description, avatar, isPrivate);
    const updated = groupService.getAllGroups();
    set({ groups: updated, activeGroupId: newGroup.groupId });
    return newGroup;
  },

  addMember: async (groupId, memberUser) => {
    await groupService.addMember(groupId, memberUser);
    set({ groups: groupService.getAllGroups() });
  },

  removeMember: async (groupId, memberId) => {
    await groupService.removeMember(groupId, memberId);
    set({ groups: groupService.getAllGroups() });
  },

  promoteToAdmin: async (groupId, memberId) => {
    await groupService.promoteToAdmin(groupId, memberId);
    set({ groups: groupService.getAllGroups() });
  },

  sendGroupMessage: async (groupId, text) => {
    await groupService.sendGroupMessage(groupId, text);
    set({ groups: groupService.getAllGroups() });
  },

  setActiveGroupId: (groupId) => {
    set({ activeGroupId: groupId });
  },

  joinGroupFromInvite: async (payload) => {
    const joined = await groupService.joinGroupFromInvite(payload);
    set({ groups: groupService.getAllGroups(), activeGroupId: joined.groupId });
    return joined;
  },
}));
