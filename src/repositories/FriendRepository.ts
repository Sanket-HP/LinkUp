import localDatabaseService from '../services/LocalDatabaseService';
import { FriendRequest, FriendRequestStatus } from '../models/types';
import { logger } from '../utils/logger';

export class FriendRepository {
  async addFriend(userId: string, friendId: string): Promise<void> {
    const id = `frd_${userId}_${friendId}`;
    const sql = `INSERT OR REPLACE INTO friends (id, user_id, friend_id, created_at) VALUES (?, ?, ?, ?)`;
    await localDatabaseService.execute(sql, [id, userId, friendId, Date.now()]);
    logger.info('FriendRepository', `Added friendship link: ${userId} <-> ${friendId}`);
  }

  async removeFriend(userId: string, friendId: string): Promise<void> {
    const sql = `DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)`;
    await localDatabaseService.execute(sql, [userId, friendId, friendId, userId]);
    logger.info('FriendRepository', `Removed friendship link: ${userId} <-> ${friendId}`);
  }

  async isFriend(userId: string, friendId: string): Promise<boolean> {
    if (!userId || !friendId) return false;
    const sql = `SELECT id FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?) LIMIT 1`;
    const rows = await localDatabaseService.query<any>(sql, [userId, friendId, friendId, userId]);
    return rows && rows.length > 0;
  }

  async saveFriendRequest(req: FriendRequest): Promise<void> {
    const sql = `INSERT OR REPLACE INTO friend_requests (id, sender_id, receiver_id, status, created_at) VALUES (?, ?, ?, ?, ?)`;
    await localDatabaseService.execute(sql, [req.id, req.requesterId, req.recipientId, req.status, req.createdAt || Date.now()]);
    logger.info('FriendRepository', `Saved friend request ${req.id}: ${req.requesterId} -> ${req.recipientId} (${req.status})`);
  }

  async updateFriendRequestStatus(requestId: string, status: FriendRequestStatus): Promise<void> {
    const sql = `UPDATE friend_requests SET status = ? WHERE id = ?`;
    await localDatabaseService.execute(sql, [status, requestId]);
    logger.info('FriendRepository', `Updated friend request ${requestId} status to ${status}`);
  }

  async getFriendRequest(peerId: string, currentUserId: string): Promise<FriendRequest | null> {
    const sql = `SELECT * FROM friend_requests WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?) ORDER BY created_at DESC LIMIT 1`;
    const rows = await localDatabaseService.query<any>(sql, [peerId, currentUserId, currentUserId, peerId]);
    if (!rows || rows.length === 0) return null;
    const row = rows[0];
    return {
      id: row[0] || row.id,
      requesterId: row[1] || row.sender_id,
      recipientId: row[2] || row.receiver_id,
      requesterName: 'LinkUp Peer',
      status: (row[3] || row.status || 'pending') as FriendRequestStatus,
      createdAt: Number(row[4] || row.created_at || Date.now()),
      updatedAt: Date.now(),
    };
  }

  async getPendingIncomingRequests(currentUserId: string): Promise<FriendRequest[]> {
    const sql = `SELECT * FROM friend_requests WHERE receiver_id = ? AND status = 'pending' ORDER BY created_at DESC`;
    const rows = await localDatabaseService.query<any>(sql, [currentUserId]);
    return rows.map((row) => ({
      id: row[0] || row.id,
      requesterId: row[1] || row.sender_id,
      recipientId: row[2] || row.receiver_id,
      requesterName: 'LinkUp Peer',
      status: 'pending',
      createdAt: Number(row[4] || row.created_at || Date.now()),
      updatedAt: Date.now(),
    }));
  }
}

export const friendRepository = new FriendRepository();
export default friendRepository;
