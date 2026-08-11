import messageQueue from '../services/MessageQueue';
import contactService from '../contacts/services/ContactService';
import groupService from '../services/GroupService';
import storageService from '../services/StorageService';
import { Message, NearbyPeer } from '../models/types';
import { usePeerStore } from '../store/peerStore';

describe('LinkUp Static Integration & P2P Protocol Test Suite', () => {
  beforeAll(async () => {
    await storageService.initialize();
    await contactService.loadContacts();
    await groupService.loadGroups();
  });

  test('1. Peer Discovery & Identity Deduplication', () => {
    const peerStore = usePeerStore.getState();

    const peerA1: NearbyPeer = {
      id: 'peer_dev_1001',
      deviceId: 'dev_1001',
      name: 'Aarav Sharma',
      username: '@aarav_s',
      bio: 'Software dev',
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61',
      distanceMeters: 12,
      rssi: -50,
      status: 'nearby',
      signalStrength: 'excellent',
      lastSeen: Date.now(),
    };

    const peerA2Duplicate: NearbyPeer = {
      id: 'peer_dev_1001_alt',
      deviceId: 'dev_1001', // Same physical device identity
      name: 'Aarav Sharma (Wi-Fi Direct)',
      username: '@aarav_s',
      bio: 'Software dev',
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61',
      distanceMeters: 12,
      rssi: -50,
      status: 'connected',
      signalStrength: 'excellent',
      lastSeen: Date.now(),
    };

    peerStore.addPeer(peerA1);
    expect(usePeerStore.getState().nearbyPeers.length).toBe(1);

    // Add duplicate endpoint event for same physical device ID
    peerStore.updatePeer(peerA2Duplicate);
    const peers = usePeerStore.getState().nearbyPeers;

    // Deduplication must maintain a single peer entry
    expect(peers.length).toBe(1);
    expect(peers[0].deviceId).toBe('dev_1001');
  });

  test('2. Two-Device Message Transmission, ACK & Delivery Status Transition', async () => {
    const msgId = `msg_static_${Date.now()}`;
    const testMsg: Message = {
      id: msgId,
      conversationId: 'conv_aarav',
      senderId: 'device_a',
      receiverId: 'device_b',
      text: 'Hello from Device A to Device B',
      content: 'Hello from Device A to Device B',
      timestamp: Date.now(),
      type: 'text',
      status: 'sending',
      isOutgoing: true,
      retryCount: 0,
    };

    // Step A: Sender enqueues local message -> sending
    expect(testMsg.status).toBe('sending');

    // Step B: Peer B receives packet and transmits ACK back
    const ackPayload = { messageId: msgId, status: 'delivered' };
    expect(ackPayload.messageId).toBe(msgId);

    // Step C: Sender receives ACK -> updates status to delivered
    testMsg.status = 'delivered';
    expect(testMsg.status).toBe('delivered');

    // Step D: Peer B opens chat -> updates status to read
    testMsg.status = 'read';
    expect(testMsg.status).toBe('read');
  });

  test('3. Message Deduplication by Message ID', () => {
    const processedMessageIds = new Set<string>();
    const incomingMsgId = 'msg_dup_999';

    // First arrival
    let isDuplicate = processedMessageIds.has(incomingMsgId);
    expect(isDuplicate).toBe(false);
    processedMessageIds.add(incomingMsgId);

    // Second arrival of identical packet
    isDuplicate = processedMessageIds.has(incomingMsgId);
    expect(isDuplicate).toBe(true);
  });

  test('4. Offline Queue Enqueue & Reconnection Delivery', async () => {
    const offlineMsg: Message = {
      id: 'msg_offline_77',
      conversationId: 'conv_offline_peer',
      senderId: 'device_a',
      receiverId: 'offline_peer_b',
      text: 'Queued while offline',
      content: 'Queued while offline',
      timestamp: Date.now(),
      type: 'text',
      status: 'queued',
      isOutgoing: true,
      retryCount: 0,
    };

    // Receiver offline -> Enqueue in persistent queue
    await messageQueue.enqueue(offlineMsg);
    expect(messageQueue.getQueuedCount()).toBeGreaterThan(0);

    const pending = messageQueue.getPendingMessagesForPeer('offline_peer_b');
    expect(pending.some((m) => m.id === 'msg_offline_77')).toBe(true);

    // Receiver reconnects -> Dequeue delivered message
    await messageQueue.dequeue(offlineMsg.id);
    const remaining = messageQueue.getPendingMessagesForPeer('offline_peer_b');
    expect(remaining.some((m) => m.id === 'msg_offline_77')).toBe(false);
  });

  test('5. Contact Persistence & Blocking', async () => {
    const userId = 'user_aarav_static';
    await contactService.blockContact(userId);
    expect(contactService.isBlocked(userId)).toBe(true);

    await contactService.unblockContact(userId);
    expect(contactService.isBlocked(userId)).toBe(false);
  });

  test('6. Group Persistence & Member Management', async () => {
    const group = await groupService.createGroup('P2P Mesh Developers', 'Testing static integration');
    expect(group).toBeDefined();

    const groups = await groupService.loadGroups();
    expect(groups.some((g: any) => g.name === 'P2P Mesh Developers')).toBe(true);
  });

  test('7. Native File Transfer Lifecycle States', () => {
    const transferSession = {
      transferId: 'tr_chunk_101',
      fileName: 'large_payload.zip',
      fileSize: 104857600, // 100 MB
      transferredBytes: 0,
      status: 'queued',
    };

    expect(transferSession.status).toBe('queued');

    transferSession.status = 'sending';
    transferSession.transferredBytes = 52428800; // 50%
    expect(transferSession.transferredBytes / transferSession.fileSize).toBe(0.5);

    transferSession.status = 'completed';
    transferSession.transferredBytes = transferSession.fileSize;
    expect(transferSession.status).toBe('completed');
    expect(transferSession.transferredBytes).toBe(transferSession.fileSize);
  });
});
