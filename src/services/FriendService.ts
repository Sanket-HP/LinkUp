import friendRepository from '../repositories/FriendRepository';
import identityService from './IdentityService';
import storageService from './StorageService';
import { realNearbyTransport } from '../transports/RealNearbyTransport';
import { createPacket } from '../transports/protocol';
import { FriendRequest, FriendshipStatus } from '../models/types';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

class FriendService {
  async areFriends(peerId: string): Promise<boolean> {
    if (!peerId) return false;
    const { user } = await identityService.getOrInitializeIdentity();
    return friendRepository.isFriend(user.id, peerId);
  }

  async getFriendshipStatus(peerId: string): Promise<FriendshipStatus> {
    if (!peerId) return 'none';
    const { user } = await identityService.getOrInitializeIdentity();

    const isFrd = await friendRepository.isFriend(user.id, peerId);
    if (isFrd) return 'accepted';

    const req = await friendRepository.getFriendRequest(peerId, user.id);
    if (!req) return 'none';

    if (req.status === 'pending') {
      return req.requesterId === user.id ? 'pending_sent' : 'pending_received';
    }
    if (req.status === 'accepted') return 'accepted';
    if (req.status === 'rejected') return 'rejected';

    return 'none';
  }

  async sendFriendRequest(peerId: string, peerName?: string, peerAvatar?: string): Promise<boolean> {
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      const requestId = generateId('freq');

      const request: FriendRequest = {
        id: requestId,
        requesterId: user.id,
        requesterName: user.displayName || user.name,
        requesterAvatar: user.avatar,
        recipientId: peerId,
        status: 'pending',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await friendRepository.saveFriendRequest(request);

      const packet = createPacket('FRIEND_REQUEST', requestId, user.id, peerId, {
        requestId,
        requesterId: user.id,
        requesterName: user.displayName || user.name,
        requesterAvatar: user.avatar,
        timestamp: Date.now(),
      });

      logger.info('FriendService', `Sending P2P FRIEND_REQUEST ${requestId} to ${peerId}`);
      await realNearbyTransport.sendMessage(peerId, {
        id: packet.id,
        conversationId: `freq_${requestId}`,
        senderId: user.id,
        recipientId: peerId,
        text: JSON.stringify(packet),
        content: JSON.stringify(packet),
        timestamp: Date.now(),
        type: 'system',
        status: 'sending',
        isOutgoing: true,
      });

      return true;
    } catch (err) {
      logger.error('FriendService', `Failed to send friend request to ${peerId}:`, err);
      return false;
    }
  }

  async acceptFriendRequest(requestId: string, requesterId: string): Promise<boolean> {
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      await friendRepository.updateFriendRequestStatus(requestId, 'accepted');
      await friendRepository.addFriend(user.id, requesterId);

      // Create local conversation for accepted friend
      const convId = `conv_${requesterId}`;
      await storageService.saveConversation({
        id: convId,
        peerId: requesterId,
        peerName: 'LinkUp Friend',
        peerUsername: '@friend',
        peerAvatar: '',
        peerStatus: 'connected',
        distanceMeters: 0,
        unreadCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      const packet = createPacket('FRIEND_RESPONSE', generateId('resp'), user.id, requesterId, {
        requestId,
        senderId: user.id,
        recipientId: requesterId,
        action: 'accept',
        timestamp: Date.now(),
      });

      logger.info('FriendService', `Sending FRIEND_RESPONSE (ACCEPT) for ${requestId} to ${requesterId}`);
      await realNearbyTransport.sendMessage(requesterId, {
        id: packet.id,
        conversationId: `freq_${requestId}`,
        senderId: user.id,
        recipientId: requesterId,
        text: JSON.stringify(packet),
        content: JSON.stringify(packet),
        timestamp: Date.now(),
        type: 'system',
        status: 'sending',
        isOutgoing: true,
      });

      return true;
    } catch (err) {
      logger.error('FriendService', `Failed to accept friend request ${requestId}:`, err);
      return false;
    }
  }

  async rejectFriendRequest(requestId: string, requesterId: string): Promise<boolean> {
    try {
      const { user } = await identityService.getOrInitializeIdentity();
      await friendRepository.updateFriendRequestStatus(requestId, 'rejected');

      const packet = createPacket('FRIEND_RESPONSE', generateId('resp'), user.id, requesterId, {
        requestId,
        senderId: user.id,
        recipientId: requesterId,
        action: 'reject',
        timestamp: Date.now(),
      });

      logger.info('FriendService', `Sending FRIEND_RESPONSE (REJECT) for ${requestId} to ${requesterId}`);
      await realNearbyTransport.sendMessage(requesterId, {
        id: packet.id,
        conversationId: `freq_${requestId}`,
        senderId: user.id,
        recipientId: requesterId,
        text: JSON.stringify(packet),
        content: JSON.stringify(packet),
        timestamp: Date.now(),
        type: 'system',
        status: 'sending',
        isOutgoing: true,
      });

      return true;
    } catch (err) {
      logger.error('FriendService', `Failed to reject friend request ${requestId}:`, err);
      return false;
    }
  }
}

export const friendService = new FriendService();
export default friendService;
