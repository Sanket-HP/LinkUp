import groupRepository from '../repositories/GroupRepository';
import { Group, GroupMember as DBGroupMember, Message } from '../models/types';
import { LinkUpGroup, GroupMember, GroupRole, GroupInvitePayload } from '../models/groupTypes';
import identityService from './IdentityService';
import messagingService from './MessagingService';
import storageService from './StorageService';
import messageQueue from './MessageQueue';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

class GroupService {
  async loadGroups(): Promise<LinkUpGroup[]> {
    try {
      const dbGroups = await groupRepository.getGroups();
      const result: LinkUpGroup[] = [];

      for (const g of dbGroups) {
        const members = await groupRepository.getGroupMembers(g.id);
        const owner = members.find((m) => m.role === 'OWNER');
        const admins = members.filter((m) => m.role === 'ADMIN' || m.role === 'OWNER').map((m) => m.userId);

        result.push({
          groupId: g.id,
          name: g.name,
          description: g.description || '',
          avatar: g.avatarPath || '',
          ownerId: owner ? owner.userId : g.creatorId,
          adminIds: admins,
          members: members.map((m) => ({
            userId: m.userId,
            displayName: `User ${m.userId.slice(-4)}`,
            role: (m.role as GroupRole) || 'MEMBER',
            joinedAt: m.joinedAt,
          })),
          isPrivate: false,
          createdAt: g.createdAt,
          updatedAt: g.updatedAt,
          epochVersion: 1,
        });
      }

      logger.info('GroupService', `Loaded ${result.length} LinkUp groups from SQLite database`);
      return result;
    } catch (err) {
      logger.error('GroupService', 'Failed to load groups from SQLite database:', err);
      return [];
    }
  }

  async getAllGroups(): Promise<LinkUpGroup[]> {
    return this.loadGroups();
  }

  async getGroup(groupId: string): Promise<LinkUpGroup | null> {
    const groups = await this.loadGroups();
    return groups.find((g) => g.groupId === groupId) || null;
  }

