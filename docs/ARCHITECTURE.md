# LinkUp Architectural Specification

LinkUp is an **offline-first, serverless peer-to-peer (P2P) social communication application** for mobile devices operating over local radio mediums (Bluetooth, Wi-Fi Direct, Local Area Sockets) without depending on centralized internet messaging servers or cloud backends.

---

## 1. High-Level System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           React Native UI Layer                                 │
│  (Screens, Navigation, Components, Design Tokens, Theme Engine)                 │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │
┌────────────────────────────────────────▼────────────────────────────────────────┐
│                        Zustand State Management Layer                           │
│   (authStore, userStore, conversationStore, messageStore, callStore, etc.)      │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │
┌────────────────────────────────────────▼────────────────────────────────────────┐
│                          Application Services Layer                             │
│   (MessagingService, CryptoService, IdentityService, TrustService, etc.)        │
└───────────────────────┬─────────────────────────────────┬───────────────────────┘
                        │                                 │
┌───────────────────────▼──────────────┐       ┌──────────▼───────────────────────┐
│     Repositories & Storage Layer     │       │     P2P Transport & Native       │
│ (MessageRepository, UserRepository,  │       │ (RealNearbyTransport, Protocol,  │
│  SQLite Database, AsyncStorage)      │       │  Native Android Kotlin Engines)  │
└──────────────────────────────────────┘       └──────────────────────────────────┘
```

---

## 2. Layer Specifications (CURRENT Architecture)

### 2.1 React Native & Navigation Layer
- **Framework**: React Native `0.86.2` (React Native CLI Architecture) with TypeScript `5.8.3`.
- **Navigation**: `RootNavigator` and `MainTabNavigator` implemented using `@react-navigation/native` (`^7.3.16`), `@react-navigation/native-stack` (`^7.18.8`), and `@react-navigation/bottom-tabs` (`^7.18.16`).
- **Entry Points**: `index.js` -> `App.tsx`.

### 2.2 Zustand State Management Layer
LinkUp uses reactive Zustand (`^5.0.14`) stores for fast, un-opinionated state management:
- `authStore.ts`: Authentication state, local password hashing, biometric lock state.
- `userStore.ts`: User profile state, avatar, display name, username.
- `conversationStore.ts`: Active chat conversations list and metadata.
- `messageStore.ts`: In-memory message collection and real-time delivery state updates.
- `peerStore.ts`: Discovered nearby peers, signal strength, connection states.
- `qrScanStore.ts`: QR camera scanning session state machine (`IDLE` -> `AUTHENTICATING` -> `SCANNING` -> `COMPLETED`).
- `settingsStore.ts`: Dark/Light theme preferences, biometric timeout settings.
- `trustStore.ts`: Peer trust levels (`TRUSTED`, `VERIFIED`, `UNVERIFIED`, `BLOCKED`).
- `transferStore.ts`: File transfer queue state, throughput metrics (MB/s), active transfers.
- `callStore.ts` / `groupCallStore.ts`: Active voice/video call session state.
- `groupStore.ts` / `groupMessageStore.ts`: Multi-peer group messaging state.

### 2.3 Application Services Layer
- `CryptoService.ts`: ECDH key agreement and `AES-256-GCM` payload encryption.
- `SecureMessagingService.ts`: Encrypted payload envelope construction and authentication tag verification.
- `IdentityService.ts`: Public key identity generation and SHA-256 fingerprint derivation.
- `KeyStoreService.ts`: In-memory cryptographic key material isolation.
- `MessagingService.ts`: Messaging pipeline execution, message deduplication, delivery receipt handling.
- `MessageQueue.ts` / `P2PMessageQueue.ts`: Outgoing queue management for offline or unreachable peers.
- `LocalDatabaseService.ts`: SQLite database schema creation, migrations, and query execution.
- `LinkUpFileService.ts`: Local file system interactions and MediaStore exports.
- `TrustService.ts`: SAS out-of-band short code generation and identity trust state management.
- `AuthService.ts`: Android BiometricPrompt authentication handling.
- `PermissionService.ts`: Android runtime permissions manager (Location, Bluetooth, Camera, Microphone).

### 2.4 Repositories & Local Storage Layer
- **SQLite Database**: `react-native-sqlite-storage` (`^6.0.1`) manages structured local relational tables (`messages`, `users`, `contacts`, `conversations`, `groups`, `call_history`, `transfers`, `pending_queue`).
- **AsyncStorage**: `@react-native-async-storage/async-storage` (`^3.1.1`) stores key-value application settings, active user identity metadata, and privacy preferences.
- **Repository Abstractions**: `MessageRepository.ts`, `UserRepository.ts`, `ContactRepository.ts`, `ConversationRepository.ts`, `GroupRepository.ts`, `CallHistoryRepository.ts`, `TransferRepository.ts`, `TrustRepository.ts`, `QueueRepository.ts`, `BlockRepository.ts`.

---

## 3. P2P Transport & Native Android Architecture

### 3.1 P2P Transport Layer (`src/transports/`)
- `RealNearbyTransport.ts`: Production transport utilizing Google Nearby Connections API (`P2P_CLUSTER` strategy) for multi-transport radio discovery and data exchange over Bluetooth Classic, BLE, and Wi-Fi Direct.
- `TransportManager.ts`: Abstract transport manager orchestrating discovery, socket initialization, packet serialization, and disconnection recovery.
- `protocol.ts`: Binary and JSON packet envelope definitions containing `version`, `type`, `senderId`, `recipientId`, `nonce`, `payload`, and `signature`.
- `MockMessagingTransport.ts`: Isolated in-memory loopback transport for unit testing and UI development without hardware radios.

### 3.2 Native Android Hardware Engines (`android/app/src/main/java/com/linkup/`)
- **Voice Calling Engine (`AudioEngineNative.kt`)**: Native Kotlin audio capture using `AudioRecord` (16kHz 16-bit Mono PCM) and playback via low-latency `AudioTrack`. Integrates hardware Acoustic Echo Cancellation (`AcousticEchoCanceler`) and Noise Suppression (`NoiseSuppressor`).
- **Video Calling Engine (`VideoEngineNative.kt`)**: Native Kotlin video pipeline using Android Camera2 API for YUV/JPEG frame capture, supporting front/rear camera flipping and local PiP preview rendering.
- **Call Native Bridge (`LinkUpCallModule.kt`)**: React Native bridge exposing call control methods and event listeners.
- **Foreground Call Service (`LinkUpCallService.kt`)**: Android Foreground Service displaying high-priority incoming call notifications (`NotificationCompat.CATEGORY_CALL`).
- **64-Bit File Transfer Engine (`TransferEngine.kt` / `TransferManager.kt`)**: Native Kotlin streaming engine using 64-bit `Long` offset calculation. Chunks files into 4 MB blocks encrypted with `AES-256-GCM`, streams I/O using `RandomAccessFile`, computes SHA-256 hashes, writes to `.linkup.part` files, and renames atomically upon completion.
- **Foreground Transfer Service (`LinkUpTransferService.kt`)**: Android Foreground Service rendering live progress notifications (`NotificationCompat.CATEGORY_PROGRESS`).
- **Biometric Native Module (`LinkUpAuthModule.kt`)**: Android `BiometricPrompt` native bridge supporting Fingerprint and Face unlock.
- **Nearby Connections Module (`LinkUpNearbyModule.kt`)**: Android native bridge wrapping Google Nearby Connections API for peer discovery, connection requests, and payload transfers.

---

## 4. End-to-End Data Pipelines

### 4.1 Messaging Pipeline
```text
React Native ChatScreen
       │
       ▼
