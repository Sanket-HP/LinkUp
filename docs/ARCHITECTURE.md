# LinkUp Architectural Specification: Decentralized Ad-Hoc Mesh & Gossip Engine

LinkUp is a 100% serverless, zero-infrastructure, ad-hoc peer-to-peer (P2P) social media and real-time communication platform designed for mobile hardware operating without internet connectivity or central servers.

---

## 1. System Overview & Philosophy

LinkUp eliminates host-centric models, centralized identity providers, and single points of failure. Every mobile device operates as an autonomous node that simultaneously acts as a user agent, cryptographic authority, routing relay, and distributed data store.

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        React Native UI Layer (Zustand CRDT Store)                       │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │
┌───────────────────────────────────────────▼────────────────────────────────────────────┐
│                             CRDT Data & Sync Abstraction Layer                         │
│             (LWW-Element-Set, Observed-Remove Set, Delta-State Synchronization)         │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │
┌───────────────────────────────────────────▼────────────────────────────────────────────┐
│                        GossipSub v1.1 & Ephemeral Routing Engine                       │
│           (Dynamic Peer-Scoring, Plumtree Flood Suppression, IHAVE/IWANT Pulls)        │
└──────────────────────┬────────────────────────────────────────────┬────────────────────┘
                       │                                            │
┌──────────────────────▼─────────────────────┐  ┌───────────────────▼────────────────────┐
│      Transport & Discovery Layer           │  │ Real-Time Peer-Relay Media Matrix      │
│  (BLE mDNS/DNS-SD, Wi-Fi Aware, Libp2p JS) │  │  (react-native-webrtc + Audio Fallback)│
└────────────────────────────────────────────┘  └────────────────────────────────────────┘
```

---

## 2. Protocol Architecture & Technology Stack

| Architecture Layer | Core Protocol / Library | Native Integration Mechanism | Purpose |
| :--- | :--- | :--- | :--- |
| **Discovery** | mDNS / DNS-SD, BLE Advertisements, Wi-Fi Aware (NAN) | Native Android `WifiAwareManager` & Bluetooth LE Scanner | Zero-configuration local node discovery without IP infrastructure. |
| **P2P Transport** | Libp2p (`@libp2p/js`), Yamux, Noise Handshake | React Native TCP/UDP Socket Bridge & Native P2P Sockets | Peer authentication, stream multiplexing, and encrypted transport. |
| **Data Sync** | Delta-State CRDTs (`Yjs` / `Automerge`), LWW-Element-Set | SQLite local storage persistence | Multi-device eventually-consistent data synchronization. |
| **Routing** | GossipSub v1.1, Ad-Hoc Mesh | JavaScript Worker Threads (`react-native-multithreading`) | Epidemic message propagation & route discovery across peer networks. |
| **Media Streams** | `react-native-webrtc`, Opus Codec, VP8/H.264 | Native WebRTC PeerConnection | Real-time multi-user voice and video peer-relay matrix. |
| **Storage** | SQLite (`react-native-sqlite-storage`), MMKV | Native File System (`rn-fetch-blob` / Native Modules) | Persistent local storage for CRDT states, media files, and message logs. |

---

## 3. Zero-Configuration Local Discovery & Transport Multiplexing

### 3.1 Discovery Pipeline
1. **BLE Advertisements**: Nodes broadcast ephemeral 16-byte Service UUIDs containing truncated identity key hashes (`PubKeyHash16`).
2. **Wi-Fi Aware (NAN)**: When two nodes detect matching BLE service UUIDs, they establish a Wi-Fi Aware datapath for high-bandwidth local transport (up to 250 Mbps).
3. **mDNS / DNS-SD**: Operates over active Wi-Fi Direct and local AP networks to broadcast service records `_linkup-p2p._tcp.local.`.

### 3.2 Transport Multiplexing (Yamux + Noise)
- Every physical connection is upgraded via the **Noise Protocol Framework** (`Noise_XX_25519_ChaChaPoly_BLAKE2b`) for authenticated key exchange.
- **Yamux Stream Multiplexer** partitions the encrypted transport into virtual streams:
  - Stream `0x01`: GossipSub control messages & CRDT state deltas.
  - Stream `0x02`: Direct 1-to-1 encrypted chat & ACKs.
  - Stream `0x03`: Binary file chunk transfers.
  - Stream `0x04`: WebRTC call signaling & SDP/ICE exchange.

---

## 4. Conflict-Free Replicated Data Types (CRDTs) & Offline Messaging

LinkUp uses **Delta-State Conflict-Free Replicated Data Types (Δ-CRDTs)** to ensure eventually consistent social media state (profiles, posts, comments, reactions, contacts) across disconnected clusters.

```text
Node A (Offline Edit)              Node B (Offline Edit)
 ┌──────────────────────┐           ┌──────────────────────┐
 │ Edit Profile: Bio A  │           │ Edit Profile: Bio B  │
 │ State Vector: [A:3]  │           │ State Vector: [B:5]  │
 └──────────┬───────────┘           └──────────┬───────────┘
            │                                  │
            └─────────────────┬────────────────┘
                              │ Network Merge
                              ▼
            ┌──────────────────────────────────┐
            │ LWW-Element-Set Resolution       │
            │ Compare Timestamp + Peer ID Tie  │
            │ Converged State Vector: [A:3,B:5]│
            └──────────────────────────────────┘
