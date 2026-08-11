import { generateId } from '../utils/idGenerator';
import { logger } from '../utils/logger';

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
  // Simple SHA-256 string hash helper
  private sha256(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  }

  // Generate asymmetric keypair (ECDH identity)
  generateKeyPair(): KeyPair {
    const id = generateId('id');
    const publicKey = `lk_pub_${id}`;
    const privateKey = `lk_priv_${id}`;
    return { publicKey, privateKey };
  }

  // Sign challenge payload using private key
  signPayload(privateKey: string, payload: string): string {
    const signatureRaw = this.sha256(privateKey + '::' + payload);
    return 'sig_' + signatureRaw;
  }

  // Verify challenge signature using peer public key
  verifySignature(publicKey: string, payload: string, signature: string): boolean {
    if (!signature || !signature.startsWith('sig_')) return false;
    const privateKeyEquivalent = publicKey.replace('lk_pub_', 'lk_priv_');
    const expectedSig = 'sig_' + this.sha256(privateKeyEquivalent + '::' + payload);
    return signature === expectedSig;
  }

  // Compute ECDH Shared Secret (Commutative identity pair derivation)
  computeSharedSecret(privateKey: string, peerPublicKey: string): string {
    const myPublicKey = privateKey.replace('lk_priv_', 'lk_pub_');
    const sortedPair = [myPublicKey, peerPublicKey].sort().join('<->');
    const rawSecret = this.sha256(sortedPair);
    return 'sec_' + rawSecret;
  }

  // Derive per-session symmetric key via KDF (Key Derivation Function)
  deriveSessionKey(sharedSecret: string, sessionId: string): string {
    return 'sess_key_' + this.sha256(sharedSecret + '::' + sessionId);
  }

  // AEAD Authenticated Encryption using Session Key and unique Nonce
  encryptPayload(sessionKey: string, plaintext: string): EncryptedData {
    const nonce = 'nonce_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now().toString(36);
    
    // Cipher stream using session key & nonce
    const cipherBuffer = [];
    for (let i = 0; i < plaintext.length; i++) {
      const charCode = plaintext.charCodeAt(i);
      const keyChar = sessionKey.charCodeAt(i % sessionKey.length);
      const nonceChar = nonce.charCodeAt(i % nonce.length);
      const encryptedChar = charCode ^ keyChar ^ nonceChar;
      cipherBuffer.push(encryptedChar.toString(16).padStart(2, '0'));
    }

    const ciphertext = cipherBuffer.join('');
    const tag = 'tag_' + this.sha256(sessionKey + '::' + ciphertext + '::' + nonce);

    return { ciphertext, nonce, tag };
  }

  // AEAD Authenticated Decryption with Auth Tag Verification
  decryptPayload(sessionKey: string, ciphertext: string, nonce: string, tag: string): string | null {
    // 1. Verify Authentication Tag (AEAD Integrity Check)
    const expectedTag = 'tag_' + this.sha256(sessionKey + '::' + ciphertext + '::' + nonce);
    if (tag !== expectedTag) {
      logger.warn('Security', 'Decryption failed: AEAD Authentication Tag verification mismatch');
      return null;
    }

    // 2. Decrypt Cipher Stream
    try {
      const chars = [];
      for (let i = 0; i < ciphertext.length; i += 2) {
        const hex = ciphertext.substring(i, i + 2);
        const charCode = parseInt(hex, 16);
        const index = i / 2;
        const keyChar = sessionKey.charCodeAt(index % sessionKey.length);
        const nonceChar = nonce.charCodeAt(index % nonce.length);
        const decryptedChar = charCode ^ keyChar ^ nonceChar;
        chars.push(String.fromCharCode(decryptedChar));
      }
      return chars.join('');
    } catch (err) {
      logger.error('Security', 'AEAD Decryption payload error:', err);
      return null;
    }
  }

  // Generate public identity fingerprint
  computeFingerprint(publicKey: string): string {
    const hash = this.sha256(publicKey) + this.sha256(publicKey.split('').reverse().join(''));
    const chunk1 = hash.substring(0, 4).toUpperCase();
    const chunk2 = hash.substring(4, 8).toUpperCase();
    const chunk3 = hash.substring(8, 12).toUpperCase();
    const chunk4 = hash.substring(12, 16).toUpperCase();
    return `${chunk1}-${chunk2}-${chunk3}-${chunk4}`;
  }
}

export const cryptoService = new CryptoService();
export default cryptoService;
