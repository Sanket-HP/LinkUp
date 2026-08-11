import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinkUpGroup, GroupMember, GroupRole, GroupInvitePayload } from '../models/groupTypes';
import identityService from './IdentityService';
import messagingService from './MessagingService';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

const GROUPS_STORAGE_KEY = 'linkup_groups_v1';

class GroupService {
  private groups: Map<string, LinkUpGroup> = new Map();

  async loadGroups(): Promise<LinkUpGroup[]> {
    try {
      const data = await AsyncStorage.getItem(GROUPS_STORAGE_KEY);
      if (data) {
        const parsed: LinkUpGroup[] = JSON.parse(data);
        this.groups.clear();
        parsed.forEach((g) => this.groups.set(g.groupId, g));
      }
      logger.info('GroupService', `Loaded ${this.groups.size} LinkUp groups from local storage`);
      return Array.from(this.groups.values());
    } catch (err) {
      logger.error('GroupService', 'Failed to load groups:', err);
      return [];
    }
  }

  async saveGroups(): Promise<void> {
    try {
      const array = Array.from(this.groups.values());
      await AsyncStorage.setItem(GROUPS_STORAGE_KEY, JSON.stringify(array));
    } catch (err) {
      logger.error('GroupService', 'Failed to save groups:', err);
    }
  }

  getGroup(groupId: string): LinkUpGroup | undefined {
    return this.groups.get(groupId);
  }

  getAllGroups(): LinkUpGroup[] {
    return Array.from(this.groups.values());
  }

  async createGroup(name: string, description = '', avatar = 'cyber-core', isPrivate = false): Promise<LinkUpGroup> {
    const { user } = await identityService.getOrInitializeIdentity();
    const groupId = generateId('grp');

    const ownerMember: GroupMember = {
      userId: user.id,
      displayName: user.displayName || user.name,
      avatar: user.avatar || avatar,
      role: 'OWNER',
      joinedAt: Date.now(),
    };

    const newGroup: LinkUpGroup = {
      groupId,
      name,
      description,
      avatar,
      ownerId: user.id,
      adminIds: [user.id],
      members: [ownerMember], // NO artificial application-level limit on members
      isPrivate,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      epochVersion: 1,
      unreadCount: 0,
    };

    this.groups.set(groupId, newGroup);
    await this.saveGroups();
    logger.info('GroupService', `Created group ${name} (${groupId}) with 0 member limits.`);
    return newGroup;
  }

  async addMember(groupId: string, memberUser: { userId: string; displayName: string; avatar?: string }): Promise<LinkUpGroup> {
    const group = this.groups.get(groupId);
    if (!group) throw new Error('Group not found');

    const exists = group.members.some((m) => m.userId === memberUser.userId);
    if (!exists) {
      const newMember: GroupMember = {
        userId: memberUser.userId,
        displayName: memberUser.displayName,
        avatar: memberUser.avatar || 'cyber-core',
        role: 'MEMBER',
        joinedAt: Date.now(),
      };
      group.members.push(newMember); // No artificial limit check!
      group.updatedAt = Date.now();
      await this.saveGroups();
      logger.info('GroupService', `Added member ${memberUser.displayName} to group ${group.name}`);
    }
    return group;
  }

  async removeMember(groupId: string, memberId: string): Promise<LinkUpGroup> {
    const group = this.groups.get(groupId);
    if (!group) throw new Error('Group not found');

    group.members = group.members.filter((m) => m.userId !== memberId);
    group.adminIds = group.adminIds.filter((id) => id !== memberId);
    group.epochVersion += 1; // Key rotation on member removal!
    group.updatedAt = Date.now();

    await this.saveGroups();
    logger.info('GroupService', `Removed member ${memberId} from group ${group.name}. Rotated epoch key to v${group.epochVersion}`);
    return group;
  }

  async promoteToAdmin(groupId: string, memberId: string): Promise<LinkUpGroup> {
    const group = this.groups.get(groupId);
    if (!group) throw new Error('Group not found');

    const member = group.members.find((m) => m.userId === memberId);
    if (member && member.role === 'MEMBER') {
      member.role = 'ADMIN';
      if (!group.adminIds.includes(memberId)) {
        group.adminIds.push(memberId);
      }
      group.updatedAt = Date.now();
      await this.saveGroups();
    }
    return group;
  }

  async sendGroupMessage(groupId: string, text: string): Promise<void> {
    const group = this.groups.get(groupId);
    if (!group) throw new Error('Group not found');

    const { user } = await identityService.getOrInitializeIdentity();
    group.lastMessage = `${user.displayName || user.name}: ${text}`;
    group.lastMessageAt = Date.now();
    group.updatedAt = Date.now();
    await this.saveGroups();

    // Distribute group message to available group members via P2P MessagingService
    for (const member of group.members) {
      if (member.userId !== user.id) {
        const groupMsg = {
          id: generateId('gmsg'),
          conversationId: `group_${groupId}`,
          senderId: user.id,
          receiverId: member.userId,
          recipientId: member.userId,
          text: `[Group: ${group.name}] ${text}`,
          content: `[Group: ${group.name}] ${text}`,
          timestamp: Date.now(),
          type: 'text' as const,
          status: 'sending' as const,
          isOutgoing: true,
        };
        await messagingService.sendMessage(member.userId, groupMsg);
      }
    }
  }

  generateGroupInvitePayload(groupId: string): string {
    const group = this.groups.get(groupId);
    if (!group) throw new Error('Group not found');

    const payload: GroupInvitePayload = {
      type: 'linkup-group-invite',
      groupId: group.groupId,
      name: group.name,
      description: group.description,
      avatar: group.avatar,
      ownerId: group.ownerId,
      epochVersion: group.epochVersion,
      createdAt: group.createdAt,
    };
    return JSON.stringify(payload);
  }

  async joinGroupFromInvite(invitePayloadString: string): Promise<LinkUpGroup> {
    const payload: GroupInvitePayload = JSON.parse(invitePayloadString);
    if (payload.type !== 'linkup-group-invite' || !payload.groupId) {
      throw new Error('Invalid group invitation payload');
    }

    const { user } = await identityService.getOrInitializeIdentity();
    let group = this.groups.get(payload.groupId);

    if (!group) {
      group = {
        groupId: payload.groupId,
        name: payload.name,
        description: payload.description,
        avatar: payload.avatar,
        ownerId: payload.ownerId,
        adminIds: [payload.ownerId],
        members: [],
        isPrivate: false,
        createdAt: payload.createdAt,
        updatedAt: Date.now(),
        epochVersion: payload.epochVersion,
      };
    }

    return await this.addMember(payload.groupId, {
      userId: user.id,
      displayName: user.displayName || user.name,
      avatar: user.avatar,
    });
  }
}

export const groupService = new GroupService();
export default groupService;
