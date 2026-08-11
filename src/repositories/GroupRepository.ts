import localDatabaseService from '../services/LocalDatabaseService';
import { Group, GroupMember } from '../models/types';
import { logger } from '../utils/logger';

export class GroupRepository {
  async saveGroup(group: Group, members: GroupMember[] = []): Promise<void> {
    const sql = `INSERT OR REPLACE INTO groups (id, name, description, avatar_path, creator_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      group.id,
      group.name,
      group.description || '',
      group.avatarPath || '',
      group.creatorId,
      group.createdAt || Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);

    for (const member of members) {
      const mSql = `INSERT OR REPLACE INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)`;
      await localDatabaseService.execute(mSql, [group.id, member.userId, member.role || 'MEMBER', member.joinedAt || Date.now()]);
    }

    logger.info('GroupRepository', `Persisted group: ${group.name} (${group.id})`);
  }

  async getGroups(): Promise<Group[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM groups ORDER BY updated_at DESC');
    return rows.map((row) => ({
      id: row[0] || row.id,
      name: row[1] || row.name,
      description: row[2] || row.description || '',
      avatarPath: row[3] || row.avatar_path || '',
      creatorId: row[4] || row.creator_id,
      createdAt: row[5] || Date.now(),
      updatedAt: row[6] || Date.now(),
    }));
  }

  async getGroupMembers(groupId: string): Promise<GroupMember[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM group_members WHERE group_id = ?', [groupId]);
    return rows.map((row) => ({
      groupId: row[0] || row.group_id,
      userId: row[1] || row.user_id,
      role: row[2] || row.role || 'MEMBER',
      joinedAt: row[3] || row.joined_at || Date.now(),
    }));
  }

  async deleteGroup(groupId: string): Promise<void> {
    await localDatabaseService.execute('DELETE FROM groups WHERE id = ?', [groupId]);
    await localDatabaseService.execute('DELETE FROM group_members WHERE group_id = ?', [groupId]);
    logger.info('GroupRepository', `Deleted group: ${groupId}`);
  }
}

export const groupRepository = new GroupRepository();
export default groupRepository;
