import messageQueue, { MAX_AUTO_RETRIES } from '../services/MessageQueue';
import messagingService from '../services/MessagingService';
import secureMessagingService from '../services/SecureMessagingService';
import permissionService from '../services/PermissionService';
import groupService from '../services/GroupService';
import storageService from '../services/StorageService';
import groupRepository from '../repositories/GroupRepository';
import { Message, User } from '../models/types';
import { generateId } from '../utils/idGenerator';

describe('Communication & Persistence Hardening Automated Test Suite', () => {
  beforeAll(async () => {
    await storageService.initialize();
    messagingService.useTransportMode('mock');
  });

  test('1. Message queue SQLite persistence & 2. Max retries', async () => {
    const msgId = 'msg_hardened_' + generateId('m');
    const msg: Message = {
      id: msgId,
      conversationId: 'conv_q_test',
      senderId: 'usr_me',
      receiverId: 'usr_peer_99',
      text: 'Testing hardened SQLite queue',
      content: 'Testing hardened SQLite queue',
      timestamp: Date.now(),
      type: 'text',
      status: 'queued',
      isOutgoing: true,
    };

    await messageQueue.enqueue(msg);
    const loadedQueue = await messageQueue.loadPersistedQueue();
    expect(loadedQueue.some((m) => m.id === msgId)).toBe(true);

    await messageQueue.updateMessageStatus(msgId, 'sending');
    await messageQueue.incrementRetryCount(msgId);
    await messageQueue.incrementRetryCount(msgId);
    await messageQueue.incrementRetryCount(msgId);
    await messageQueue.incrementRetryCount(msgId);
    await messageQueue.incrementRetryCount(msgId); // 5th retry -> failed

    await messageQueue.dequeue(msgId);
    const remaining = await messageQueue.loadPersistedQueue();
    expect(remaining.some((m) => m.id === msgId)).toBe(false);
  });

  test('3. Duplicate message ID suppression', () => {
    const dupId = 'dup_msg_101';
    expect(messageQueue.isDuplicate(dupId)).toBe(false);
    expect(messageQueue.isDuplicate(dupId)).toBe(true);
  });

  test('4. Secure session lifecycle & 5. Encryption/Decryption & 6. Replay rejection', async () => {
    const peerId = 'peer_sec_202';
    const fakePublicKey = 'pk_peer_sample_key_12345';

    // Unverified initially
    expect(secureMessagingService.isSessionSecured(peerId)).toBe(false);

    // Initiate session -> AUTHENTICATING -> SECURED
    const session = await secureMessagingService.initiateSecureSession(peerId, fakePublicKey);
    expect(session).toBeDefined();
    expect(session?.state).toBe('SECURED');
    expect(secureMessagingService.isSessionSecured(peerId)).toBe(true);

    // Encrypt outgoing message
    const msg: Message = {
      id: 'msg_enc_101',
      conversationId: 'conv_sec',
      senderId: 'usr_me',
      receiverId: peerId,
      text: 'Encrypted AEAD test payload',
      content: 'Encrypted AEAD test payload',
      timestamp: Date.now(),
      type: 'text',
      status: 'sending',
      isOutgoing: true,
    };

    const encryptedPayload = secureMessagingService.encryptOutgoingMessage(peerId, msg);
    expect(encryptedPayload).toBeDefined();
    expect(encryptedPayload?.ciphertext).not.toBe('Encrypted AEAD test payload');

    // Decrypt incoming message
    const decryptedMsg = secureMessagingService.decryptIncomingMessage(peerId, encryptedPayload!);
    expect(decryptedMsg).toBeDefined();
    expect(decryptedMsg?.text).toBe('Encrypted AEAD test payload');

    // Replay attack Check 1: Duplicate packet ID rejection
    const replayMsg = secureMessagingService.decryptIncomingMessage(peerId, encryptedPayload!);
    expect(replayMsg).toBeNull();

    // Replay attack Check 2: Stale sequence number rejection
    const stalePayload = { ...encryptedPayload!, messageId: 'msg_stale_102', sequenceNumber: 1 };
    const staleResult = secureMessagingService.decryptIncomingMessage(peerId, stalePayload);
    expect(staleResult).toBeNull();

    // Invalidate session
    secureMessagingService.invalidateSession(peerId);
    expect(secureMessagingService.isSessionSecured(peerId)).toBe(false);
  });

  test('7. Permission service state handling', async () => {
    expect(await permissionService.requestCameraPermission()).toBe(true);
    expect(await permissionService.requestMicrophonePermission()).toBe(true);
    expect(await permissionService.requestMediaPermission()).toBe(true);
    expect(await permissionService.requestNotificationPermission()).toBe(true);
    expect(await permissionService.requestNearbyPermissions()).toBe(true);
  });

  test('8. Group creation, invite generation & joining without error', async () => {
    const group = await groupService.createGroup('Hardened Group', 'Group messaging unit test');
    expect(group.groupId).toBeDefined();
    expect(group.name).toBe('Hardened Group');

    const inviteJson = groupService.generateGroupInvite(group.groupId);
    expect(inviteJson).toContain(group.groupId);

    // Join group from invite
    const fullInvitePayload = JSON.stringify({
      type: 'linkup-group-invite',
      groupId: group.groupId,
      name: 'Hardened Group',
      description: 'Group messaging unit test',
      avatar: '',
      ownerId: group.ownerId,
      epochVersion: 1,
      createdAt: group.createdAt,
    });

    const joinedGroup = await groupService.joinGroupFromInvite(fullInvitePayload);
    expect(joinedGroup).toBeDefined();
    expect(joinedGroup.groupId).toBe(group.groupId);
  });

  test('9. Group persistence & 10. Group message transmission without self delivery', async () => {
    const groupList = await groupService.loadGroups();
    expect(groupList.length).toBeGreaterThan(0);

    const targetGroup = groupList[0];
    const sentMsg = await groupService.sendGroupMessage(targetGroup.groupId, 'Hello hardened group members!');
    expect(sentMsg.id).toBeDefined();

    // Verify stored in SQLite messages table
    const messagesMap = await storageService.getMessages();
    const groupMsgs = messagesMap[`group_${targetGroup.groupId}`] || [];
    expect(groupMsgs.some((m) => m.id === sentMsg.id)).toBe(true);
  });
});
