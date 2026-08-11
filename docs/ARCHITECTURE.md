# LinkUp Technical Architecture

## 1. Subsystem Architecture
```text
React Native UI Layer (HomeScreen, ChatScreen, CallScreen, ContactsScreen, ActivityScreen, Settings)
                                           │
                                           ▼
       Zustand State Stores (userStore, peerStore, conversationStore, messageStore, settingsStore)
                                           │
                                           ▼
     Domain Services (ContactService, ActivityService, StorageService, MediaStorageService)
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         ▼                                 ▼                                 ▼
RealNearbyTransport               SecureMessagingService            MeshRoutingService
(Android Native P2P Bridge)       (ECDH + AEAD-256 Encryption)      (AODV Mesh Engine)
         │                                 │                                 │
         └─────────────────────────────────┼─────────────────────────────────┘
                                           ▼
                            Android OS Native Transport
```

---

## 2. Packet Flow Sequences

### A. Encrypted Text Message Flow
```text
Chat UI ──> SecureMessagingService (Encrypt) ──> RealNearbyTransport (Send Bytes) ──> Peer Node
                                                                                         │
Peer Node ──> RealNearbyTransport (Parse Packet) ──> SecureMessagingService (Decrypt) ──> Chat UI
```

### B. Real-Time Calling Flow
```text
Call UI ──> CallSignalingService (Initiate) ──> RealtimeCallTransport (Direct Audio/Video Stream)
```
