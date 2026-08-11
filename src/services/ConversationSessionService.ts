import secureMessagingService from './SecureMessagingService';
import trustService from './TrustService';
import contactService from '../contacts/services/ContactService';
import syncService from './SyncService';
import keyStoreService from './KeyStoreService';
import { logger } from '../utils/logger';

export type SecurityState = 'unavailable' | 'negotiating' | 'secured' | 'verified' | 'blocked';

class ConversationSessionService {
  async openConversation(peerId: string, conversationId: string, peerPublicKey?: string): Promise<{ securityState: SecurityState }> {
    try {
      // 1. Check if peer is blocked
      const isBlocked = await contactService.isBlocked(peerId);
      if (isBlocked) {
        logger.info('ConversationSession', `Peer ${peerId} is blocked. Opening in BLOCKED state.`);
        return { securityState: 'blocked' };
      }

      // 2. Obtain peer public key
      const record = trustService.getTrustRecord(peerId);
      const pubKey = peerPublicKey || record?.publicKey || '';

      if (!pubKey) {
        logger.warn('ConversationSession', `No public key available for peer ${peerId}. SecurityState -> unavailable`);
        return { securityState: 'unavailable' };
      }

      // 3. Initiate / Validate Secure Session
      if (!secureMessagingService.isSessionSecured(peerId)) {
        await secureMessagingService.initiateSecureSession(peerId, pubKey);
      }

      const isSecured = secureMessagingService.isSessionSecured(peerId);
      const trustLevel = trustService.getTrustLevel(peerId);

      let securityState: SecurityState = 'unavailable';
      if (isSecured) {
        securityState = (trustLevel === 'VERIFIED' || trustLevel === 'TRUSTED') ? 'verified' : 'secured';
      } else {
        securityState = 'negotiating';
      }

      // 4. Trigger message sync & read receipt asynchronously
      syncService.initiateSync(peerId, conversationId).catch((err) => logger.warn('ConversationSession', 'Sync init error', err));
      syncService.sendReadReceipt(peerId, conversationId).catch((err) => logger.warn('ConversationSession', 'Read receipt error', err));

      return { securityState };
    } catch (err) {
      logger.error('ConversationSession', `Failed to open conversation ${conversationId}:`, err);
      return { securityState: 'unavailable' };
    }
  }

  getSecurityState(peerId: string): SecurityState {
    const isBlocked = contactService.isBlocked(peerId);
    if (isBlocked) return 'blocked';

    const isSecured = secureMessagingService.isSessionSecured(peerId);
    if (!isSecured) return 'unavailable';

    const trustLevel = trustService.getTrustLevel(peerId);
    return (trustLevel === 'VERIFIED' || trustLevel === 'TRUSTED') ? 'verified' : 'secured';
  }
}

export const conversationSessionService = new ConversationSessionService();
export default conversationSessionService;
