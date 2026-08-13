# LinkUp Open-Source Contribution Roadmap & Contribution Tiers

Welcome to the LinkUp Open-Source Roadmap! This guide categorizes contribution opportunities across beginner, intermediate, and advanced developer tiers to help students and experienced engineers find meaningful ways to contribute to LinkUp.

---

## 🟢 Beginner Contributions (Ideal for Students & First-Time Contributors)

Beginner tasks focus on UI polish, documentation, component testing, and accessibility. They require no deep knowledge of Android native stacks or cryptographic protocols.

### Recommended Contribution Areas:
- **UI & Theme Polish**: Refine component layouts, paddings, empty states, and visual consistency between Dark and Light modes.
- **Accessibility (a11y)**: Add missing `accessibilityLabel` and `accessibilityRole` attributes across React Native screens.
- **Documentation**: Clarify setup instructions, fix typos in docs, update installation steps, and add visual architecture flowcharts.
- **Component Unit Testing**: Write Jest unit tests for pure utility functions, formatters (`src/utils/`), and Zustand stores.
- **Icons & Graphics**: Standardize icon usage (`src/components/common/Icon.tsx`) and refine vector asset rendering.
- **Micro-Animations**: Enhance smooth loading indicators and screen transition animations.

---

## 🟡 Intermediate Contributions (React Native & TypeScript Developers)

Intermediate tasks involve application logic, local storage queries, state synchronization, and user interface features.

### Recommended Contribution Areas:
- **Messaging Reliability**: Improve message deduplication, date header sorting, and delivery status badge indicators.
- **Local Storage Optimization**: Refine SQLite query performance in `LocalDatabaseService.ts` and repository abstractions.
- **File Transfer UI**: Enhance transfer throughput monitoring (MB/s), live ETA calculations, and active transfer pause/resume controls.
- **Friend Requests & Contacts**: Improve contact search filtering, trust status badges, and blocked user management.
- **Call History**: Expand call log filters (incoming, outgoing, missed) and quick call-back actions.
- **Group Messaging Features**: Improve group member role displays, group avatar pickers, and group metadata editing.
- **Local Notifications**: Refine Android notification channel priorities for incoming calls and messages.

---

## 🔴 Advanced Contributions (Android Native, Security & P2P Networking Specialists)

Advanced tasks touch high-risk native Kotlin code, core P2P transport, real-time calling engines, and cryptographic protocol layers.

> **Caution**: Advanced contributions require thorough hardware testing across multiple physical Android devices.

### Recommended Contribution Areas:
- **P2P Transport Optimization**: Refine Google Nearby Connections packet framing, connection retry state machines, and socket fallback channels (`RealNearbyTransport.ts`).
- **Offline Mesh Synchronization**: Extend multi-hop packet relaying and routing tables (`src/mesh/`).
- **Encrypted Messaging Protocol**: Audit AEAD cipher nonces, ECDH session key rotation, and replay protection caches.
- **Native Voice Calling Engine**: Optimize 16kHz PCM `AudioRecord`/`AudioTrack` buffer latencies, hardware echo cancellation (`AcousticEchoCanceler`), and noise suppression (`AudioEngineNative.kt`).
- **Native Video Calling Engine**: Refine Camera2 YUV frame capture rates and PiP local preview performance (`VideoEngineNative.kt`).
- **Native 64-Bit File Transfer Engine**: Optimize chunked AES-GCM streaming I/O and SHA-256 integrity verification (`TransferEngine.kt`).
- **Reconnection Resilience**: Improve automatic peer reconnection when devices re-enter physical radio range.
- **Performance & Memory Hardening**: Audit off-heap Kotlin memory allocation and JavaScript bridge traffic.

---

## ⚠️ Important Rules for All Contributors

1. **Do Not Claim Unsupported Functionality**: Never claim or document that a feature is complete, production-ready, or cloud-backed if it is experimental or under development.
2. **Preserve Offline-First Architecture**: Do not introduce centralized servers, Firebase, or external API dependencies into production paths.
3. **Hardware Verification**: Always test transport, file transfer, and calling changes across physical hardware devices.
