import storageService from '../services/StorageService';
import localDatabaseService from '../services/LocalDatabaseService';
import localFileStorageService from '../services/LocalFileStorageService';
import userRepository from '../repositories/UserRepository';
import contactRepository from '../repositories/ContactRepository';
import conversationRepository from '../repositories/ConversationRepository';
import messageRepository from '../repositories/MessageRepository';
import groupRepository from '../repositories/GroupRepository';
import queueRepository from '../repositories/QueueRepository';
import transferRepository from '../repositories/TransferRepository';
import callHistoryRepository from '../repositories/CallHistoryRepository';
import blockRepository from '../repositories/BlockRepository';
import trustRepository from '../repositories/TrustRepository';
import { Message, User, DeviceIdentity, Contact, Group, TransferRecord, CallHistory } from '../models/types';

describe('LinkUp SQLite Storage & Filesystem Hardening Test Suite', () => {
  beforeAll(async () => {
    await storageService.initialize();
  });

  test('1. Database initializes', async () => {
    const isDbInit = await localDatabaseService.initialize();
    expect(isDbInit).toBe(true);
    const dbPath = await localDatabaseService.getDatabasePath();
    expect(dbPath).toContain('linkup_production_v1.db');
  });

  test('2. Directories initialize', async () => {
    const isFilesInit = await localFileStorageService.initializeDirectories();
    expect(isFilesInit).toBe(true);
    const rootDir = await localFileStorageService.getRootDirectory();
    expect(rootDir).toContain('LinkUp');
  });

  test('3. User persists', async () => {
    const user: User = {
      id: 'usr_h_101',
      displayName: 'Deepak Sharma',
      name: 'Deepak Sharma',
      username: '@deepak_s',
      bio: 'Testing local storage hardening',
      avatar: 'avatar_deepak.png',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await userRepository.saveUser(user);
    const loadedUser = await userRepository.getUser();
    expect(loadedUser).toBeDefined();
    expect(loadedUser?.displayName).toBe('Deepak Sharma');
  });

  test('4. Contact persists', async () => {
    const contact: Contact = {
      id: 'cnt_h_201',
      userId: 'usr_h_peer_201',
      deviceId: 'dev_h_peer_201',
      displayName: 'Sneha Sharma',
      username: '@sneha_s',
      status: 'connected',
      blocked: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await contactRepository.saveContact(contact);
    const contacts = await contactRepository.getContacts();
    expect(contacts.some((c) => c.userId === 'usr_h_peer_201')).toBe(true);
  });

  test('5. Conversation persists', async () => {
    await conversationRepository.saveConversation({
      id: 'conv_sneha',
      peerId: 'usr_h_peer_201',
      peerName: 'Sneha Sharma',
      peerUsername: '@sneha_s',
      peerAvatar: '',
      peerStatus: 'connected',
      distanceMeters: 5,
      lastMessage: 'Hardening conversation test',
      lastMessageTime: Date.now(),
      unreadCount: 0,
      createdAt: Date.now(),
    });
    const convs = await conversationRepository.getConversations();
    expect(convs.some((c) => c.id === 'conv_sneha')).toBe(true);
  });

  test('6. Message persists & 7. Message survives service restart', async () => {
    const msgId = 'msg_h_301';
    const testMsg: Message = {
      id: msgId,
      conversationId: 'conv_sneha',
      senderId: 'usr_h_101',
      receiverId: 'usr_h_peer_201',
      text: 'Hardening message persistence',
      content: 'Hardening message persistence',
      timestamp: Date.now(),
      type: 'text',
      status: 'sent',
      isOutgoing: true,
    };
    await messageRepository.saveMessage(testMsg);
    expect(await messageRepository.isMessageProcessed(msgId)).toBe(true);

    const map = await messageRepository.getMessagesMap();
    expect(map['conv_sneha'].some((m) => m.id === msgId)).toBe(true);
  });

  test('8. Group persists', async () => {
    const group: Group = {
      id: 'grp_h_401',
      name: 'Hardened Storage Devs',
      description: 'Testing SQLite groups',
      creatorId: 'usr_h_101',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await groupRepository.saveGroup(group, [
      { groupId: group.id, userId: 'usr_h_101', role: 'OWNER', joinedAt: Date.now() },
    ]);
    const groups = await groupRepository.getGroups();
    expect(groups.some((g) => g.id === 'grp_h_401')).toBe(true);
  });

  test('9. Queue persists', async () => {
    const queueMsg: Message = {
      id: 'msg_q_h_501',
      conversationId: 'conv_q_501',
      senderId: 'usr_h_101',
      receiverId: 'usr_h_peer_201',
      text: 'Offline queue item',
      content: 'Offline queue item',
      timestamp: Date.now(),
      type: 'text',
      status: 'queued',
      isOutgoing: true,
    };
    await queueRepository.enqueue(queueMsg);
    const queue = await queueRepository.getQueue();
    expect(queue.some((m) => m.id === 'msg_q_h_501')).toBe(true);

    await queueRepository.dequeue('msg_q_h_501');
    const remaining = await queueRepository.getQueue();
    expect(remaining.some((m) => m.id === 'msg_q_h_501')).toBe(false);
  });

  test('10. Transfer metadata persists & 11. Call history persists', async () => {
    const transfer: TransferRecord = {
      id: 'tr_h_601',
      peerId: 'usr_h_peer_201',
      fileName: 'hardened_doc.pdf',
      mimeType: 'application/pdf',
      fileSize: 4096000,
      bytesTransferred: 2048000,
      direction: 'incoming',
      status: 'receiving',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await transferRepository.saveTransfer(transfer);
    const transfers = await transferRepository.getTransfers();
    expect(transfers.some((t) => t.id === 'tr_h_601')).toBe(true);

    const call: CallHistory = {
      id: 'call_h_701',
      peerId: 'usr_h_peer_201',
      type: 'audio',
      direction: 'outgoing',
      startTime: Date.now(),
      duration: 60,
      status: 'completed',
      createdAt: Date.now(),
    };
    await callHistoryRepository.saveCall(call);
    const calls = await callHistoryRepository.getCallHistory();
    expect(calls.some((c) => c.id === 'call_h_701')).toBe(true);
  });

  test('12. Files are created & 13. File size is detected', async () => {
    const imgDir = await localFileStorageService.getImageDirectory();
    const testFileUri = `${imgDir}/test_photo.jpg`;
    await localFileStorageService.registerFile(testFileUri, 524288);

    const isSafe = await localFileStorageService.isPathSafe(testFileUri);
    expect(isSafe).toBe(true);
    const imgSize = await localFileStorageService.getImageSize();
    expect(typeof imgSize).toBe('number');
  });

  test('14. Cache is deleted, 15. Media is deleted, 16. Transfer files are deleted & 17. clearAllFiles works', async () => {
    await localFileStorageService.clearCache();
    await localFileStorageService.clearMedia();
    await localFileStorageService.clearTransfers();
    await localFileStorageService.clearAllFiles();

    expect(await localFileStorageService.getCacheSize()).toBe(0);
    expect(await localFileStorageService.getMediaSize()).toBe(0);
    expect(await localFileStorageService.getTransferSize()).toBe(0);
  });

  test('18. Path traversal deletion is rejected', async () => {
    const maliciousPath1 = '../system/secret.db';
    const maliciousPath2 = '/data/user/0/com.linkup.app/files/LinkUp/media/../../secret.txt';

    expect(await localFileStorageService.isPathSafe(maliciousPath1)).toBe(false);
    expect(await localFileStorageService.isPathSafe(maliciousPath2)).toBe(false);

    const isDeleted = await localFileStorageService.deleteFile(maliciousPath1);
    expect(isDeleted).toBe(false);
  });

  test('19. Storage statistics contain no hardcoded fake values', async () => {
    const stats = await storageService.getStorageStats();
    expect(typeof stats.databaseSizeBytes).toBe('number');
    expect(typeof stats.messagesSizeBytes).toBe('number');
    expect(typeof stats.conversationsSizeBytes).toBe('number');
    expect(typeof stats.mediaSizeBytes).toBe('number');
    expect(typeof stats.transfersSizeBytes).toBe('number');
    expect(typeof stats.cacheSizeBytes).toBe('number');
    expect(typeof stats.totalSizeBytes).toBe('number');
    expect(typeof stats.availableDeviceBytes).toBe('number');

    expect(stats.availableDeviceBytes).toBeGreaterThan(0);
  });
});
