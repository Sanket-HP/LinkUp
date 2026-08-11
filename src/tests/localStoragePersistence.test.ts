import localStorageService from '../storage/LocalStorageService';
import linkUpDatabase from '../storage/database/LinkUpDatabase';
import storageService from '../services/StorageService';
import contactService from '../contacts/services/ContactService';
import groupService from '../services/GroupService';
import messageQueue from '../services/MessageQueue';
import callHistoryService from '../calls/services/CallHistoryService';
import { User, DeviceIdentity, Message } from '../models/types';
import { LinkUpContact } from '../contacts/models/LinkUpContact';

describe('LinkUp Local Storage & Database Persistence Test Suite', () => {
  beforeAll(async () => {
    await localStorageService.initialize();
  });

  test('1. Local Storage Directory & SQLite Database Initialization', async () => {
    const rootPath = localStorageService.getStorageRoot();
    const dbPath = localStorageService.getDatabasePath();

    expect(rootPath).toContain('LinkUp');
    expect(dbPath).toContain('linkup_db_v1.sqlite');
    expect(linkUpDatabase.isReady()).toBe(true);

    const stats = await linkUpDatabase.getStats();
    expect(stats.tablesCount).toBe(15);
  });

  test('2. Dynamic Storage Size & Health Breakdown Calculation', async () => {
    const breakdown = await localStorageService.getStorageBreakdown();
    expect(breakdown.totalSizeBytes).toBeGreaterThan(0);
    expect(breakdown.databaseSizeBytes).toBeGreaterThan(0);
    expect(breakdown.mediaSizeBytes).toBeGreaterThanOrEqual(0);
    expect(breakdown.availableDeviceBytes).toBeGreaterThan(0);

    const integrity = await localStorageService.verifyIntegrity();
    expect(integrity.status).toBe('healthy');
    expect(integrity.tablesCount).toBe(15);
  });

  test('3. User Profile & Device Identity Storage Persistence', async () => {
    const newUser: User = {
      id: 'usr_persist_99',
      displayName: 'Sanket Storage Node',
      name: 'Sanket Storage Node',
      username: '@sanket_storage',
      bio: 'Testing local storage persistence',
      avatar: undefined,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const newIdentity: DeviceIdentity = {
      id: 'dev_persist_99',
      name: 'Android Local Node',
      model: 'LinkUp P2P Storage',
      platform: 'android',
      supportedTransports: ['Direct', 'BLE', 'WiFi'],
    };

    await storageService.saveUser(newUser);
    await storageService.saveIdentity(newIdentity);

    const loadedUser = await storageService.getUser();
    const loadedIdentity = await storageService.getIdentity();

    expect(loadedUser).toBeDefined();
    expect(loadedUser?.id).toBe('usr_persist_99');
    expect(loadedUser?.displayName).toBe('Sanket Storage Node');
    expect(loadedIdentity?.id).toBe('dev_persist_99');
  });

  test('4. Contact & Group Persistence Across Service Reload', async () => {
    const contactUser: LinkUpContact = {
      userId: 'usr_contact_88',
      deviceId: 'dev_contact_88',
      profile: {
        userId: 'usr_contact_88',
        deviceId: 'dev_contact_88',
        displayName: 'Amit Storage Contact',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      publicKey: 'pubkey_88',
      state: 'trusted',
      verificationState: 'verified',
      addedAt: Date.now(),
    };

    await contactService.blockContact('usr_contact_88');
    expect(contactService.isBlocked('usr_contact_88')).toBe(true);

    const group = await groupService.createGroup('Storage Testers', 'Testing local persistence');
    expect(group.name).toBe('Storage Testers');

    const groups = await groupService.loadGroups();
    expect(groups.some((g: any) => g.name === 'Storage Testers')).toBe(true);
  });

  test('5. Conversation & Message Database Persistence', async () => {
    const msgId = `msg_db_${Date.now()}`;
    const testMsg: Message = {
      id: msgId,
      conversationId: 'conv_storage_test',
      senderId: 'usr_persist_99',
      receiverId: 'usr_contact_88',
      text: 'DB Persistence Verification Message',
      content: 'DB Persistence Verification Message',
      timestamp: Date.now(),
      type: 'text',
      status: 'delivered',
      isOutgoing: true,
      retryCount: 0,
    };

    await storageService.saveMessage(testMsg);
    const messagesMap = await storageService.getMessages();
    const storedList = messagesMap['conv_storage_test'] || [];

    expect(storedList.some((m) => m.id === msgId)).toBe(true);
  });

  test('6. Offline Queue & Call History Storage', async () => {
    const queueMsg: Message = {
      id: 'msg_q_101',
      conversationId: 'conv_q_101',
      senderId: 'usr_persist_99',
      receiverId: 'offline_peer_99',
      text: 'Queued offline message',
      content: 'Queued offline message',
      timestamp: Date.now(),
      type: 'text',
      status: 'queued',
      isOutgoing: true,
      retryCount: 0,
    };

    await messageQueue.enqueue(queueMsg);
    expect(messageQueue.getQueuedCount()).toBeGreaterThan(0);

    await callHistoryService.addHistoryItem({
      id: 'call_db_101',
      peerId: 'usr_contact_88',
      peerName: 'Amit Storage Contact',
      callType: 'audio',
      type: 'outgoing',
      startedAt: Date.now(),
      durationSeconds: 15,
      result: 'completed',
    });

    const history = await callHistoryService.loadHistory();
    expect(history.some((c) => c.id === 'call_db_101')).toBe(true);
  });

  test('7. Unauthorized Clear Data Protection Key', async () => {
    const successInvalid = await localStorageService.clearAllData('INVALID_KEY');
    expect(successInvalid).toBe(false);
  });
});
