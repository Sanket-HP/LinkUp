# LinkUp Threat Model & Security Mitigations

## 1. Threat Scenarios & Mitigations

### A. Eavesdropping on Nearby Transport
- **Threat**: Nearby untrusted device sniffs raw Bluetooth / Wi-Fi Direct radio packets.
- **Mitigation**: AEAD AES-256-GCM encryption with ECDH shared secret key exchange (`CryptoService.ts`). Raw radio payloads are unreadable ciphertext.

### B. Man-in-the-Middle (MITM) Identity Spoofing
- **Threat**: Attacker advertises a fake name/ID claiming to be a known contact.
- **Mitigation**: Out-of-band QR code verification (`QRService.ts`). The scanned QR public key is compared against the handshake key. In case of disagreement, `verificationState` transitions to `mismatch` with a visual warning.

### C. Replay Attacks
- **Threat**: Attacker captures valid encrypted packets and re-transmits them later.
- **Mitigation**: Packet IDs are deduplicated in `PersistentEventQueue.ts` and `RealNearbyTransport.ts`. Monotonic sequence nonces reject duplicate packets.

### D. Directory Traversal File Injection
- **Threat**: Malicious peer sends media filename containing `../../../../system/file`.
- **Mitigation**: `MediaStorageService.ts` executes `sanitizeFilename()`, stripping `../`, `..\`, null bytes, and path separators, scoping files strictly to `file:///linkup/media/`.

### E. Mesh Loop & Traffic Exhaustion Spam
- **Threat**: Malicious node sends looping relay packets to drain battery/storage.
- **Mitigation**: TTL bounded at 8 hops (`DEFAULT_MESH_TTL = 8`), visited route sets, and store-and-forward queue capped at 50 packets (`MAX_RELAY_STORAGE_PACKETS`).

---

## 2. Platform Limitations & Non-Goals
- **Device Compromise**: If an attacker gains root/physical access to an unlocked device, local memory can be inspected.
- **Android Doze Restrictions**: Background packet delivery may be delayed by aggressive OEM battery optimization until screen wake.
