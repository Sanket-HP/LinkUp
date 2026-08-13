# LinkUp

**Connect Nearby. Chat Anywhere.**

LinkUp is an offline-first nearby communication application built with React Native CLI and TypeScript. It is designed around local-first communication and nearby peer-to-peer connectivity without requiring a centralized cloud messaging server for the local communication path.

> [!IMPORTANT]
> **Physical Communication Limitation**: LinkUp is not a replacement for the internet or cellular networks. Completely offline communication requires a physical communication path between devices, such as a supported nearby wireless transport or a chain of LinkUp relay devices.

```
┌──────────┐        P2P Radio Link        ┌──────────┐        P2P Radio Link        ┌──────────┐        P2P Radio Link        ┌──────────┐
│ Device A │ ───────────────────────────> │ Device B │ ───────────────────────────> │ Device C │ ───────────────────────────> │ Device D │
└──────────┘                              └──────────┘                              └──────────┘                              └──────────┘
```

Two devices thousands of kilometers apart cannot communicate offline without an underlying physical network connection or an interconnected chain of intermediate relay nodes.

---

## 📋 Table of Contents

- [Core Principles](#-core-principles)
- [Feature Overview & Status](#-feature-overview--status)
- [How Far Can LinkUp Communicate?](#-how-far-can-linkup-communicate)
- [Media & Large File Transfer Engine](#-media--large-file-transfer-engine)
- [Real-Time Voice & Video Calling](#-real-time-voice--video-calling)
- [QR Pairing & Identity Verification](#-qr-pairing--identity-verification)
- [LinkUp Radar & Topology Map](#-linkup-radar--topology-map)
- [LinkUp Trust & Security](#-linkup-trust--security)
- [Group Communication](#-group-communication)
- [Security & Privacy Architecture](#-security--privacy-architecture)
- [Production vs Development Transport](#-production-vs-development-transport)
- [System Architecture](#-system-architecture)
- [Project Structure](#-project-structure)
- [Technology Stack](#-technology-stack)
- [Development Setup](#-development-setup)
- [Production Release Build](#-production-release-build)
- [Production Signing & Credentials Security](#-production-signing--credentials-security)
- [Production Testing Checklist](#-production-testing-checklist)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)
- [Project Status](#-project-status)

---

## 🎯 Core Principles

1. **Local-First & Pure Offline**: All primary discovery, messaging, identity exchange, calling, and file sharing operate locally over physical radio interfaces without requiring internet access or cloud servers.
2. **Zero Central Server Dependency**: No reliance on Firebase, Supabase, AWS, WebSockets, or third-party cloud backends for direct nearby communication.
3. **Hardware-Accelerated Voice & Video**: Real-time microphone/speaker voice streaming (16kHz PCM with hardware echo cancellation and noise suppression) and Camera2 video capture running in native Android modules.
4. **Bounded-Memory Large File Transfers**: 64-bit streaming architecture supporting files up to 20 GB without loading files into RAM or converting to Base64.
5. **Security & Identity Integrity**: Local biometric authentication (Android BiometricPrompt), ECDH key exchange, AES-256-GCM encryption, and out-of-band QR fingerprint verification.

---

## 🚀 Feature Overview & Status

| Feature Area | Description | Implementation Status |
|---|---|---|
| **Local Account Registration** | Display name, username, bio, and avatar creation stored locally | **Implemented** |
| **Password Authentication** | Local password hashing and validation | **Implemented** |
| **Biometric Authentication** | Android `BiometricPrompt` for Fingerprint and Face authentication | **Implemented** |
| **Local Device Identity** | Unique device identity generation, public key creation, and fingerprint computing | **Implemented** |
| **Nearby Discovery** | Multi-transport discovery (Google Nearby Connections, Local Sockets, Wi-Fi Direct) | **Implemented** |
| **LinkUp Radar** | Visual radar visualization of nearby peers, signal strength, and distance | **Implemented** |
| **LinkUp Map** | Visual topology map displaying nearby LinkUp nodes and relay channels | **Implemented** |
| **QR Generation** | Local generation of signed identity QR codes with embedded fingerprints | **Implemented** |
| **QR Scanner** | Single-prompt biometric-authenticated camera scanner with payload validation | **Implemented** |
| **QR Gallery Save** | High-resolution PNG QR image exporter using Android `MediaStore` | **Implemented** |
| **P2P Messaging** | Encrypted 1-to-1 offline text and attachment messaging | **Implemented** |
| **Offline Message Queue** | Outgoing queue for unreachable peers with automatic retry on discovery | **Implemented** |
| **Message Delivery States** | Real-time status tracking (`queued`, `sending`, `sent`, `delivered`, `read`, `failed`) | **Implemented** |
| **12-Hour Timestamps** | Local device time display (`10:42 AM`) on message bubbles | **Implemented** |
| **Date Separator Headers** | Date headers (`TODAY`, `YESTERDAY`, `10 AUGUST 2026`) in message lists | **Implemented** |
| **In-Chat Search** | Full conversation database search with type and time period filters | **Implemented** |
| **Clear Chat** | Local conversation content removal with confirmation dialogs | **Implemented** |
| **Individual Message Delete** | Local `Delete for me` message removal | **Implemented** |
| **Block / Unblock Contact** | Contact blocking, message/call suppression, and management screen | **Implemented** |
| **Contacts System** | Trusted, pending, and blocked contact management | **Implemented** |
| **LinkUp Trust** | Peer verification, out-of-band SAS codes, and trust state badges | **Implemented** |
| **Opponent Profile View** | Contact info screen showing avatar, trust badge, shared counts, and actions | **Implemented** |
| **Shared Content Index** | `Media, Links & Docs` viewer with 3-column media grid, link list, and doc list | **Implemented** |
| **Large File Transfer Engine** | 64-bit native Kotlin engine with 4MB chunking, AES-GCM, and SHA-256 verification | **Implemented** |
| **Resumable Transfers** | Chunk-offset persistence resuming interrupted transfers from last verified chunk | **Implemented** |
| **Background Transfer Service**| Android Foreground Service with live notification progress (`NotificationCompat.CATEGORY_PROGRESS`) | **Implemented** |
| **P2P Voice Calling** | Native Android `AudioEngineNative` (16kHz PCM, AudioRecord/AudioTrack, AEC, NS, Speaker toggle) | **Implemented** |
| **P2P Video Calling** | Native Android `VideoEngineNative` (Camera2 YUV/JPEG capture, front/rear camera flip, PiP preview) | **Implemented** |
| **Call Overlays & Modal** | Fullscreen call UI, incoming call notification banner, and Call History screen | **Implemented** |
| **Group Communication** | Multi-peer group creation, group profile, and group messaging | **Implemented** |
| **Notifications** | High-priority Android call and message notification channels | **Implemented** |
| **Theme Engine** | Dark, Light, and System theme support | **Implemented** |
| **Multi-Hop Mesh Relay** | Encrypted envelope relaying for unreachable intermediate nodes | **In Development / Testing** |
| **Automatic Wi-Fi Direct Socket Handshake** | Automatic socket fallback for high-bandwidth streaming | **In Development / Testing** |

---

## 📡 How Far Can LinkUp Communicate?

LinkUp's physical communication range depends directly on the wireless transport technology available between devices and the surrounding physical environment.

```
┌─────────────────────────┬──────────────────────────┬───────────────────────────────────────────────────────────┐
│ Wireless Radio Transport│ Typical Effective Range  │ Ideal Usage & Characteristics                             │
├─────────────────────────┼──────────────────────────┼───────────────────────────────────────────────────────────┤
│ Bluetooth Low Energy    │ 10 – 30 meters           │ Discovery, identity beaconing, low-power metadata         │
│ Bluetooth Classic (EDR) │ 10 – 20 meters           │ Text messaging, small payload delivery                    │
│ Wi-Fi Direct (P2P)      │ 30 – 100 meters          │ High-bandwidth file transfer, voice & video calling       │
│ Local Area Wi-Fi (LAN)  │ Entire Wi-Fi network     │ Communication across devices connected to the same router │
│ Multi-Hop Relay Chain   │ Extends with each node   │ Packet forwarding through intermediate LinkUp devices     │
└─────────────────────────┴──────────────────────────┴───────────────────────────────────────────────────────────┘
```

### Environmental Factors Influencing Range
- **Physical Obstacles**: Concrete walls, metal structures, and physical barriers attenuate high-frequency Wi-Fi and Bluetooth signals.
- **Radio Frequency Interference**: Dense 2.4 GHz / 5 GHz wireless environments reduce effective throughput and discovery speed.
- **Hardware Chipsets**: Device antenna quality, transmit power, and Android OS background power management policies affect connection stability.
- **Node Density**: Multi-hop relay architectures require intermediate active devices positioned within radio range of one another.

---

## 💾 Media & Large File Transfer Engine

LinkUp features a native Android file transfer engine (`com.linkup.transfer`) designed to handle large file transfers—with a target maximum of **20 GB**—directly between physical devices without cloud intermediation.

> [!NOTE]
> **Performance Disclaimer**: LinkUp's large-file architecture is designed to support transfers up to the configured maximum, including a target of 20 GB, subject to device storage capacity, transport bandwidth, connection stability, Android OS execution limits, and available hardware resources.

```
Source File (Disk) ──> 4MB Chunk Reader ──> AES-256-GCM Encryptor ──> P2P Transport Stream ──> Decryptor ──> Atomic Part File ──> SHA-256 Verifier ──> Destination File
```

### Core Transfer Capabilities
- **Bounded Native Memory Footprint**: Uses 64-bit `Long` types for file sizes, offsets, and bytes transferred. Streaming file I/O operates via `RandomAccessFile` and `FileChannel` in native Kotlin, maintaining a constant ~8 MB RAM footprint regardless of file size. Zero Base64 encoding or byte array passing across the JS bridge.
- **Fixed 4 MB Chunking**: Files are divided into 4 MB chunks (`4 * 1024 * 1024` bytes) with individual chunk checksums.
- **AES-256-GCM Stream Encryption**: Encrypts file payload chunks in transit using authenticated encryption.
- **SHA-256 Integrity Verification**: Calculates streaming cryptographic hashes during transfer. Files are written to `.linkup.part` temporary files and atomically renamed only after the full SHA-256 hash matches the source file.
- **Resumable Transfers**: Interrupted, paused, or restarted transfers query completed chunk indices and resume from the last verified chunk offset (e.g. 12.4 GB / 20.0 GB -> resumes from 12.4 GB).
- **Background Foreground Service**: Android Foreground Service (`LinkUpTransferService`) displays ongoing progress in the system tray (`NotificationCompat.CATEGORY_PROGRESS`), keeping transfers active when the app is minimized.
- **P2P Transfer Manager Screen**: `LinkUpTransfersScreen.tsx` provides Sent/Received tabs, status filtering (`ALL`, `ACTIVE`, `COMPLETED`, `PAUSED`, `FAILED`), live throughput monitoring (MB/s), ETA calculations, and technical detail modals.

---

## 🎙️ Real-Time Voice & Video Calling

LinkUp provides native Android peer-to-peer voice and video calling capability for physical device communication without internet connections, WebRTC cloud servers, or third-party SDKs.

```
React Native Call UI ──> LinkUpCallModule Bridge ──> AudioEngineNative (16kHz PCM, AudioRecord/Track, AEC, NS)
                                                 ──> VideoEngineNative (Camera2 YUV/JPEG Capture, Flip)
                                                 ──> RealtimeCallTransport (Direct P2P Frame Stream)
```

### Voice Calling Engine (`AudioEngineNative.kt`)
- **Microphone Capture**: `AudioRecord` at 16kHz 16-bit Mono PCM.
- **Speaker Playback**: Low-latency `AudioTrack` playback in `MODE_IN_COMMUNICATION`.
- **Hardware DSP Enhancement**: Hardware Acoustic Echo Cancellation (`AcousticEchoCanceler`) and Noise Suppression (`NoiseSuppressor`).
- **Control Functions**: Dynamic Mute/Unmute toggle and Speakerphone/Earpiece routing (`AudioManager.setSpeakerphoneOn`).

### Video Calling Engine (`VideoEngineNative.kt`)
- **Camera2 Pipeline**: Low-latency YUV_420_888 frame capture and JPEG compression.
- **Camera Flip**: Supports switching between front (`LENS_FACING_FRONT`) and rear (`LENS_FACING_BACK`) cameras.
- **Video Controls**: Video enable/disable toggle, remote video rendering, and Picture-in-Picture (PiP) local camera preview.

### Call User Experience
- **Call Screens**: `CallScreen.tsx` (Voice) and `VideoCallScreen.tsx` (Video) display live call timers, caller name, avatar, encryption status, and interactive call control buttons.
- **Incoming Call Handling**: `IncomingCallModal.tsx` and `LinkUpCallService` trigger high-priority full-screen incoming call banners (`NotificationCompat.CATEGORY_CALL`).
- **Call History**: `CallHistoryScreen.tsx` logs incoming, outgoing, missed, and declined calls with call-back shortcuts.

---

## 📱 QR Pairing & Identity Verification

LinkUp utilizes out-of-band QR code scanning for secure identity verification and peer pairing.

```
User A (My QR) ──> Generates Signed JSON Payload ──> Displays High-Res QR Code / Saves to MediaStore
                                                                │
                                                  Scanned by User B (Camera)
                                                                ▼
User B (Scan QR) ──> Biometric Authentication ──> Real Camera Scanner ──> Parses & Validates QRPayload ──> Displays Identity & Fingerprint Modal ──> Establishes Verified Link
```

### QR Generator (`MyQRCodeScreen.tsx`)
- Generates a structured `QRPayload` containing version, user ID, device ID, display name, username, public key, and identity fingerprint.
- Excludes all private key material or passwords.
- Exports high-resolution PNG image cards directly to the Android device gallery (`Pictures/LinkUp/LinkUp_QR_<user-id>.png`) using Android `MediaStore`.

### QR Scanner (`ScanQRCodeScreen.tsx` & `useQRScanStore.ts`)
- Controlled state machine (`IDLE` -> `AUTHENTICATING` -> `AUTHENTICATED` -> `SCANNING` -> `COMPLETED` / `FAILED`).
- Enforces biometric verification (`BiometricPrompt`) **once** per scanning session before opening the camera.
- System dialog guard prevents native OS prompts from falsely locking the application session.
- Displays scanned peer avatar, display name, username, and verified security fingerprint badge (`A7C4-91D2-38F1-72AB`), providing explicit `Connect with User` or `Cancel` actions.

---

## 📡 LinkUp Radar & Topology Map

LinkUp provides visual tools to discover and inspect nearby wireless peers and network structure.

### LinkUp Radar (`LinkUpRadarScreen.tsx`)
- Animated circular radar display visualizing discovered nearby devices.
- Indicates relative signal strength (Strong, Good, Fair, Weak) and estimated distance in meters.
- Filter controls for discovered, connected, and trusted peers.
- Quick actions for messaging, calling, and inspecting identity details.

### LinkUp Map (`LinkUpDiagnosticsScreen.tsx`)
- Visual topology view of the local P2P wireless network structure.
- Renders node relationships, intermediate multi-hop relay links, active connections, and latency metrics.
- Useful for diagnosing radio link quality and local network density.

---

## 🛡️ LinkUp Trust & Security

LinkUp includes a dedicated identity verification and trust management system (`TrustService.ts`).

- **Verification States**: Contacts are categorized as `TRUSTED`, `VERIFIED` (out-of-band QR match), `UNVERIFIED`, or `BLOCKED`.
- **SAS Verification Codes**: Calculates 6-digit Short Authentication String (SAS) numeric codes derived from ECDH public key fingerprints for manual verification.
- **Safety Disclaimer**: Trust indicators display identity consistency based on public cryptographic fingerprints. They do not substitute for user caution when interacting with unknown peers.
- **Blocked Users Management**: `BlockedUsersScreen.tsx` provides a central location under Settings to view and unblock restricted contacts.

---

## 👥 Group Communication

LinkUp supports multi-peer group messaging (`GroupListScreen.tsx`, `CreateGroupScreen.tsx`, `GroupProfileScreen.tsx`).

- **Group Management**: Create groups with custom group names, descriptions, and avatars. Add or remove members.
- **Capacity Disclaimer**: LinkUp does not impose a traditional small fixed member limit at the product/UI level. Actual practical group capacity depends on radio transport, device hardware resources, topology density, wireless bandwidth, and connection limits.

---

## 🔒 Security & Privacy Architecture

- **Local Storage Protection**: App settings and encryption keys are stored locally via `AsyncStorage` and encrypted storage utilities.
- **Biometric Lock**: Optional biometric app lock (`BiometricPrompt`) with configurable lock timeouts (`immediately`, 1 min, 5 min, 15 min).
- **Preview Protection**: Task switcher window blurring flag (`protectPreview`) to prevent UI exposure in recent apps.
- **No Cloud Exposure**: User profiles, chat history, call logs, and transferred files remain strictly on-device.

---

## 🔄 Production vs Development Transport

LinkUp supports two transport implementations depending on the build configuration:

```
                               ┌────────────────────────────────────────────────────────┐
                               │                 LinkUp Messaging Layer                 │
                               └────────────────────────────────────────────────────────┘
                                                           │
                              ┌────────────────────────────┴────────────────────────────┐
                              ▼                                                         ▼
         ┌─────────────────────────────────────────┐               ┌─────────────────────────────────────────┐
         │       RealNearbyTransport (Production)  │               │    MockMessagingTransport (Development) │
         ├─────────────────────────────────────────┤               ├─────────────────────────────────────────┤
         │ • Google Nearby Connections API         │               │ • Local in-memory loopback simulation   │
         │ • Native Android Sockets                │               │ • UI component testing without radio    │
         │ • Wi-Fi Direct / Local Wi-Fi Radio      │               │ • Single-device layout development      │
         └─────────────────────────────────────────┘               └─────────────────────────────────────────┘
```

> [!IMPORTANT]
> Always verify that production builds utilize `RealNearbyTransport` to enable physical radio communication between hardware devices.

---

## 🏗️ System Architecture

```
                                  ┌──────────────────────────────────┐
                                  │       React Native UI Layer      │
                                  │ (Screens, Components, Theme Engine)│
                                  └──────────────────────────────────┘
                                                    │
                                  ┌──────────────────────────────────┐
                                  │      Zustand State Management    │
                                  │(Auth, User, Conv, Msg, Calls, QR)│
                                  └──────────────────────────────────┘
                                                    │
                                  ┌──────────────────────────────────┐
                                  │       Application Services       │
                                  │ (Identity, Storage, Trust, Sync) │
                                  └──────────────────────────────────┘
                                                    │
                                  ┌──────────────────────────────────┐
                                  │    Native Android Bridge Layer   │
                                  │(CallModule, AuthModule, Transfer)│
                                  └──────────────────────────────────┘
                                                    │
                                  ┌──────────────────────────────────┐
                                  │   Native Android Hardware Engine │
                                  │(AudioRecord, Camera2, Sockets)   │
                                  └──────────────────────────────────┘
```

---

## 📁 Project Structure

```
LinkUp/
├── android/                           # Android native codebase
│   ├── app/
│   │   ├── build.gradle               # App Gradle build configuration
│   │   └── src/main/
│   │       ├── AndroidManifest.xml    # Permissions & service declarations
│   │       └── java/
│   │           ├── com/com.linkup.app/nearby/
│   │           │   ├── LinkUpNearbyModule.kt      # Google Nearby Connections native module
│   │           │   └── LinkUpNearbyPackage.kt     # React Native package registration
│   │           ├── com/linkup/
│   │           │   ├── auth/
│   │           │   │   └── LinkUpAuthModule.kt    # Android BiometricPrompt module
│   │           │   ├── calls/
│   │           │   │   ├── AudioEngineNative.kt   # Native PCM AudioRecord/AudioTrack AEC/NS
│   │           │   │   ├── VideoEngineNative.kt   # Native Camera2 YUV/JPEG capture
│   │           │   │   └── LinkUpCallModule.kt    # Native call lifecycle bridge
│   │           │   ├── notifications/
│   │           │   │   └── LinkUpCallService.kt   # Foreground call notification service
│   │           │   └── transfer/
│   │           │       ├── TransferModels.kt      # 64-bit Long file transfer models
│   │           │       ├── TransferEngine.kt      # Chunked AES-GCM / SHA-256 stream engine
│   │           │       ├── TransferManager.kt     # Resumable session manager & sockets
│   │           │       ├── LinkUpTransferService.kt # Foreground transfer service
│   │           │       └── LinkUpFileTransferModule.kt # React Native transfer bridge
├── assets/                            # Brand icons, logo assets, and graphic resources
├── src/                               # React Native TypeScript application source
│   ├── background/                    # Background event handlers & task execution
│   ├── calls/                         # Voice & video calling screens, overlays & services
│   │   ├── components/                # CallScreen, VideoCallScreen, IncomingCallModal
│   │   ├── screens/                   # CallHistoryScreen
│   │   ├── services/                  # CallService, CallSignalingService, CallHistoryService
│   │   ├── store/                     # callStore
│   │   └── transport/                 # RealtimeCallTransport
│   ├── components/                    # Reusable UI components (buttons, avatars, inputs, bubbles)
│   ├── constants/                     # Assets definitions and app constants
│   ├── contacts/                      # Contacts management, QR screens & services
│   │   ├── components/                # ContactListScreen, ScanQRCodeScreen, MyQRCodeScreen
│   │   ├── models/                    # LinkUpContact models
│   │   └── services/                  # ContactService, QRService
│   ├── dashboard/                     # HomeScreen, StorageScreen components
│   ├── media/                         # Media chunking, queueing, & storage services
│   ├── mesh/                          # Multi-hop routing table, packet queue, & mesh services
│   ├── models/                        # TypeScript type definitions (Message, User, CallSession)
│   ├── navigation/                    # RootNavigator, MainTabNavigator, & route type definitions
│   ├── notifications/                 # Local notification channels & managers
│   ├── screens/                       # Application screens
│   │   ├── about/                     # AboutScreen
│   │   ├── auth/                      # AuthLockScreen, BiometricEnrollmentScreen
│   │   ├── chat/                      # ChatScreen, MediaLinksDocsScreen
│   │   ├── edit-profile/              # EditProfileScreen
│   │   ├── groups/                    # GroupListScreen, CreateGroupScreen, GroupProfileScreen
│   │   ├── home/                      # HomeScreen
│   │   ├── network/                   # LinkUpDiagnosticsScreen
│   │   ├── onboarding/                # OnboardingScreen
│   │   ├── privacy/                   # PrivacyScreen
│   │   ├── profile/                   # ProfileSetupScreen, UserProfileScreen
│   │   ├── queue/                     # PendingMessagesScreen
│   │   ├── radar/                     # LinkUpRadarScreen
│   │   ├── security/                  # LinkUpSecuritySettingsScreen
│   │   ├── settings/                  # BlockedUsersScreen
│   │   ├── splash/                    # SplashScreen
│   │   ├── storage/                   # StorageScreen
│   │   └── trust/                     # LinkUpTrustScreen
│   ├── services/                      # Core services (Auth, Crypto, Identity, Storage, Sync)
│   ├── store/                         # Zustand stores (auth, user, conversation, message, qr)
│   ├── theme/                         # Color tokens, typography, spacing, radius, theme engine
│   ├── transfer/                      # 20GB transfer screens, services, & stores
│   │   ├── screens/                   # LinkUpTransfersScreen
│   │   ├── services/                  # FileTransferService
│   │   └── store/                     # transferStore
│   ├── transports/                    # Transport layer (RealNearbyTransport, protocol)
│   └── utils/                         # Formatters, haptics, logger, ID generator, QR encoder
├── App.tsx                            # Main Application entry component
├── index.js                           # React Native registry entry point
└── package.json                       # Dependencies and scripts manifest
```

---

## 🛠️ Technology Stack

- **Framework**: React Native `0.86.2` (CLI Architecture)
- **Language**: TypeScript `^5.8.3`
- **UI & Navigation**: React Navigation `^7.3.16` (Native Stack `^7.18.8`, Bottom Tabs `^7.18.16`)
- **State Management**: Zustand `^5.0.14`
- **Local Storage**: `@react-native-async-storage/async-storage` `^3.1.1`
- **Layout & Safe Area**: `react-native-safe-area-context` `^5.8.1`, `react-native-screens` `^4.27.0`
- **Android Native Layer**: Kotlin, Android Camera2 API, AudioRecord/AudioTrack, Hardware Echo Canceler, MediaStore API, Android BiometricPrompt API, Foreground Services.

---

## 💻 Development Setup

### Prerequisites
- Node.js `>= 22.11.0`
- JDK `17` (`C:\Program Files\Java\jdk-17.0.16` or equivalent)
- Android SDK (API 34+ recommended) with Android Support Repository
- Physical Android device with USB debugging enabled (recommended for nearby radio testing)

### Installation
```bash
# 1. Clone the repository
git clone https://github.com/your-org/LinkUp.git
cd LinkUp

# 2. Install dependencies
npm install

# 3. Perform TypeScript type check
npx tsc --noEmit

# 4. Start Metro bundler
npm start
```

### Running on Android
```bash
# Set JDK 17 environment variable (Windows PowerShell)
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17.0.16"

# Run debug build on connected Android device
npm run android
```

---

## 📦 Production Release Build

To compile a signed production Release APK:

```bash
# 1. Generate JS bundle for Android
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --sourcemap-output android/app/src/main/assets/index.android.bundle.map

# 2. Change directory to android
cd android

# 3. Clean previous build artifacts
.\gradlew.bat clean

# 4. Build production Release APK
.\gradlew.bat assembleRelease --no-daemon
```

Expected Output Locations:
- **Release APK**: `android/app/build/outputs/apk/release/app-release.apk`
- **Debug APK**: `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🔐 Production Signing & Credentials Security

> [!CAUTION]
> Production signing keystores, passwords, and private keystore configurations must **NEVER** be committed to version control.

The following files are strictly ignored in `.gitignore`:
- `android/keystore.properties`
- `*.keystore`
- `*.jks`
- `*.pem`, `*.p12`, `*.key`

The repository includes only the default open-source Android debug keystore (`android/app/debug.keystore`). Production deployment requires configuring `android/keystore.properties` locally on your build machine:

```properties
# android/keystore.properties (LOCAL BUILD MACHINE ONLY - DO NOT COMMIT)
MYAPP_RELEASE_STORE_FILE=my-release-key.keystore
MYAPP_RELEASE_KEY_ALIAS=my-key-alias
MYAPP_RELEASE_STORE_PASSWORD=YOUR_STORE_PASSWORD
MYAPP_RELEASE_KEY_PASSWORD=YOUR_KEY_PASSWORD
```

---

## 📋 Production Testing Checklist

### 1. Authentication & Security
- [x] User registration with local profile creation.
- [x] Local password validation.
- [x] Fingerprint and Face authentication via Android `BiometricPrompt`.
- [x] App lock timeout triggering (`immediately`, 1 min, 5 min).
- [x] App switcher preview blur flag (`protectPreview`).

### 2. Nearby Radio & QR Pairing
- [x] P2P nearby device discovery.
- [x] QR code generation with signed payload and identity fingerprint.
- [x] Camera QR scanner with single-prompt biometric authorization.
- [x] Camera permission check (`GRANTED`, `DENIED`, `BLOCKED`).
- [x] QR PNG image export to Android MediaStore (`Pictures/LinkUp/`).

### 3. P2P Messaging & Chat Management
- [x] Text message sending and receiving.
- [x] Offline Message Queue for unreachable peers.
- [x] Real-time delivery status updates (`queued`, `sending`, `sent`, `delivered`, `read`).
- [x] 12-hour local timestamp display (`10:42 AM`).
- [x] Date separator header insertion (`TODAY`, `YESTERDAY`, `10 AUGUST 2026`).
- [x] Full conversation database search with type and period filters.
- [x] Clear Chat confirmation dialog and local message removal.
- [x] Contact blocking, message suppression, and Blocked Users screen.

### 4. Large File Transfer Engine
- [x] Native 64-bit streaming file engine (`TransferEngine.kt`).
- [x] 4 MB chunking with AES-256-GCM chunk encryption.
- [x] SHA-256 streaming hash verification and atomic `.part` file renaming.
- [x] Resumable transfers from last verified chunk offset.
- [x] Android Foreground Service with live notification progress.
- [x] P2P Transfers Manager screen (`LinkUpTransfersScreen.tsx`).

### 5. P2P Voice & Video Calling
- [x] Native 16kHz PCM audio capture and playback with hardware AEC and NS.
- [x] Native Camera2 YUV/JPEG video frame capture and front/rear camera flip.
- [x] Interactive call UI controls (Mute, Speaker, Camera, Flip, End Call).
- [x] Incoming call full-screen notification banner.
- [x] Call History log.

---

## 🗺️ Roadmap

- [ ] **Automated Wi-Fi Direct Socket Handshake**: Direct high-speed socket channel fallback auto-negotiation.
- [ ] **Multi-Hop Store-and-Forward Mesh**: Extended multi-hop store-and-forward packet relaying across dense physical node clusters.
- [ ] **Battery-Aware Mesh Routing**: Dynamic route weighting based on node battery levels and radio signal quality.
- [ ] **Bluetooth LE Mesh Fallback**: Low-power background beaconing for sparse environments.

---

## 🤝 Contributing & Open Source Infrastructure

Contributions are welcome! LinkUp welcomes contributions from students, beginner developers, React Native engineers, native Android developers, security researchers, and documentation contributors.

- 📖 **Contributor Guide**: Read our comprehensive [CONTRIBUTING.md](CONTRIBUTING.md) for environment setup and submission workflows.
- 🗺️ **Contribution Roadmap**: Explore [docs/OPEN_SOURCE_ROADMAP.md](docs/OPEN_SOURCE_ROADMAP.md) for beginner, intermediate, and advanced tasks.
- 📱 **Physical P2P Testing Guide**: Review [docs/P2P_DEVELOPMENT.md](docs/P2P_DEVELOPMENT.md) for multi-device testing procedures.
- 📋 **Testing Matrix**: Check [docs/TESTING.md](docs/TESTING.md) for QA test specifications.
- 🏗️ **System Architecture**: Inspect [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full architectural details.

> [!WARNING]
> Never commit private signing keys, keystore passwords, `.env` files, or sensitive credentials. Refer to [docs/SECURITY.md](docs/SECURITY.md) for security vulnerability reporting.

---

## 📄 License

License: To be determined.

---

## 📊 Project Status

LinkUp is an active development project focused on offline-first nearby peer-to-peer communication.

- **Implemented**: Authentication, Biometric Security, Local Identity, Nearby Discovery, LinkUp Radar, LinkUp Map, QR Generation, QR Camera Scanner, QR MediaStore Exporter, Encrypted Messaging, Offline Queue, Delivery Receipts, 12-Hour Timestamps, Date Separators, In-Chat Search, Clear Chat, Block/Unblock, Opponent Profile, Shared Content Index, 64-bit Native File Transfer Engine, Resumable Chunking, Foreground Transfer Service, Native P2P Voice Calling, Native P2P Video Calling, Call History, Groups, and Theme Engine.
- **In Development / Testing**: Multi-Hop Mesh Envelope Relaying, Automatic High-Speed Socket Negotiation.
- **Planned**: Battery-Aware Relay Weighting, BLE Background Beaconing.