MessagingService.sendMessage()
       │
       ▼
CryptoService.encryptPayload() ──> AEAD AES-256-GCM + Nonce
       │
       ▼
RealNearbyTransport.sendPayload() ──> Radio Output (Bluetooth / Wi-Fi Direct)
       │
       ▼
Remote Peer RealNearbyTransport.onPayloadReceived()
       │
       ▼
CryptoService.decryptPayload() ──> Verify AEAD Tag
       │
       ▼
MessageRepository.insertMessage() ──> SQLite Database
       │
       ▼
messageStore.addMessage() ──> Reactive UI Update
```

### 4.2 Large File Transfer Pipeline
```text
Source File ──> TransferEngine (Kotlin) ──> 4 MB Chunks ──> AES-256-GCM Encryption
                                                                  │
                                                        P2P Transport Stream
                                                                  │
                                                                  ▼
Destination ──> Decryption ──> .linkup.part File ──> SHA-256 Hash Verification ──> Atomic Rename
```

---

## 5. Architectural Status: CURRENT vs PLANNED

| Feature / Architectural Area | Implementation Status | Implementation Location |
|---|---|---|
| **Nearby Peer Discovery** | **CURRENT (Implemented)** | `RealNearbyTransport.ts`, `LinkUpNearbyModule.kt` |
| **P2P Text Messaging** | **CURRENT (Implemented)** | `MessagingService.ts`, `MessageRepository.ts` |
| **Offline Message Queue** | **CURRENT (Implemented)** | `P2PMessageQueue.ts`, `QueueRepository.ts` |
| **ECDH + AES-256-GCM Encryption** | **CURRENT (Implemented)** | `CryptoService.ts`, `SecureMessagingService.ts` |
| **Replay Protection** | **CURRENT (Implemented)** | Monotonic sequence counters, `docs/SECURITY.md` |
| **Biometric App Protection** | **CURRENT (Implemented)** | `LinkUpAuthModule.kt`, `AuthService.ts` |
| **QR Pairing & MediaStore Export** | **CURRENT (Implemented)** | `MyQRCodeScreen.tsx`, `ScanQRCodeScreen.tsx` |
| **64-Bit Chunked File Transfer** | **CURRENT (Implemented)** | `TransferEngine.kt`, `LinkUpFileTransferModule.kt` |
| **Foreground Transfer Service** | **CURRENT (Implemented)** | `LinkUpTransferService.kt` |
| **Native PCM Voice Calling** | **CURRENT (Implemented)** | `AudioEngineNative.kt`, `LinkUpCallModule.kt` |
| **Native Camera2 Video Calling** | **CURRENT (Implemented)** | `VideoEngineNative.kt`, `LinkUpCallModule.kt` |
| **Local SQLite Persistence** | **CURRENT (Implemented)** | `LocalDatabaseService.ts`, `repositories/` |
| **Zustand Reactive State** | **CURRENT (Implemented)** | `src/store/` |
| **Multi-Hop Mesh Packet Relaying** | **PLANNED / In Testing** | `src/mesh/` (Packet queue & routing table) |
| **Auto Wi-Fi Direct Socket Fallback** | **PLANNED / In Testing** | Native socket handshake auto-negotiation |
| **Battery-Aware Route Weighting** | **PLANNED** | Dynamic route scoring algorithm |
| **BLE Background Beaconing** | **PLANNED** | Low-power background scanning |
