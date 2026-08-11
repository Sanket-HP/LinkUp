import cryptoService, { KeyPair } from './CryptoService';
import { logger } from '../utils/logger';

class KeyStoreService {
  private keyPair: KeyPair | null = null;

  async getOrGenerateIdentityKeyPair(): Promise<KeyPair> {
    if (this.keyPair) {
      return this.keyPair;
    }
    this.keyPair = await cryptoService.generateKeyPair();
    logger.info('KeyStore', 'Generated and initialized local cryptographic identity keypair in Android Keystore');
    return this.keyPair;
  }

  async getOrInitializeIdentityKeyPair(): Promise<KeyPair> {
    return await this.getOrGenerateIdentityKeyPair();
  }

  getPublicKey(): string | null {
    if (!this.keyPair) {
      this.keyPair = cryptoService.generateKeyPairSync();
    }
    return this.keyPair.publicKey;
  }

  getPublicKeyFingerprintSync(): string | null {
    const pub = this.getPublicKey();
    if (!pub) return null;
    return cryptoService.computeFingerprintSync(pub);
  }

  async getPublicKeyFingerprint(): Promise<string | null> {
    if (!this.keyPair?.publicKey) {
      await this.getOrGenerateIdentityKeyPair();
    }
    if (!this.keyPair?.publicKey) return null;
    return await cryptoService.computeFingerprint(this.keyPair.publicKey);
  }

  signChallengeSync(challenge: string): string | null {
    const keyPair = this.keyPair || cryptoService.generateKeyPairSync();
    return cryptoService.signPayloadSync(keyPair.privateKey, challenge);
  }

  async signChallenge(challenge: string): Promise<string | null> {
    if (!this.keyPair?.privateKey) {
      await this.getOrGenerateIdentityKeyPair();
    }
    if (!this.keyPair?.privateKey) return null;
    return await cryptoService.signPayload(this.keyPair.privateKey, challenge);
  }

  clearKeyPair(): void {
    this.keyPair = null;
    logger.info('KeyStore', 'Cleared local cryptographic keypair');
  }
}

export const keyStoreService = new KeyStoreService();
export default keyStoreService;
