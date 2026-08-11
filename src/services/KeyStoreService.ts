import cryptoService, { KeyPair } from './CryptoService';
import { logger } from '../utils/logger';

class KeyStoreService {
  private keyPair: KeyPair | null = null;

  async getOrGenerateIdentityKeyPair(): Promise<KeyPair> {
    if (this.keyPair) {
      return this.keyPair;
    }

    // Generate fresh cryptographic keypair
    this.keyPair = cryptoService.generateKeyPair();
    logger.info('KeyStore', 'Generated and initialized local cryptographic identity keypair');
    return this.keyPair;
  }

  async getOrInitializeIdentityKeyPair(): Promise<KeyPair> {
    return await this.getOrGenerateIdentityKeyPair();
  }

  getPublicKey(): string | null {
    return this.keyPair?.publicKey || null;
  }

  getPublicKeyFingerprint(): string | null {
    if (!this.keyPair?.publicKey) return null;
    return cryptoService.computeFingerprint(this.keyPair.publicKey);
  }

  signChallenge(challenge: string): string | null {
    if (!this.keyPair?.privateKey) return null;
    return cryptoService.signPayload(this.keyPair.privateKey, challenge);
  }

  clearKeyPair(): void {
    this.keyPair = null;
    logger.info('KeyStore', 'Cleared local cryptographic keypair');
  }
}

export const keyStoreService = new KeyStoreService();
export default keyStoreService;