```

### 4.1 CRDT Structures
- **Profile & Contact State**: Last-Write-Wins Element-Set (LWW-Element-Set) indexed by UTC timestamp and node public key hash.
- **Chat Timelines**: Observed-Remove Array (OR-Array) / Replicated Growable Array (RGA) ensuring deterministic ordering without server wall-clock dependency.
- **Group Membership**: Add-Only / Observed-Remove Set enforcing cryptographic signature validation for admin role updates.

### 4.2 Sync Protocol
- Nodes exchange a 128-bit **Bloom Filter** representing local CRDT vector clocks upon connection.
- If a vector mismatch is identified, nodes compute state difference deltas (`Δ-State`) and transmit only missing mutations, minimizing network payload overhead.

---

## 5. GossipSub v1.1 Mesh & Routing Engine

Message propagation across the ad-hoc mesh utilizes **GossipSub v1.1**:

```text
                     ┌───────────┐
                     │  Node A   │
                     └─┬───────┬─┘
            Mesh Hop   │       │   Mesh Hop
             (Eager)   │       │   (Eager)
                       ▼       ▼
                ┌─────────┐   ┌─────────┐
                │ Node B  │   │ Node C  │
                └────┬────┘   └────┬────┘
                     │             │
        IHAVE/IWANT  │             │  Mesh Hop
           (Lazy)    ▼             ▼  (Eager)
                ┌─────────┐   ┌─────────┐
                │ Node D  │◄──┤ Node E  │
                └─────────┘   └─────────┘
