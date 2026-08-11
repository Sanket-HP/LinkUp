import localDatabaseService from '../services/LocalDatabaseService';
import { Conversation } from '../models/types';
import { logger } from '../utils/logger';

export class ConversationRepository {
  async saveConversation(conv: Conversation): Promise<void> {
    const sql = `INSERT OR REPLACE INTO conversations (id, peer_id, title, avatar_path, last_message_id, last_message_preview, last_message_at, unread_count, pinned, muted, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const params = [
      conv.id,
      conv.peerId,
      conv.peerName,
      conv.peerAvatar || '',
      '',
      conv.lastMessage || '',
      conv.lastMessageTime || conv.lastMessageAt || Date.now(),
      conv.unreadCount || 0,
      conv.isPinned || conv.pinned ? 1 : 0,
      0,
      conv.createdAt || Date.now(),
      Date.now(),
    ];
    await localDatabaseService.execute(sql, params);
    logger.info('ConversationRepository', `Persisted conversation thread: ${conv.id}`);
  }

  async getConversations(): Promise<Conversation[]> {
    const rows = await localDatabaseService.query<any>('SELECT * FROM conversations ORDER BY last_message_at DESC');
    return rows.map((row) => ({
      id: row[0] || row.id,
      peerId: row[1] || row.peer_id,
      peerName: row[2] || row.title || 'LinkUp Contact',
      peerUsername: '@' + (row[2] || 'contact').toLowerCase().replace(/\s+/g, '_'),
      peerAvatar: row[3] || row.avatar_path || '',
      peerStatus: 'connected',
      distanceMeters: 10,
      lastMessage: row[5] || row.last_message_preview || '',
      lastMessageTime: row[6] || row.last_message_at || Date.now(),
      lastMessageAt: row[6] || row.last_message_at || Date.now(),
      unreadCount: Number(row[7] || row.unread_count || 0),
      isPinned: Boolean(row[8] || row.pinned),
      pinned: Boolean(row[8] || row.pinned),
      createdAt: row[10] || Date.now(),
      updatedAt: row[11] || Date.now(),
    }));
  }

  async deleteConversation(convId: string): Promise<void> {
    await localDatabaseService.execute('DELETE FROM conversations WHERE id = ?', [convId]);
    await localDatabaseService.execute('DELETE FROM messages WHERE conversation_id = ?', [convId]);
    logger.info('ConversationRepository', `Deleted conversation thread: ${convId}`);
  }
}

export const conversationRepository = new ConversationRepository();
export default conversationRepository;
