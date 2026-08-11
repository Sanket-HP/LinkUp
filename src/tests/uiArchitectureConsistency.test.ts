import storageService from '../services/StorageService';
import identityService from '../services/IdentityService';
import messageRepository from '../repositories/MessageRepository';
import trustService from '../services/TrustService';
import contactService from '../contacts/services/ContactService';
import conversationSessionService from '../services/ConversationSessionService';
import { useConversationStore } from '../store/conversationStore';
import { useMessageStore } from '../store/messageStore';
import { Message, NearbyPeer } from '../models/types';
import { generateId } from '../utils/idGenerator';

describe('UI & Architecture Consistency Automated Test Suite', () => {
  beforeAll(async () => {
    await storageService.initialize();
  });

  test('1. Profile setup empty first-run defaults & local avatar persistence', async () => {
    const { user } = await identityService.getOrInitializeIdentity();
    expect(user).toBeDefined();
    expect(user.avatar || '').not.toContain('unsplash.com');
  });

  test('2. Conversation ID consistency & getConversationByPeerId()', () => {
    const peer: NearbyPeer = {
      id: 'peer_ui_101',
      deviceId: 'dev_peer_101',
      name: 'Ananya Roy',
      username: '@ananya',
      bio: 'LinkUp P2P node',
      avatar: '',
      distanceMeters: 5,
      status: 'connected',
      signalStrength: 'excellent',
      rssi: -50,
      lastSeen: Date.now(),
    };

    const conv = useConversationStore.getState().getOrCreateConversation(peer);
    expect(conv.id).toBe('conv_peer_ui_101');

    const retrieved = useConversationStore.getState().getConversationByPeerId('peer_ui_101');
    expect(retrieved?.id).toBe('conv_peer_ui_101');
  });

  test('3. Persistent mute state in SQLite settings', async () => {
    const peerId = 'peer_mute_202';
    expect(await storageService.getContactMuteState(peerId)).toBe(false);

    await storageService.saveContactMuteState(peerId, true);
    expect(await storageService.getContactMuteState(peerId)).toBe(true);

    await storageService.saveContactMuteState(peerId, false);
    expect(await storageService.getContactMuteState(peerId)).toBe(false);
  });

  test('4. Clear chat deletes messages from SQLite database', async () => {
    const convId = 'conv_clear_303';
    const msg: Message = {
      id: 'msg_clear_303',
      conversationId: convId,
      senderId: 'me',
      receiverId: 'peer_clear_303',
      text: 'Message to be cleared',
      content: 'Message to be cleared',
      timestamp: Date.now(),
      type: 'text',
      status: 'delivered',
      isOutgoing: true,
    };

    await messageRepository.saveMessage(msg);
    const initialMap = await messageRepository.getMessagesMap();
    expect(initialMap[convId]?.length).toBe(1);

    await useMessageStore.getState().clearMessages(convId);
    const clearedMap = await messageRepository.getMessagesMap();
    expect(clearedMap[convId] || []).toHaveLength(0);
  });

  test('5. Block persistence & ConversationSessionService BLOCKED state', async () => {
    const peerId = 'peer_block_404';
    await contactService.blockContact(peerId);
    expect(contactService.isBlocked(peerId)).toBe(true);

    const { securityState } = await conversationSessionService.openConversation(peerId, `conv_${peerId}`);
    expect(securityState).toBe('blocked');

    await contactService.unblockContact(peerId);
    expect(contactService.isBlocked(peerId)).toBe(false);
  });

  test('6. Trust state loading from SQLite & verified status', async () => {
    const peerId = 'peer_trust_505';
    await trustService.setTrustLevel(peerId, 'Rohan Verma', 'pub_rohan_505', 'VERIFIED');

    const records = await trustService.loadTrustRecords();
    expect(records.some((r) => r.userId === peerId && r.trustLevel === 'VERIFIED')).toBe(true);

    const level = trustService.getTrustLevel(peerId);
    expect(level).toBe('VERIFIED');
  });

  test('7. SQLite media, links, and docs count repository queries', async () => {
    const convId = 'conv_counts_606';
    const imgMsg: Message = {
      id: 'msg_img_606',
      conversationId: convId,
      senderId: 'me',
      receiverId: 'peer_606',
      text: 'photo.jpg',
      content: 'photo.jpg',
      timestamp: Date.now(),
      type: 'image',
      status: 'delivered',
      isOutgoing: true,
    };

    const linkMsg: Message = {
      id: 'msg_link_606',
      conversationId: convId,
      senderId: 'me',
      receiverId: 'peer_606',
      text: 'Check this link https://linkup.app',
      content: 'Check this link https://linkup.app',
      timestamp: Date.now(),
      type: 'text',
      status: 'delivered',
      isOutgoing: true,
    };

    await messageRepository.saveMessage(imgMsg);
    await messageRepository.saveMessage(linkMsg);

    const mediaCount = await messageRepository.getMediaCount(convId);
    const linksCount = await messageRepository.getLinksCount(convId);

    expect(mediaCount).toBeGreaterThanOrEqual(1);
    expect(linksCount).toBeGreaterThanOrEqual(1);
  });

  test('8. Synthetic peer rejection for secure session establishment', async () => {
    const syntheticPeerId = 'synthetic_peer_999';
    // Without public key, opening session must return 'unavailable'
    const { securityState } = await conversationSessionService.openConversation(syntheticPeerId, `conv_${syntheticPeerId}`);
    expect(securityState).toBe('unavailable');
  });
});
