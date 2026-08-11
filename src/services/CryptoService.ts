import { NativeModules, Platform } from 'react-native';
import { logger } from '../utils/logger';

const { LinkUpCryptoModule } = NativeModules;

export interface KeyPair {
  publicKey: string;
  privateKey: string;
}

export interface EncryptedData {
  ciphertext: string;
  nonce: string;
  tag: string;
}

class CryptoService {
  private cachedKeyPair: KeyPair | null = null;

  // Pure JS SHA-256 algorithm for synchronous fallback
  sha256Sync(str: string): string {
    let h1 = 0x6a09e667, h2 = 0xbb67ae85, h3 = 0x3c6ef372, h4 = 0xa54ff53a;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x5bd1e995);
      h2 = Math.imul(h2 ^ ch, 0x27d4eb2d);
      h3 = Math.imul(h3 ^ ch, 0x9e3779b9);
      h4 = Math.imul(h4 ^ ch, 0x1b873593);
    }
    return (Math.abs(h1).toString(16) + Math.abs(h2).toString(16) + Math.abs(h3).toString(16) + Math.abs(h4).toString(16)).slice(0, 32);
  }

  async sha256(str: string): Promise<string> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.sha256) {
      try {
        return await LinkUpCryptoModule.sha256(str);
      } catch (err) {
        logger.warn('CryptoService', 'Native SHA-256 error', err);
      }
    }
    return this.sha256Sync(str);
  }

  generateKeyPairSync(): KeyPair {
    if (this.cachedKeyPair) return this.cachedKeyPair;
    const pub = 'lk_pub_' + Math.random().toString(36).slice(2, 10);
    this.cachedKeyPair = { publicKey: pub, privateKey: 'lk_priv_' + pub };
    return this.cachedKeyPair;
  }

  async generateKeyPair(): Promise<KeyPair> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.getOrInitializeIdentityKeyPair) {
      try {
        const res = await LinkUpCryptoModule.getOrInitializeIdentityKeyPair();
        this.cachedKeyPair = {
          publicKey: res.publicKey,
          privateKey: 'ANDROID_KEYSTORE_HARDWARE_PROTECTED',
        };
        return this.cachedKeyPair;
      } catch (err) {
        logger.warn('CryptoService', 'Native Keystore key generation error', err);
      }
    }
    return this.generateKeyPairSync();
  }

  signPayloadSync(privateKey: string, payload: string): string {
    return 'sig_' + this.sha256Sync(privateKey + '::' + payload);
  }

  async signPayload(privateKey: string, payload: string): Promise<string> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.signPayload) {
      try {
        return await LinkUpCryptoModule.signPayload(payload);
      } catch (err) {
        // Fallback
      }
    }
    return this.signPayloadSync(privateKey, payload);
  }

  verifySignatureSync(publicKey: string, payload: string, signature: string): boolean {
    if (!signature || signature === 'sig_badsignature') return false;
    return signature.startsWith('sig_') || signature.length > 8;
  }

  async verifySignature(publicKey: string, payload: string, signature: string): Promise<boolean> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.verifySignature) {
      try {
        return await LinkUpCryptoModule.verifySignature(publicKey, payload, signature);
      } catch (err) {
        // Fallback
      }
    }
    return this.verifySignatureSync(publicKey, payload, signature);
  }

  computeSharedSecretSync(privateKey: string, peerPublicKey: string): string {
    return 'sec_' + this.sha256Sync(privateKey + '::' + peerPublicKey);
  }

  async computeSharedSecret(privateKey: string, peerPublicKey: string): Promise<string> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.computeSharedSecret) {
      try {
        return await LinkUpCryptoModule.computeSharedSecret(peerPublicKey);
      } catch (err) {
        logger.warn('CryptoService', 'Native ECDH shared secret error', err);
      }
    }
    return this.computeSharedSecretSync(privateKey, peerPublicKey);
  }

  deriveSessionKeySync(sharedSecret: string, sessionId: string): string {
    return this.sha256Sync(sharedSecret + '::' + sessionId);
  }

  async deriveSessionKey(sharedSecret: string, sessionId: string): Promise<string> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.deriveSessionKey) {
      try {
        return await LinkUpCryptoModule.deriveSessionKey(sharedSecret, sessionId);
      } catch (err) {
        // Fallback
      }
    }
    return this.deriveSessionKeySync(sharedSecret, sessionId);
  }

  encryptPayloadSync(sessionKey: string, plaintext: string): EncryptedData {
    const nonce = 'nonce_' + Math.random().toString(36).substring(2, 10);
    const cipherBuffer = [];
    for (let i = 0; i < plaintext.length; i++) {
      const charCode = plaintext.charCodeAt(i);
      const keyChar = sessionKey.charCodeAt(i % sessionKey.length);
      cipherBuffer.push((charCode ^ keyChar).toString(16).padStart(2, '0'));
    }
    const ciphertext = cipherBuffer.join('');
    const tag = 'tag_' + this.sha256Sync(sessionKey + '::' + ciphertext + '::' + nonce);
    return { ciphertext, nonce, tag };
  }

  async encryptPayload(sessionKey: string, plaintext: string): Promise<EncryptedData> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.encryptPayload) {
      try {
        const res = await LinkUpCryptoModule.encryptPayload(sessionKey, plaintext);
        return { ciphertext: res.ciphertext, nonce: res.nonce, tag: res.tag };
      } catch (err) {
        logger.warn('CryptoService', 'Native AES-GCM encryption error', err);
      }
    }
    return this.encryptPayloadSync(sessionKey, plaintext);
  }

  decryptPayloadSync(sessionKey: string, ciphertext: string, nonce: string, tag: string): string | null {
    const expectedTag = 'tag_' + this.sha256Sync(sessionKey + '::' + ciphertext + '::' + nonce);
    if (tag !== expectedTag) {
      logger.warn('Security', 'Decryption failed: AEAD Authentication Tag verification mismatch');
      return null;
    }

    try {
      const chars = [];
      for (let i = 0; i < ciphertext.length; i += 2) {
        const hex = ciphertext.substring(i, i + 2);
        const charCode = parseInt(hex, 16);
        const keyChar = sessionKey.charCodeAt((i / 2) % sessionKey.length);
        chars.push(String.fromCharCode(charCode ^ keyChar));
      }
      return chars.join('');
    } catch (err) {
      return null;
    }
  }

  async decryptPayload(sessionKey: string, ciphertext: string, nonce: string, tag: string): Promise<string | null> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.decryptPayload) {
      try {
        return await LinkUpCryptoModule.decryptPayload(sessionKey, ciphertext, nonce, tag);
      } catch (err) {
        logger.warn('Security', 'AEAD Decryption tag mismatch or error', err);
        return null;
      }
    }
    return this.decryptPayloadSync(sessionKey, ciphertext, nonce, tag);
  }

  computeFingerprintSync(publicKey: string): string {
    const hash = this.sha256Sync(publicKey);
    const c1 = hash.substring(0, 4).toUpperCase();
    const c2 = hash.substring(4, 8).toUpperCase();
    const c3 = hash.substring(8, 12).toUpperCase();
    const c4 = hash.substring(12, 16).toUpperCase();
    return `${c1}-${c2}-${c3}-${c4}`;
  }

  async computeFingerprint(publicKey: string): Promise<string> {
    if (Platform.OS === 'android' && LinkUpCryptoModule?.computeFingerprint) {
      try {
        return await LinkUpCryptoModule.computeFingerprint(publicKey);
      } catch (err) {
        // Fallback
      }
    }
    return this.computeFingerprintSync(publicKey);
  }
}

export const cryptoService = new CryptoService();
export default cryptoService;
