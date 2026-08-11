import identityService from '../../services/IdentityService';
import cryptoService from '../../services/CryptoService';
import { logger } from '../../utils/logger';

export interface QRPayload {
  version: number;
  userId: string;
  deviceId: string;
  displayName: string;
  username?: string;
  publicKey: string;
  profileFingerprint: string;
}

class QRService {
  async generateQRPayload(): Promise<string> {
    const { user, identity } = await identityService.getOrInitializeIdentity();
    const pubKey = identity.publicKey || `lk_pub_${identity.id}`;
    const fingerprint = cryptoService.computeFingerprintSync(pubKey);

    const payload: QRPayload = {
      version: 1,
      userId: user.id,
      deviceId: identity.id,
      displayName: user.displayName || user.name,
      username: user.username,
      publicKey: pubKey,
      profileFingerprint: fingerprint,
    };

    logger.info('QRService', `Generated QR code payload for ${user.displayName} (Fingerprint: ${fingerprint})`);
    return JSON.stringify(payload);
  }

  parseAndValidateQR(qrData: string): { valid: boolean; payload?: QRPayload; error?: string } {
    try {
      if (!qrData || typeof qrData !== 'string') {
        return { valid: false, error: 'Empty or invalid QR code data' };
      }

      const parsed: QRPayload = JSON.parse(qrData);

      if (parsed.version !== 1) {
        return { valid: false, error: `Unsupported QR version: ${parsed.version}` };
      }

      if (!parsed.userId || !parsed.deviceId || !parsed.publicKey) {
        return { valid: false, error: 'Missing required LinkUp identity fields in QR payload' };
      }

      // Safeguard check: ensure no private key fields are included
      if ((parsed as any).privateKey || (parsed as any).sessionKey || (parsed as any).secret) {
        return { valid: false, error: 'Malformed QR code contains private key material' };
      }

      return { valid: true, payload: parsed };
    } catch (err: any) {
      logger.error('QRService', 'Failed to parse QR payload:', err);
      return { valid: false, error: 'Invalid LinkUp QR code format' };
    }
  }

  verifyScannedIdentity(scannedPublicKey: string, peerPublicKey: string): boolean {
    if (!scannedPublicKey || !peerPublicKey) return false;

    const scannedFingerprint = cryptoService.computeFingerprintSync(scannedPublicKey);
    const peerFingerprint = cryptoService.computeFingerprintSync(peerPublicKey);

    const matched = scannedFingerprint === peerFingerprint;
    if (matched) {
      logger.info('QRService', `Out-of-band QR identity verified! (${scannedFingerprint})`);
    } else {
      logger.warn('QRService', `IDENTITY MISMATCH! Scanned: ${scannedFingerprint} vs Nearby Peer: ${peerFingerprint}`);
    }

    return matched;
  }
}

export const qrService = new QRService();
export default qrService;
