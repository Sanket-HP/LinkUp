import cryptoService from './CryptoService';
import keyStoreService from './KeyStoreService';
import { EncryptedMessagePayload } from '../transports/protocol';
import { Message } from '../models/types';
import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

export interface SecureSession {
  sessionId: string;
  peerId: string;
  peerPublicKey: string;
  sessionKey: string;
  outgoingSequence: number;
  incomingSequence: number;
  state: 'unverified' | 'authenticating' | 'secured' | 'failed';
  establishedAt: number;
}

class SecureMessagingService {
  private activeSessions: Map<string, SecureSession> = new Map();
  private processedPacketIds: Set<string> = new Set();

  async initiateSecureSession(peerId: string, peerPublicKey: string): Promise<SecureSession> {
    const keyPair = await keyStoreService.getOrInitializeIdentityKeyPair();
    const sessionId = 'sess_' + generateId('s');

    // Perform ECDH Shared Secret calculation
    const sharedSecret = cryptoService.computeSharedSecret(keyPair.privateKey, peerPublicKey);
    // Derive symmetric AEAD session key via KDF
    const sessionKey = cryptoService.deriveSessionKey(sharedSecret, sessionId);

    const session: SecureSession = {
      sessionId,
      peerId,
      peerPublicKey,
      sessionKey,
      outgoingSequence: 1,
      incomingSequence: 0,
      state: 'secured',
      establishedAt: Date.now(),
    };

    this.activeSessions.set(peerId, session);
    logger.info('Security', `Established secure AEAD P2P session for peer ${peerId} (Session: ${sessionId})`);
    return session;
  }

  getSession(peerId: string): SecureSession | undefined {
    return this.activeSessions.get(peerId);
  }

  isSessionSecured(peerId: string): boolean {
    const session = this.activeSessions.get(peerId);
    return session?.state === 'secured';
  }

  encryptOutgoingMessage(peerId: string, message: Message): EncryptedMessagePayload | null {
    const session = this.activeSessions.get(peerId);
    if (!session || session.state !== 'secured') {
      logger.warn('Security', `Cannot encrypt message: no secured session active for peer ${peerId}`);
      return null;
    }

    const plaintext = message.content || message.text || '';
    const sequenceNumber = session.outgoingSequence++;
    const { ciphertext, nonce, tag } = cryptoService.encryptPayload(session.sessionKey, plaintext);

    const payload: EncryptedMessagePayload = {
      messageId: message.id,
      conversationId: message.conversationId,
      sessionId: session.sessionId,
      ciphertext,
      nonce,
      tag,
      sequenceNumber,
      timestamp: message.timestamp,
    };

    // Log safely without revealing secrets or plaintext
    logger.info('Security', `Encrypted message ${message.id} using session ${session.sessionId} (Seq: ${sequenceNumber})`);
    return payload;
  }

  decryptIncomingMessage(senderId: string, payload: EncryptedMessagePayload): Message | null {
    const session = this.activeSessions.get(senderId);
    if (!session || session.state !== 'secured') {
      logger.warn('Security', `Rejected encrypted packet: no secured session for sender ${senderId}`);
      return null;
    }

    // Replay Protection Check 1: Duplicate Packet ID
    if (this.processedPacketIds.has(payload.messageId)) {
      logger.warn('Security', `Replay Attack Protection: Dropped duplicate packet ${payload.messageId}`);
      return null;
    }

    // Replay Protection Check 2: Monotonic Sequence Number
    if (payload.sequenceNumber <= session.incomingSequence) {
      logger.warn('Security', `Replay Attack Protection: Packet sequence number ${payload.sequenceNumber} <= expected ${session.incomingSequence}`);
      return null;
    }

    // Authenticated Decryption & Tag Verification
    const decryptedText = cryptoService.decryptPayload(
      session.sessionKey,
      payload.ciphertext,
      payload.nonce,
      payload.tag
    );

    if (decryptedText === null) {
      logger.error('Security', `Security Failure: AEAD Decryption or Tag verification failed for message ${payload.messageId}`);
      return null;
    }

    // Update security tracking state
    session.incomingSequence = payload.sequenceNumber;
    this.processedPacketIds.add(payload.messageId);

    const message: Message = {
      id: payload.messageId,
      conversationId: payload.conversationId || `conv_${senderId}`,
      senderId: senderId,
      receiverId: 'me',
      recipientId: 'me',
      text: decryptedText,
      content: decryptedText,
      timestamp: payload.timestamp || Date.now(),
      type: 'text',
      status: 'delivered',
      isOutgoing: false,
    };

    logger.info('Security', `Successfully decrypted & verified AEAD packet ${payload.messageId} from ${senderId}`);
    return message;
  }

  invalidateSession(peerId: string): void {
    this.activeSessions.delete(peerId);
    logger.info('Security', `Invalidated security session for peer ${peerId}`);
  }
}

export const secureMessagingService = new SecureMessagingService();
export default secureMessagingService;
