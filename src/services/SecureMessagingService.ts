import cryptoService from './CryptoService';
import keyStoreService from './KeyStoreService';
import identityService from './IdentityService';
import { EncryptedMessagePayload } from '../transports/protocol';
import { Message } from '../models/types';
import { logger } from '../utils/logger';

export type SecureSessionState = 'UNVERIFIED' | 'AUTHENTICATING' | 'SECURED' | 'FAILED';

export interface SecureSession {
  sessionId: string;
  peerId: string;
  peerPublicKey: string;
  sessionKey: string;
  outgoingSequence: number;
  incomingSequence: number;
  state: SecureSessionState;
  establishedAt: number;
}

class SecureMessagingService {
  private activeSessions: Map<string, SecureSession> = new Map();
  private processedPacketIds: Set<string> = new Set();

  async initiateSecureSession(
    peerId: string,
    peerPublicKey: string,
    providedLocalUserId?: string,
    providedLocalPublicKey?: string
  ): Promise<SecureSession | null> {
    if (!peerId || !peerPublicKey || peerPublicKey.trim().length === 0) {
      logger.warn('Security', `[SESSION] Cannot initiate secure session for peer ${peerId}: missing public key`);
      return null;
    }

    try {
      const { user } = await identityService.getOrInitializeIdentity();
      const keyPair = await keyStoreService.getOrInitializeIdentityKeyPair();
      const localUserId = providedLocalUserId || user.id;
      const localPublicKey = providedLocalPublicKey || keyPair.publicKey;

      // Phase 1 & 2: Deterministic Context & Session ID Construction
      const protocolVersion = 'linkup-session-v1';
      const identities = [localUserId, peerId].sort();
      const publicKeys = [localPublicKey, peerPublicKey].sort();
      const sessionContext = `${protocolVersion}|${identities[0]}|${identities[1]}|${publicKeys[0]}|${publicKeys[1]}`;
      const sessionId = 'sess_v1_' + cryptoService.sha256Sync(sessionContext).substring(0, 16);

      // Return existing session if already SECURED with matching parameters
      const existing = this.activeSessions.get(peerId);
      if (existing && existing.state === 'SECURED' && existing.sessionId === sessionId) {
        logger.info('Security', `[SESSION] Reusing active SECURED session ${sessionId} for peer ${peerId}`);
        return existing;
      }

      const tempSession: SecureSession = {
        sessionId,
        peerId,
        peerPublicKey,
        sessionKey: '',
        outgoingSequence: existing?.outgoingSequence || 1,
        incomingSequence: existing?.incomingSequence || 0,
        state: 'AUTHENTICATING',
        establishedAt: Date.now(),
      };
      this.activeSessions.set(peerId, tempSession);

      // Perform ECDH Shared Secret calculation & KDF
      const sharedSecret = await cryptoService.computeSharedSecret(keyPair.privateKey, peerPublicKey);
      const sessionKey = await cryptoService.deriveSessionKey(sharedSecret, sessionContext);

      const securedSession: SecureSession = {
        ...tempSession,
        sessionKey,
        state: 'SECURED',
      };

      this.activeSessions.set(peerId, securedSession);
      logger.info('Security', `[SESSION] peerId=${peerId} sessionId=${sessionId} state=SECURED`);
      return securedSession;
    } catch (err) {
      logger.error('Security', `[SESSION] Failed to establish secure session for peer ${peerId}:`, err);
      const failedSession: SecureSession = {
        sessionId: `sess_failed_${peerId}`,
        peerId,
        peerPublicKey,
        sessionKey: '',
        outgoingSequence: 1,
        incomingSequence: 0,
        state: 'FAILED',
        establishedAt: Date.now(),
      };
      this.activeSessions.set(peerId, failedSession);
      return null;
    }
  }

  getSession(peerId: string): SecureSession | undefined {
    return this.activeSessions.get(peerId);
  }

  isSessionSecured(peerId: string): boolean {
    const session = this.activeSessions.get(peerId);
    return session?.state === 'SECURED';
  }

  encryptOutgoingMessage(peerId: string, message: Message): EncryptedMessagePayload | null {
    const session = this.activeSessions.get(peerId);
    if (!session || session.state !== 'SECURED') {
      logger.warn('Security', `[ENCRYPT] Failed: no SECURED session active for peer ${peerId}`);
      return null;
    }

    const plaintext = message.content || message.text || '';
    const sequenceNumber = session.outgoingSequence++;
    const { ciphertext, nonce, tag } = cryptoService.encryptPayloadSync(session.sessionKey, plaintext);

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

    logger.info('Security', `[ENCRYPT] messageId=${message.id} peerId=${peerId} sessionId=${session.sessionId} seq=${sequenceNumber}`);
    return payload;
  }

  decryptIncomingMessage(senderId: string, payload: EncryptedMessagePayload): Message | null {
    const session = this.activeSessions.get(senderId);
    if (!session || session.state !== 'SECURED') {
      logger.warn('Security', `[DECRYPT] Rejected encrypted packet: no SECURED session for sender ${senderId}`);
      return null;
    }

    // Replay Protection Check 1: Duplicate Packet ID
    if (this.processedPacketIds.has(payload.messageId)) {
      logger.warn('Security', `[DECRYPT] Replay attack protection dropped duplicate messageId ${payload.messageId}`);
      return null;
    }

    // Replay Protection Check 2: Monotonic Sequence Number
    if (payload.sequenceNumber <= session.incomingSequence) {
      logger.warn(
        'Security',
        `[DECRYPT] Replay attack protection dropped packet seq ${payload.sequenceNumber} <= expected > ${session.incomingSequence}`
      );
      return null;
    }

    // Authenticated Decryption & Tag Verification
    const decryptedText = cryptoService.decryptPayloadSync(
      session.sessionKey,
      payload.ciphertext,
      payload.nonce,
      payload.tag
    );

    if (decryptedText === null) {
      logger.error('Security', `[DECRYPT] AEAD Authentication Tag verification failed for message ${payload.messageId}`);
      return null;
    }

    // Update security tracking state & bound memory
    session.incomingSequence = payload.sequenceNumber;
    this.processedPacketIds.add(payload.messageId);
    if (this.processedPacketIds.size > 2000) {
      const first = this.processedPacketIds.values().next().value;
      if (first) this.processedPacketIds.delete(first);
    }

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

    logger.info('Security', `[DECRYPT] messageId=${payload.messageId} senderId=${senderId} seq=${payload.sequenceNumber} status=VERIFIED`);
    return message;
  }

  invalidateSession(peerId: string): void {
    const session = this.activeSessions.get(peerId);
    if (session) {
      session.state = 'FAILED';
    }
    this.activeSessions.delete(peerId);
    logger.info('Security', `[SESSION] Invalidated security session for peer ${peerId}`);
  }
}

export const secureMessagingService = new SecureMessagingService();
export default secureMessagingService;
