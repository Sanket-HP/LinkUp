import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinkUpContact, ContactRequest, LinkUpProfile } from '../models/LinkUpContact';
import { STORAGE_KEYS } from '../../services/StorageService';
import identityService from '../../services/IdentityService';
import { realNearbyTransport } from '../../transports/RealNearbyTransport';
import { createPacket } from '../../transports/protocol';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../../utils/logger';

class ContactService {
  private contacts: LinkUpContact[] = [];
  private requests: ContactRequest[] = [];

  async loadContacts(): Promise<LinkUpContact[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CONTACTS);
      this.contacts = data ? JSON.parse(data) : [];
      logger.info('ContactService', `Loaded ${this.contacts.length} local contacts`);
      return this.contacts;
    } catch (err) {
      logger.error('ContactService', 'Failed to load contacts:', err);
      return [];
    }
  }

  async loadRequests(): Promise<ContactRequest[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CONTACT_REQUESTS);
      this.requests = data ? JSON.parse(data) : [];
      logger.info('ContactService', `Loaded ${this.requests.length} contact requests`);
      return this.requests;
    } catch (err) {
      logger.error('ContactService', 'Failed to load contact requests:', err);
      return [];
    }
  }

  getContacts(): LinkUpContact[] {
    return this.contacts;
  }

  getTrustedContacts(): LinkUpContact[] {
    return this.contacts.filter((c) => c.state === 'trusted');
  }

  getBlockedContacts(): LinkUpContact[] {
    return this.contacts.filter((c) => c.state === 'blocked');
  }

  getRequests(): ContactRequest[] {
    return this.requests;
  }

  isBlocked(userId: string): boolean {
    return this.contacts.some((c) => c.userId === userId && c.state === 'blocked');
  }

  getFriendStatus(userId: string): 'none' | 'pending_outgoing' | 'pending_incoming' | 'accepted' | 'rejected' | 'blocked' {
    const contact = this.contacts.find((c) => c.userId === userId || c.deviceId === userId);
    if (contact) {
      if (contact.state === 'blocked') return 'blocked';
      if (contact.state === 'trusted') return 'accepted';
      if (contact.state === 'incoming_request') return 'pending_incoming';
    }
    const req = this.requests.find((r) => (r.senderId === userId || r.receiverId === userId) && r.status !== 'declined');
    if (req) {
      if (req.status === 'accepted') return 'accepted';
      if (req.status === 'declined') return 'rejected';
      if (req.status === 'pending') {
        return req.senderId === userId ? 'pending_incoming' : 'pending_outgoing';
      }
    }
    return 'none';
  }

  async sendContactRequest(peerId: string): Promise<string> {
    const { user, identity } = await identityService.getOrInitializeIdentity();
    const requestId = generateId('req');

    const profile: LinkUpProfile = {
      userId: user.id,
      deviceId: identity.id,
      displayName: user.displayName || user.name,
      username: user.username,
      avatarUri: user.avatar,
      bio: user.bio,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const requestObj: ContactRequest = {
      id: requestId,
      senderId: user.id,
      receiverId: peerId,
      profile,
      status: 'pending',
      createdAt: Date.now(),
      expiresAt: Date.now() + 86400000 * 7, // 7 days expiration
    };

    this.requests = [requestObj, ...this.requests.filter((r) => r.id !== requestId)];
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACT_REQUESTS, JSON.stringify(this.requests));

    const packet = createPacket('MESSAGE', generateId('cpacket'), user.id, peerId, {
      contactSignalType: 'CONTACT_REQUEST',
      payload: {
        requestId,
        senderProfile: profile,
        senderPublicKey: identity.publicKey,
        timestamp: Date.now(),
      },
    });

    await realNearbyTransport.sendMessage(peerId, {
      id: packet.id,
      conversationId: `contact_${peerId}`,
      senderId: user.id,
      recipientId: peerId,
      text: JSON.stringify(packet),
      content: JSON.stringify(packet),
      timestamp: Date.now(),
      type: 'system',
      status: 'sending',
      isOutgoing: true,
    });

    logger.info('ContactService', `Sent connection request ${requestId} to ${peerId}`);
    return requestId;
  }

  async handleIncomingContactRequest(senderId: string, payload: any): Promise<void> {
    if (this.isBlocked(senderId)) {
      logger.info('ContactService', `Suppressed contact request from blocked peer ${senderId}`);
      return;
    }

    const { requestId, senderProfile, senderPublicKey } = payload;
    const requestObj: ContactRequest = {
      id: requestId,
      senderId,
      receiverId: senderProfile.userId,
      profile: senderProfile,
      status: 'pending',
      createdAt: Date.now(),
    };

    this.requests = [requestObj, ...this.requests.filter((r) => r.id !== requestId)];
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACT_REQUESTS, JSON.stringify(this.requests));

    // Add discovered contact entry
    const existing = this.contacts.find((c) => c.userId === senderId);
    if (!existing || existing.state === 'discovered') {
      const contactObj: LinkUpContact = {
        userId: senderId,
        deviceId: senderProfile.deviceId || senderId,
        profile: senderProfile,
        publicKey: senderPublicKey,
        state: 'incoming_request',
        verificationState: 'unverified',
        addedAt: Date.now(),
        lastSeenAt: Date.now(),
      };
      this.contacts = [contactObj, ...this.contacts.filter((c) => c.userId !== senderId)];
      await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(this.contacts));
    }

    logger.info('ContactService', `Received incoming contact request ${requestId} from ${senderProfile.displayName}`);
  }

  async acceptContactRequest(requestId: string): Promise<void> {
    const request = this.requests.find((r) => r.id === requestId);
    if (!request) return;

    request.status = 'accepted';
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACT_REQUESTS, JSON.stringify(this.requests));

    const contact: LinkUpContact = {
      userId: request.senderId,
      deviceId: request.profile.deviceId || request.senderId,
      profile: request.profile,
      publicKey: 'lk_pub_' + request.senderId,
      state: 'trusted',
      verificationState: 'unverified',
      addedAt: Date.now(),
      lastSeenAt: Date.now(),
    };

    this.contacts = [contact, ...this.contacts.filter((c) => c.userId !== request.senderId)];
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(this.contacts));

    const { user, identity } = await identityService.getOrInitializeIdentity();
    const packet = createPacket('MESSAGE', generateId('cpacket'), user.id, request.senderId, {
      contactSignalType: 'CONTACT_ACCEPT',
      payload: {
        requestId,
        responderProfile: {
          userId: user.id,
          deviceId: identity.id,
          displayName: user.displayName || user.name,
          username: user.username,
          avatarUri: user.avatar,
          bio: user.bio,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        responderPublicKey: identity.publicKey,
        timestamp: Date.now(),
      },
    });

    await realNearbyTransport.sendMessage(request.senderId, {
      id: packet.id,
      conversationId: `contact_${request.senderId}`,
      senderId: user.id,
      recipientId: request.senderId,
      text: JSON.stringify(packet),
      content: JSON.stringify(packet),
      timestamp: Date.now(),
      type: 'system',
      status: 'sending',
      isOutgoing: true,
    });

    logger.info('ContactService', `Accepted contact request ${requestId}. Added ${request.profile.displayName} as Trusted Contact.`);
  }

  async declineContactRequest(requestId: string): Promise<void> {
    const request = this.requests.find((r) => r.id === requestId);
    if (!request) return;

    request.status = 'declined';
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACT_REQUESTS, JSON.stringify(this.requests));
    logger.info('ContactService', `Declined contact request ${requestId}`);
  }

  async blockContact(userId: string): Promise<void> {
    const existing = this.contacts.find((c) => c.userId === userId);
    const updatedProfile: LinkUpProfile = existing
      ? existing.profile
      : {
          userId,
          deviceId: userId,
          displayName: 'Blocked Peer',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

    const blockedContact: LinkUpContact = {
      userId,
      deviceId: updatedProfile.deviceId,
      profile: updatedProfile,
      publicKey: existing?.publicKey || '',
      state: 'blocked',
      verificationState: 'unverified',
      addedAt: existing?.addedAt || Date.now(),
    };

    this.contacts = [blockedContact, ...this.contacts.filter((c) => c.userId !== userId)];
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(this.contacts));
    logger.info('ContactService', `Blocked user ${userId}. Suppressing all packets.`);
  }

  async unblockContact(userId: string): Promise<void> {
    this.contacts = this.contacts.filter((c) => c.userId !== userId);
    await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(this.contacts));
    logger.info('ContactService', `Unblocked user ${userId}`);
  }

  async markContactVerified(userId: string): Promise<void> {
    const existing = this.contacts.find((c) => c.userId === userId);
    if (existing) {
      existing.verificationState = 'verified';
      existing.verifiedAt = Date.now();
      await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(this.contacts));
      logger.info('ContactService', `Marked contact ${userId} as Verified 🛡️`);
    }
  }

  async markContactMismatch(userId: string): Promise<void> {
    const existing = this.contacts.find((c) => c.userId === userId);
    if (existing) {
      existing.verificationState = 'mismatch';
      await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(this.contacts));
      logger.warn('ContactService', `Marked contact ${userId} as Identity Mismatch ⚠️`);
    }
  }

  async updateProfile(newProfile: LinkUpProfile): Promise<void> {
    const { user } = await identityService.getOrInitializeIdentity();
    await identityService.updateProfile({
      displayName: newProfile.displayName,
      username: newProfile.username,
      avatar: newProfile.avatarUri,
      bio: newProfile.bio,
    });

    // Broadcast profile update to trusted peers
    const trusted = this.getTrustedContacts();
    for (const contact of trusted) {
      const packet = createPacket('MESSAGE', generateId('cpacket'), user.id, contact.userId, {
        contactSignalType: 'PROFILE_UPDATE',
        payload: {
          profile: newProfile,
          signature: 'sig_' + user.id,
          timestamp: Date.now(),
        },
      });

      realNearbyTransport.sendMessage(contact.userId, {
        id: packet.id,
        conversationId: `contact_${contact.userId}`,
        senderId: user.id,
        recipientId: contact.userId,
        text: JSON.stringify(packet),
        content: JSON.stringify(packet),
        timestamp: Date.now(),
        type: 'system',
        status: 'sending',
        isOutgoing: true,
      });
    }

    logger.info('ContactService', 'Updated local user profile and broadcasted to trusted peers');
  }
}

export const contactService = new ContactService();
export default contactService;
