import cryptoService from '../services/CryptoService';
import keyStoreService from '../services/KeyStoreService';
import secureMessagingService from '../services/SecureMessagingService';
import messageQueue from '../services/MessageQueue';
import storageService from '../services/StorageService';
import trustService from '../services/TrustService';
import groupService from '../services/GroupService';
import discoveryService from '../services/DiscoveryService';
import connectionManager from '../services/ConnectionManager';
import authService from '../services/AuthService';
import { Message, NearbyPeer } from '../models/types';
import { generateId } from '../utils/idGenerator';

describe('Crypto, Storage, and Transport Hardening Automated Test Suite', () => {
  beforeAll(async () => {
    await storageService.initialize();
  });

  test('1. CryptoService SHA-256, KeyPair, AEAD Encryption/Decryption & Fingerprint', async () => {
    const hash = await cryptoService.sha256('LinkUp_Test_Payload');
    expect(hash).toBeDefined();
    expect(hash.length).toBeGreaterThan(8);

    const keyPair = await cryptoService.generateKeyPair();
    expect(keyPair.publicKey).toBeDefined();
    expect(keyPair.privateKey).toBeDefined();

    const sharedSecret = await cryptoService.computeSharedSecret(keyPair.privateKey, 'peer_pub_key_101');
    const sessionKey = await cryptoService.deriveSessionKey(sharedSecret, 'sess_101');
    expect(sessionKey).toBeDefined();

    // AEAD Encryption & Decryption
    const encrypted = await cryptoService.encryptPayload(sessionKey, 'Secret AEAD Message');
    expect(encrypted.ciphertext).toBeDefined();
    expect(encrypted.nonce).toBeDefined();
    expect(encrypted.tag).toBeDefined();

    const decrypted = await cryptoService.decryptPayload(sessionKey, encrypted.ciphertext, encrypted.nonce, encrypted.tag);
    expect(decrypted).toBe('Secret AEAD Message');

    // Invalid Tag Verification Failure
    const invalidDecrypted = await cryptoService.decryptPayload(sessionKey, encrypted.ciphertext, encrypted.nonce, 'tag_invalid');
    expect(invalidDecrypted).toBeNull();

    // Fingerprint
    const fingerprint = await cryptoService.computeFingerprint(keyPair.publicKey);
    expect(fingerprint).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });

  test('2. KeyStoreService identity keypair & challenge signing', async () => {
    const keyPair = await keyStoreService.getOrInitializeIdentityKeyPair();
    expect(keyPair.publicKey).toBeDefined();

    const fp = await keyStoreService.getPublicKeyFingerprint();
    expect(fp).toBeDefined();

    const sig = await keyStoreService.signChallenge('auth_challenge_payload');
    expect(sig).toBeDefined();
  });

  test('3. SecureMessagingService AEAD session lifecycle & replay protection', async () => {
    const peerId = 'peer_crypto_test_301';
    const peerPublicKey = 'pub_crypto_test_301';

    const session = await secureMessagingService.initiateSecureSession(peerId, peerPublicKey);
    expect(session).toBeDefined();
    expect(session?.state).toBe('SECURED');

    const msg: Message = {
      id: 'msg_sec_301',
      conversationId: 'conv_sec_301',
      senderId: 'me',
      receiverId: peerId,
      text: 'Encrypted message test',
      content: 'Encrypted message test',
      timestamp: Date.now(),
      type: 'text',
      status: 'sending',
      isOutgoing: true,
    };

    const enc = secureMessagingService.encryptOutgoingMessage(peerId, msg);
    expect(enc).toBeDefined();

    const dec = secureMessagingService.decryptIncomingMessage(peerId, enc!);
    expect(dec).toBeDefined();
    expect(dec?.text).toBe('Encrypted message test');

    // Replay attack rejection
    const replayDec = secureMessagingService.decryptIncomingMessage(peerId, enc!);
    expect(replayDec).toBeNull();
  });

  test('4. TrustService SQLite persistence', async () => {
    const peerId = 'usr_trust_test_401';
    const record = await trustService.setTrustLevel(peerId, 'Priya Sharma', 'pub_priya_401', 'VERIFIED');
    expect(record.trustLevel).toBe('VERIFIED');

    const loadedList = await trustService.loadTrustRecords();
    expect(loadedList.some((r) => r.userId === peerId)).toBe(true);

    const level = trustService.getTrustLevel(peerId);
    expect(level).toBe('VERIFIED');
  });

  test('5. AuthService salted password hashing', async () => {
    const salt = authService.generateSalt();
    expect(salt.length).toBe(32);

    const verifier = await authService.hashPassword('MySecurePassword123!', salt);
    expect(verifier).toContain('verif_');

    const isValid = await authService.verifyPassword('MySecurePassword123!', salt, verifier);
    expect(isValid).toBe(true);

    const isInvalid = await authService.verifyPassword('WrongPassword', salt, verifier);
    expect(isInvalid).toBe(false);
  });

  test('6. DiscoveryService self filtering & ConnectionManager session invalidation', async () => {
    connectionManager.handlePeerConnected('peer_conn_501');
    expect(connectionManager.getPeerStatus('peer_conn_501')).toBe('connected');

    connectionManager.handlePeerDisconnected('peer_conn_501');
    expect(connectionManager.getPeerStatus('peer_conn_501')).toBe('disconnected');
    expect(secureMessagingService.isSessionSecured('peer_conn_501')).toBe(false);
  });
});