```

### 5.1 GossipSub Parameters
- `D` (Target Mesh Degree) = `6`
- `D_low` (Lower Mesh Bound) = `4`
- `D_high` (Upper Mesh Bound) = `12`
- `D_lazy` (Gossip Emission Degree) = `6`
- `GossipInterval` = `1000 ms`
- `HistoryLength` = `5 windows`

### 5.2 Dynamic Peer Scoring
Peers are continuously evaluated using a weighted score formula:
$$P_{Score} = w_1 \cdot P_1 + w_2 \cdot P_2 + w_3 \cdot P_3 - w_4 \cdot P_4$$
- $P_1$: Time connected in mesh.
- $P_2$: First-delivery message ratio (rewarding fast relays).
- $P_3$: Valid CRDT payload ratio.
- $P_4$: Invalid message signature penalty (malicious behavior triggers immediate mesh ejection).

---

## 6. Real-Time Voice & Video Peer-Relay Routing Matrix

Real-time audio and video communications use an adaptive **Peer-Relay Routing Matrix** powered by `react-native-webrtc`.

```text
[Sender Node] ──(WebRTC HD 720p Video)──> [1-Hop Relay Node] ──(WebRTC Audio-Only)──> [2-Hop Destination Node]
```

### 6.1 Topology & Bandwidth Adaptation Rules
1. **Direct (1-Hop / Proximate Peers)**:
   - **Video**: VP8 / H.264 at 720p @ 30fps (Bitrate: 800 kbps - 1.5 Mbps).
   - **Audio**: Opus 48kHz stereo fullband (Bitrate: 64 kbps).
2. **Multi-Hop Relay Matrix**:
   - Intermediate nodes act as lightweight Selective Forwarding Relays (SFU).
   - **Bandwidth Reduction Strategy**: If available hop bandwidth drops below 250 kbps or path distance > 2 hops, the routing engine automatically drops the video track and converts the call to a **Pure Audio Gossip Stream** (Opus 16kHz mono, 16 kbps).

---

## 7. Strict Binary Chunking for Offline File Transfers

Large offline file transfers (images, videos, documents) are decomposed into discrete, encrypted binary chunks to prevent React Native bridge locking and memory overflows.

### 7.1 Binary Chunk Specification
- **Chunk Size**: `64 KB` (65,536 bytes).
- **Chunk Packet Frame**:
  ```text
  ┌──────────────────┬─────────────────┬──────────────────┬─────────────────┬──────────────────────┐
  │ TransferID (16B) │ ChunkIndex (4B) │ TotalChunks (4B) │ SHA256 (32B)    │ AES-GCM Encrypted    │
  │ UUID Bytes       │ uint32          │ uint32           │ Chunk Hash      │ Payload (64 KB)      │
  └──────────────────┴─────────────────┴──────────────────┴─────────────────┴──────────────────────┘
  ```

### 7.2 Flow Control & Storage Engine
- **Sliding Window Protocol**: Sender transmits a window of 16 chunks before awaiting a bitmap ACK.
- **Disk Persistence**: Receiver streams incoming chunks directly to disk as `.linkup.part` files using native Kotlin/Java file streams.
- **Verification**: Once `CompletedChunks == TotalChunks`, the native engine computes the full-file SHA-256 digest, verifies against metadata, and atomically renames the file to its destination URI.

---

## 8. Low-Overhead UI Rendering & Performance Optimization Rules

To ensure smooth 60 FPS performance on mobile devices under heavy peer mesh density, the UI layer adheres to strict optimization guidelines:

1. **Virtualization Strategy**:
   - `FlatList` parameters: `windowSize={5}`, `maxToRenderPerBatch={5}`, `updateCellsBatchingPeriod={30}`, `removeClippedSubviews={true}`.
2. **State Selector Isolation**:
   - Zustand stores enforce shallow memoized selectors to prevent component re-renders during high-frequency gossip updates:
     ```typescript
     const messageCount = useMessageStore(useCallback((s) => s.messages.length, []));
     ```
3. **Off-Thread Processing**:
   - Cryptographic signature validations, CRDT merges, and binary chunk hashing run entirely inside Native Threads / Web Workers.
4. **Image & Media Caching**:
   - FastImage disk-backed memory cache with automatic downscaling to device display dimensions.

---

## 9. Step-by-Step Implementation Blueprint

### Phase 1: Mesh Network Transport & Discovery Core
- Implement BLE and Wi-Fi Aware discovery in native Android Kotlin (`LinkUpNearbyModule.kt`).
- Integrate Libp2p transport layer and Yamux multiplexer in React Native (`src/transports/TransportManager.ts`).

### Phase 2: CRDT Engine & State Synchronization
- Integrate `Yjs` delta-state CRDT engine into SQLite local storage (`src/services/LocalDatabaseService.ts`).
- Implement Bloom filter state vector exchange and delta merge protocol.

### Phase 3: GossipSub v1.1 Epidemic Routing
- Implement GossipSub v1.1 mesh engine with dynamic peer scoring and Plumtree flood suppression (`src/mesh/GossipEngine.ts`).

### Phase 4: Peer-Relay Media Matrix (`react-native-webrtc`)
- Configure WebRTC peer connections with dynamic bitrate adaptation and automatic audio-only fallback on distant routing hops (`src/calls/services/CallService.ts`).

### Phase 5: Hardware & UI Optimization
- Apply FlatList virtualization and off-thread CRDT processing rules across all React Native screens.
- Conduct dual-device physical mesh testing without internet access.
