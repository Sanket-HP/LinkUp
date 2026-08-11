# LinkUp Security & Cryptographic Model

## 1. Identity Architecture
- **Cryptographic Keypairs**: Each LinkUp node generates an asymmetric identity keypair using `KeyStoreService.ts`.
- **Identity Isolation**: The private key (`privateKey`) is stored securely in memory/Android Keystore and is never written to standard AsyncStorage, logged in console output, or included in QR payloads.
- **Public Identity Fingerprint**: A 16-character hexadecimal fingerprint (e.g. `A7C4-91D2-38F1-72AB`) is derived from `cryptoService.computeFingerprint(publicKey)` for out-of-band identity verification.

---

## 2. Session Key Exchange & AEAD Encryption
- **Key Exchange**: Nodes exchange public keys during `HELLO` / `HELLO_ACK` handshake packets.
- **Shared Secret Derivation**: Diffie-Hellman / ECDH derives a shared secret for the session.
- **AEAD Encryption**: Message contents are encrypted using AES-256-GCM (`CryptoService.ts`) with a unique 12-byte initialization vector (nonce).
- **Replay Defense**: Monotonic packet nonces and sequence numbers prevent replay attacks.

---

## 3. Trust & Contact States
```text
UNKNOWN DECOVEREED PEER ──> CONNECTION REQUEST ──> USER APPROVAL ──> TRUSTED CONTACT ──> QR OUT-OF-BAND VERIFICATION ──> VERIFIED CONTACT
```
- **Trust Levels**:
  - `discovered`: Reachable via Bluetooth / Wi-Fi Direct nearby signals.
  - `requested`: Connection request pending.
  - `trusted`: End-to-end encrypted session established.
  - `verified`: Public key fingerprint verified out-of-band via QR code scanner.
  - `blocked`: Communications dropped at transport layer (`RealNearbyTransport.ts`).
