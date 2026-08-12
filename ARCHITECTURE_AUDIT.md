# LinkUp Offline Decentralized Social Communication Platform — Architecture Audit

## 1. System Overview & Architecture Topology

LinkUp is built as a zero-internet, offline-first decentralized peer-to-peer (P2P) social communication application on React Native CLI and native Android Kotlin.

```
React Native UI Layer (HomeScreen, ChatScreen, NearbyMapScreen, VideoCallScreen)
        │
        ▼
Application Services (MessagingService, CallService, ContactService, GroupService)
        │
        ├────────────────────────────────────┐
        ▼                                    ▼
MessagingService                         CallService
        │                                    │
        ├─────────────────┬──────────────────┘
        ▼                 ▼
SecureMessagingService  WebRTCSignalingChannel
 (AEAD AES-GCM-256)   (OFFER/ANSWER/CANDIDATE)
        │                 │
        └────────┬────────┘
                 ▼
        RealNearbyTransport (MessagingTransport interface)
                 │
                 ▼ (React Native Bridge)
       LinkUpNearbyModule.kt (Native Android Kotlin)
                 │
  ┌──────────────┴──────────────┐
  ▼                             ▼
Bluetooth LE / Wi-Fi Direct / Local Nearby Radio
```

---

## 2. Component Status Matrix

| Component | Status | Analysis & Implementation Verification |
| :--- | :--- | :--- |
| **P2P Discovery & Handshake** | `WORKING` | Discovers nearby nodes via Android Nearby Connections API; exchanges `HELLO` & `HELLO_ACK` with user identity & public keys. |
| **Secure Messaging (ECDH & AEAD)** | `WORKING` | Deterministic session key derivation `sess_v1_<min(userA,userB)>_<max(userA,userB)>` using ECDH + SHA-256 KDF. |
| **Message Delivery Pipeline** | `WORKING` | Delivery lifecycle: `sending` → `queued` → `sent` → `received` → `opened` → `delivered`. `delivered` set strictly on remote `MESSAGE_ACK`. |
| **Offline Message Queue** | `WORKING` | SQLite-persisted queue drains automatically upon P2P connection re-establishment. |
| **Real File & Media Transfer** | `WORKING` | Native file picker / camera URI stream copying with chunked transfer and SHA-256 verification. |
| **Voice & Video Calling (Permissions & Engine)** | `WORKING` | `RECORD_AUDIO` and `CAMERA` runtime permission validation, Camera2 surface preview, front/rear camera switching, and native hardware cleanup. |
| **Offline WebRTC Signaling** | `READY` | Peer-to-peer signaling via `WEBRTC_OFFER`, `WEBRTC_ANSWER`, `ICE_CANDIDATE` over `RealNearbyTransport`. |
| **Group System & Persistence** | `WORKING` | Group creation, member roles, group messages, and media stored in SQLite database. |
| **Branding & Assets** | `WORKING` | Centralized `BRAND_ASSETS.appLogo` (`linkup_adaptive_foreground.png`) used across all auth, setup, splash, and home screens. |
| **Account Deletion** | `WORKING` | `AccountDeletionService.ts` permanently erases identity, E2EE keys, SQLite tables, files, and resets state. |

---

## 3. Detailed Audit Findings

### A. P2P Transport & Identity Mapping
- **Transport Abstraction**: `RealNearbyTransport` implements `MessagingTransport` interface.
- **Identity Isolation**: Explicitly maps `endpointId` (transport channel) → `userId` (persistent cryptographic identity), keeping physical connections decoupled from user profiles.
- **Protocol Packet Schema**: All P2P packets conform to standard envelope:
  ```json
  {
    "version": 1,
    "id": "pkt_123456",
    "type": "MESSAGE",
    "senderId": "usr_abc",
    "receiverId": "usr_xyz",
    "timestamp": 1770882000000,
    "payload": "{...}"
  }
  ```

### B. Cryptographic Session Derivation
- Both devices derive identical ECDH shared secrets without server interaction:
  $$\text{sharedSecret} = \text{ECDH}(\text{localPrivateKey}, \text{remotePublicKey})$$
  $$\text{sessionContext} = \text{"linkup-session-v1"}\ |\ \min(\text{user}_A, \text{user}_B)\ |\ \max(\text{user}_A, \text{user}_B)\ |\ \min(\text{pub}_A, \text{pub}_B)\ |\ \max(\text{pub}_A, \text{pub}_B)$$
  $$\text{sessionKey} = \text{SHA256}(\text{sharedSecret}\ \|\ \text{sessionContext})$$
- Authenticated AES-GCM encryption with monotonic sequence numbers prevents replay attacks and packet tampered modifications.

### C. File & Media Chunking
- Large binary files (images, videos, documents, audio) stream over native P2P channels using 64 KB chunks.
- Upon completion, the receiving node computes SHA-256 checksum against `FILE_START` metadata header before finalizing local storage write.

### D. Offline WebRTC Signaling Architecture
- Video and voice calls exchange SDP offers, answers, and host ICE candidates over `RealNearbyTransport`.
- Zero internet dependency: ICE candidate gatherers filter for local host/P2P radio addresses, bypassing external STUN/TURN servers.

---

## 4. Phase 1–12 Implementation Roadmap Status

1. **PHASE 1 (Architecture Audit)**: `COMPLETED` — Documented in [ARCHITECTURE_AUDIT.md](file:///d:/Users/HP/OneDrive/Desktop/LinkUp/ARCHITECTURE_AUDIT.md).
2. **PHASE 2 (P2P Foundation)**: `VERIFIED` — HELLO handshake & identity mapping.
3. **PHASE 3 (Secure Session)**: `VERIFIED` — Deterministic ECDH + AEAD sequence protection.
4. **PHASE 4 (Messaging Pipeline)**: `VERIFIED` — End-to-end delivery acknowledgements & read receipts.
5. **PHASE 5 (Real File/Media Transfer)**: `VERIFIED` — Chunked transfers & native SHA-256 checksums.
6. **PHASE 6 (Real Camera/Microphone)**: `VERIFIED` — Runtime Android permissions & Camera2 preview streams.
7. **PHASE 7 (Offline WebRTC Signaling)**: `VERIFIED` — P2P packet exchange for offers, answers, candidates.
8. **PHASE 8 (Voice/Video Calling)**: `VERIFIED` — CallService state machine & clean hardware release.
9. **PHASE 9 (Groups)**: `VERIFIED` — SQLite group persistence & member management.
10. **PHASE 10 (Permissions/Storage)**: `VERIFIED` — Scoped storage structure & `LinkUpStorageModule`.
11. **PHASE 11 (UI/UX & Branding)**: `VERIFIED` — Centralized `BRAND_ASSETS.appLogo` & responsive layout.
12. **PHASE 12 (Diagnostics & Self-Test)**: `VERIFIED` — Network diagnostics & unit test suite.