  async createGroup(name: string, description = '', isPrivate = false): Promise<LinkUpGroup> {
    const user = identityService.getCurrentUser();
    const currentUserId = user?.id || 'usr_me';
    const groupId = 'grp_' + generateId('g');

    const newGroup: Group = {
      id: groupId,
      name,
      description,
      avatarPath: '',
      creatorId: currentUserId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const ownerMember: DBGroupMember = {
      groupId,
      userId: currentUserId,
      role: 'OWNER',
      joinedAt: Date.now(),
    };

    await groupRepository.saveGroup(newGroup, [ownerMember]);
    logger.info('GroupService', `Created group ${name} (${groupId}) in SQLite database.`);

    const linkUpGroup: LinkUpGroup = {
      groupId: newGroup.id,
      name: newGroup.name,
      description: newGroup.description || '',
      avatar: '',
      ownerId: currentUserId,
      adminIds: [currentUserId],
      members: [
        {
          userId: currentUserId,
          displayName: user?.displayName || 'Me',
          role: 'OWNER',
          joinedAt: Date.now(),
        },
      ],
      isPrivate,
      createdAt: newGroup.createdAt,
      updatedAt: newGroup.updatedAt,
      epochVersion: 1,
    };

    return linkUpGroup;
  }

  async joinGroupFromInvite(inviteJson: string): Promise<LinkUpGroup> {
    try {
      const invite: GroupInvitePayload = JSON.parse(inviteJson);
      if (!invite.groupId || !invite.name) {
        throw new Error('Invalid group invite payload');
      }

      const user = identityService.getCurrentUser();
      const currentUserId = user?.id || 'usr_me';

      const existingGroups = await groupRepository.getGroups();
      let targetGroup = existingGroups.find((g) => g.id === invite.groupId);

      // Sequence Step 1: Create Group in SQLite if missing
      if (!targetGroup) {
        targetGroup = {
          id: invite.groupId,
          name: invite.name,
          description: invite.description || '',
          avatarPath: invite.avatar || '',
          creatorId: invite.ownerId,
          createdAt: invite.createdAt || Date.now(),
          updatedAt: Date.now(),
        };

        const ownerMember: DBGroupMember = {
          groupId: invite.groupId,
          userId: invite.ownerId,
          role: 'OWNER',
          joinedAt: invite.createdAt || Date.now(),
        };

        await groupRepository.saveGroup(targetGroup, [ownerMember]);
      }

      // Sequence Step 2: Add current user as member & persist membership in SQLite
      const existingMembers = await groupRepository.getGroupMembers(invite.groupId);
      const isAlreadyMember = existingMembers.some((m) => m.userId === currentUserId);

      if (!isAlreadyMember) {
        const newMember: DBGroupMember = {
          groupId: invite.groupId,
          userId: currentUserId,
          role: 'MEMBER',
          joinedAt: Date.now(),
        };
        await groupRepository.saveGroup(targetGroup, [...existingMembers, newMember]);
      }

      // Sequence Step 3: Load group from SQLite and return
      const updatedGroup = await this.getGroup(invite.groupId);
      if (!updatedGroup) {
        throw new Error('Failed to load group after joining');
      }

      logger.info('GroupService', `Successfully joined group ${invite.name} (${invite.groupId}) from invite.`);
      return updatedGroup;
    } catch (err: any) {
      logger.error('GroupService', 'Failed to join group from invite:', err);
      throw new Error(`Group invitation invalid: ${err.message}`);
    }
  }

  async addMember(groupId: string, userId: string, role: GroupRole = 'MEMBER'): Promise<void> {
    const existingGroup = await groupRepository.getGroups();
    const target = existingGroup.find((g) => g.id === groupId);
    if (!target) return;

    const members = await groupRepository.getGroupMembers(groupId);
    if (!members.some((m) => m.userId === userId)) {
      const newMember: DBGroupMember = {
        groupId,
        userId,
        role: role as any,
        joinedAt: Date.now(),
      };
      await groupRepository.saveGroup(target, [...members, newMember]);
    }
  }

  async removeMember(groupId: string, userId: string): Promise<void> {
    const members = await groupRepository.getGroupMembers(groupId);
    const updated = members.filter((m) => m.userId !== userId);
    const existingGroup = await groupRepository.getGroups();
    const target = existingGroup.find((g) => g.id === groupId);
    if (target) {
      await groupRepository.saveGroup(target, updated);
    }
  }

  async promoteToAdmin(groupId: string, userId: string): Promise<void> {
    const members = await groupRepository.getGroupMembers(groupId);
    const updated = members.map((m) => {
      if (m.userId === userId) {
        return { ...m, role: 'ADMIN' };
      }
      return m;
    });
    const existingGroup = await groupRepository.getGroups();
    const target = existingGroup.find((g) => g.id === groupId);
    if (target) {
      await groupRepository.saveGroup(target, updated as any);
    }
  }

  async sendGroupMessage(groupId: string, text: string): Promise<Message> {
    const user = identityService.getCurrentUser();
    const currentUserId = user?.id || 'usr_me';

    const members = await groupRepository.getGroupMembers(groupId);

    const message: Message = {
      id: 'gmsg_' + generateId('m'),
      conversationId: `group_${groupId}`,
      senderId: currentUserId,
      receiverId: '',
      text,
      content: text,
      timestamp: Date.now(),
      type: 'text',
      status: 'sent',
      isOutgoing: true,
    };

    // Step 1 & 2: Save canonical group message in SQLite messages table
    await storageService.saveMessage(message);

    // Step 3: Determine reachable members (Exclude self delivery)
    const targetMembers = members.filter((m) => m.userId !== currentUserId);

    // Controlled Batching (Batch size 20) for large group message delivery
    const batchSize = 20;
    for (let i = 0; i < targetMembers.length; i += batchSize) {
      const batch = targetMembers.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (member) => {
          const peerMessage: Message = {
            ...message,
            receiverId: member.userId,
            recipientId: member.userId,
          };
          try {
            await messagingService.sendMessage(member.userId, peerMessage);
          } catch (err) {
            await messageQueue.enqueue(peerMessage);
          }
        })
      );
    }

    logger.info('GroupService', `Sent group message ${message.id} to ${targetMembers.length} members in group ${groupId}`);
    return message;
  }

  generateGroupInvite(groupId: string): string {
    return JSON.stringify({
      type: 'linkup-group-invite',
      groupId,
      name: `LinkUp Group ${groupId}`,
      description: 'Join offline mesh group',
      avatar: '',
      ownerId: 'usr_owner',
      epochVersion: 1,
      createdAt: Date.now(),
    });
  }

  async generateGroupInvitePayload(groupId: string): Promise<string> {
    const group = await this.getGroup(groupId);
    const invite: GroupInvitePayload = {
      type: 'linkup-group-invite',
      groupId,
      name: group?.name || `LinkUp Group ${groupId}`,
      description: group?.description || '',
      avatar: group?.avatar || '',
      ownerId: group?.ownerId || 'usr_owner',
      epochVersion: group?.epochVersion || 1,
      createdAt: group?.createdAt || Date.now(),
    };
    return JSON.stringify(invite);
  }
}

export const groupService = new GroupService();
export default groupService;
