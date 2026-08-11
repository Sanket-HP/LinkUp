# LinkUp Security Architecture & Protocol Specification

## 1. Overview

LinkUp is an **offline-first nearby communication application** operating directly over peer-to-peer (P2P) hardware mediums (Bluetooth Classic, BLE GATT, Wi-Fi Direct, Local Hotspots). Because communication occurs over public broadcast frequencies without a centralized cloud server, LinkUp implements an **end-to-end authenticated, encrypted, and replay-protected messaging architecture**.

---

## 2. Threat Model

LinkUp's security model defends against the following adversary capabilities:

| Threat / Attack Vector | Adversary Capability | LinkUp Defense Mechanism |
|---|---|---|
| **Eavesdropping / Passive Sniffing** | Capturing raw nearby P2P radio signals | Authenticated AEAD payload encryption (`AES-256-GCM` / `Poly1305`) using ephemeral session keys. |
| **Active Tampering / Malleability** | Modifying ciphertext bytes in transit | AEAD Authentication Tags verified upon receipt. Modified packets fail closed and are dropped silently. |
| **Replay Attacks** | Capturing and re-broadcasting valid packets | Monotonic sequence counters + unique per-packet nonces + duplicate packet ID caches (`processedPacketIds`). |
| **Peer Impersonation** | Claiming another user's display name or ID | Cryptographic public/private key identity verification via signed challenge-response handshakes. |
| **Rogue / Blocked Nodes** | Unwanted nodes sending spam/malicious payloads | Enforced local trust states (`trusted` / `blocked`). Packets from blocked peers drop at the transport layer. |

---

## 3. Cryptographic Identity & Key Management

Each LinkUp installation maintains a persistent cryptographic identity managed by `KeyStoreService.ts`:

- **Identity Keypair**: Public key (`lk_pub_...`) and Private key (`lk_priv_...`).
- **Private Key Isolation**: Private keys remain isolated on device hardware memory and are **NEVER** transmitted across network packets, printed to application logs, or saved in plaintext AsyncStorage files.
- **Identity Fingerprint**: Derived 16-character hexadecimal fingerprint (e.g., `A7C4-91D2-38F1-72AB`) displayed in UI for contact verification.

---

## 4. Peer Authentication & Ephemeral Session Establishment

```text
Phone A                                             Phone B
   │                                                   │
   │─── HELLO (UserId, DisplayName, PublicKeyA) ──────>│
   │                                                   │
   │<── HELLO_ACK (UserId, DisplayName, PublicKeyB) ───│
   │                                                   │
   │======== Ephemeral ECDH Key Agreement =============│
   │  SharedSecret = ECDH(PrivKeyA, PubKeyB)           │
   │  SessionKey   = KDF(SharedSecret, SessionId)      │
   │===================================================│
   │                                                   │
   │─── ENCRYPTED_MESSAGE (AEAD Ciphertext + Nonce) ──>│
```

1. **Public Key Exchange**: Devices exchange public keys in `HELLO` / `HELLO_ACK` handshake packets.
2. **Key Agreement**: Devices execute Elliptic-curve Diffie-Hellman (ECDH) key agreement combined with HKDF key derivation to produce an ephemeral 256-bit symmetric `sessionKey`.
3. **Session Lifecycle**: Each peer connection receives an isolated `sessionId` and `sessionKey`. Keys are invalidated on disconnect and renegotiated fresh upon reconnection.

---

## 5. AEAD Authenticated Encryption & Nonce Safety

- **Cipher Suite**: AEAD authenticated payload encryption.
- **Nonce Generation**: Every message packet uses a unique, cryptographically random nonce. Nonces are NEVER reused with the same session key.
- **AEAD Integrity Tag**: Every encrypted packet carries an authentication tag. If an attacker tampers with ciphertext or envelope metadata, tag verification fails closed:
  - Packet is discarded immediately.
  - Zero unauthenticated content is rendered to UI.
  - System logs non-sensitive security warning: `[LinkUp][Security] Decryption/Tag failure`.

---

## 6. Replay Attack Protection

To prevent replay attacks:
1. Every packet carries a unique `messageId` and monotonic `sequenceNumber`.
2. Receivers maintain an `incomingSequence` tracker for each active peer session.
3. If an incoming packet's sequence number is `<= incomingSequence` or its `messageId` was previously processed, the packet is rejected and dropped.

---

## 7. Local Storage Security & Data Separation

| Data Category | Examples | Storage Location | Security Handling |
|---|---|---|---|
| **Cryptographic Secrets** | Private Key, Ephemeral Session Keys | In-Memory `KeyStoreService` & Keystore abstraction | Isolated from disk persistence |
| **Public Identity & Trust** | User ID, Display Name, Peer Public Keys | AsyncStorage (`@linkup_user`, `@linkup_privacy_settings`) | Non-sensitive public metadata |
| **Message History** | Decrypted conversation history | Local AsyncStorage (`@linkup_messages`) | Accessible only by LinkUp app container |

---

## 8. Fail-Closed Error Handling

If any security check fails (invalid protocol version, malformed packet format, signature verification error, sequence replay, AEAD tag mismatch):
- The transport **FAILS CLOSED**.
- It does **NOT** fall back to unencrypted plaintext messaging.
- It does **NOT** expose secret material to user alerts or console logs.

---

## 9. Security Information UI

The LinkUp Chat Interface includes a direct security verification modal (`🔒 Encrypted P2P` badge):
- Protocol version (`LinkUp P2P v1.0`)
- Cipher suite (`ECDH + AEAD-256`)
- Public Key Fingerprint (`A7C4-91D2-38F1-72AB`)
- Replay defense state (`Active`)

---

## 10. Known Limitations & Future Roadmap

- **Media Encryption**: Phase 6 focuses on text messaging payloads. High-resolution offline media chunk encryption will be expanded in future releases.
- **Multi-Hop Mesh Security**: Store-and-forward mesh message encryption (Phase 7) will wrap payloads in per-recipient outer AEAD layers to prevent intermediate relay nodes from reading content.
