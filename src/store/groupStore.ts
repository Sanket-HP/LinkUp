import { create } from 'zustand';
import groupService from '../services/GroupService';
import { LinkUpGroup, GroupRole } from '../models/groupTypes';

interface GroupState {
  groups: LinkUpGroup[];
  isLoaded: boolean;
  activeGroupId: string | null;

  loadGroups: () => Promise<void>;
  getGroup: (groupId: string) => LinkUpGroup | undefined;
  refreshGroup: (groupId: string) => Promise<void>;
  createGroup: (name: string, description?: string, avatar?: string, isPrivate?: boolean) => Promise<LinkUpGroup>;
  addMember: (groupId: string, memberUser: { userId: string; displayName: string; avatar?: string; role?: GroupRole }) => Promise<void>;
  removeMember: (groupId: string, memberId: string) => Promise<void>;
  promoteToAdmin: (groupId: string, memberId: string) => Promise<void>;
  demoteAdmin: (groupId: string, memberId: string) => Promise<void>;
  leaveGroup: (groupId: string) => Promise<void>;
  transferOwnership: (groupId: string, newOwnerId: string) => Promise<void>;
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

  getGroup: (groupId: string) => {
    return get().groups.find((g) => g.groupId === groupId);
  },

  refreshGroup: async (groupId: string) => {
    const loaded = await groupService.loadGroups();
    set({ groups: loaded });
  },

  createGroup: async (name, description, avatar, isPrivate) => {
    const newGroup = await groupService.createGroup(name, description, avatar, isPrivate);
    const updated = await groupService.getAllGroups();
    set({ groups: updated, activeGroupId: newGroup.groupId });
    return newGroup;
  },

  addMember: async (groupId, memberUser) => {
    await groupService.addMember(groupId, memberUser.userId, memberUser.role);
    const updated = await groupService.getAllGroups();
    set({ groups: updated });
  },

  removeMember: async (groupId, memberId) => {
    await groupService.removeMember(groupId, memberId);
    const updated = await groupService.getAllGroups();
    set({ groups: updated });
  },

  promoteToAdmin: async (groupId, memberId) => {
    await groupService.promoteToAdmin(groupId, memberId);
    const updated = await groupService.getAllGroups();
    set({ groups: updated });
  },

  demoteAdmin: async (groupId, memberId) => {
    await groupService.demoteAdmin(groupId, memberId);
    const updated = await groupService.getAllGroups();
    set({ groups: updated });
  },

  leaveGroup: async (groupId) => {
    await groupService.leaveGroup(groupId);
    const updated = await groupService.getAllGroups();
    set({ groups: updated, activeGroupId: null });
  },

  transferOwnership: async (groupId, newOwnerId) => {
    await groupService.transferOwnership(groupId, newOwnerId);
    const updated = await groupService.getAllGroups();
    set({ groups: updated });
  },

  sendGroupMessage: async (groupId, text) => {
    await groupService.sendGroupMessage(groupId, text);
    const updated = await groupService.getAllGroups();
    set({ groups: updated });
  },

  setActiveGroupId: (groupId) => {
    set({ activeGroupId: groupId });
  },

  joinGroupFromInvite: async (payload) => {
    const joined = await groupService.joinGroupFromInvite(payload);
    const updated = await groupService.getAllGroups();
    set({ groups: updated, activeGroupId: joined.groupId });
    return joined;
  },
}));
