# Contributing to LinkUp

Thank you for your interest in contributing to **LinkUp**! We welcome contributions from everyone—whether you are a student making your first open-source pull request, a beginner developer, a React Native or TypeScript engineer, an Android native developer, a P2P networking researcher, a security researcher, a UI/UX designer, a software tester, or a documentation contributor.

LinkUp is an open-source offline-first peer-to-peer (P2P) communication application built with React Native CLI, TypeScript, and native Android (Kotlin) modules.

> **Project Vision Statement:**
> "LinkUp aims to provide secure, offline-first communication between nearby devices without depending on centralized Internet-based messaging infrastructure."

Please note that LinkUp is an active open-source project. While core features are implemented, some areas are still under active development and testing. We do not claim that every feature is production-ready, and we encourage contributors to test thoroughly on physical hardware.

---

## Project Vision

LinkUp is built to enable resilient, serverless, device-to-device communication in scenarios where internet connectivity is unavailable, unreliable, or undesirable.

Key functional and architectural goals include:
- **Nearby Device Discovery**: Automatic detection of neighboring devices over Bluetooth and Wi-Fi Direct interfaces.
- **Device-to-Device Communication**: Direct P2P packet exchange without passing through cloud backends or central servers.
- **Friend Requests & Contacts**: Peer identification, contact requests, and local contact management.
- **Trusted Devices**: Cryptographic public key verification and Short Authentication String (SAS) fingerprint matching.
- **Secure Communication**: Authenticated end-to-end encryption (`ECDH` key agreement and `AES-256-GCM` authenticated encryption).
- **Offline Text Messaging**: Real-time direct text messaging with delivery status tracking (`queued`, `sending`, `sent`, `delivered`, `read`).
- **Media & File Sharing**: High-bandwidth direct file transfer engine with 64-bit streaming and SHA-256 integrity verification.
- **Audio Sharing**: Out-of-band voice note and audio clip transfers.
- **Voice Calls**: Native low-latency 16kHz PCM audio streaming (`AudioRecord`/`AudioTrack`) with hardware echo cancellation and noise suppression.
- **Video Calls**: Native low-latency Camera2 video frame capture and P2P streaming with front/rear camera flip.
- **Group Communication**: Multi-peer group profile creation and local group messaging.
- **Local Persistence**: Full on-device message, contact, call log, and session history persistence via SQLite (`react-native-sqlite-storage`) and `AsyncStorage`.
- **Privacy & Security**: Zero cloud data collection, local biometric app protection (`BiometricPrompt`), and preview window blurring.
- **Offline-First Architecture**: Operating completely off-grid over physical radio mediums.

Before modifying core networking or security code, contributors should thoroughly review the project architecture and design documentation.

---

## Current Project Status

LinkUp is under active open-source development.

When working on the repository, please keep the following status considerations in mind:
- **Active Development**: Features are actively evolving. Some advanced networking mechanisms (such as multi-hop store-and-forward mesh relaying and automatic Wi-Fi Direct socket handshakes) are currently under development and testing.
- **Hardware & Permissions Sensitivity**: Nearby P2P communication relies heavily on Android OS radio stacks, hardware capabilities, and runtime permissions (Location, Bluetooth, Wi-Fi Direct, Camera, Microphone).
- **Real-Device Testing**: Behavior on Android emulators often differs significantly from physical hardware. Testing on physical Android devices is strongly recommended.
- **UI vs. Backend Functionality**: Do not assume a networking or call feature is fully operational simply because its React Native screen or UI component exists. Always inspect the underlying native service/transport layer.
- **No Production Mocks**: Never introduce mock or simulated communication data into production execution paths (`RealNearbyTransport.ts`). Mock transports (`MockMessagingTransport.ts`) are strictly restricted to isolated development testing.

---

## Who Can Contribute

We welcome contributions across diverse domains and experience levels:

### Development
- **React Native & TypeScript**: Build UI components, screens, navigation flows, and custom state management hooks.
- **Android Native (Kotlin)**: Enhance native modules for audio engines (`AudioEngineNative.kt`), video capture (`VideoEngineNative.kt`), file streaming (`TransferEngine.kt`), and Nearby Connections (`LinkUpNearbyModule.kt`).
- **P2P Networking**: Optimize nearby transport protocol encoding, frame streaming, connection handshakes, and reconnection resilience.
- **Messaging & Persistence**: Improve message deduplication, database query performance (`LocalDatabaseService.ts`), and local repository management.
- **File Transfer**: Optimize chunked file I/O, transfer pause/resume logic, and Android Foreground Service notifications.
- **Voice & Video Calling**: Refine audio buffer latency, hardware echo suppression, Camera2 pipeline efficiency, and call signaling state machines.
- **Security & Cryptography**: Audit key derivation, session key renewal, replay protection, and biometric authentication security.
- **Performance & Testing**: Write unit tests, integration tests, and optimize memory consumption or database transaction throughput.

### UI/UX Design & Polish
- **Mobile Responsiveness**: Ensure fluid layouts across diverse screen sizes, aspect ratios, and orientations.
- **Animations & Micro-interactions**: Smooth out transitions, radar scanning animations, and call overlay controls.
- **Accessibility**: Improve screen reader labeling, touch target sizes, and high-contrast color visibility.
- **Theme Engine**: Refine Dark, Light, and System theme token consistency across all components.
- **User Flows**: Streamline onboarding, QR pairing, contact management, call controls, and settings screens.

### Documentation
- **Setup & Installation**: Clarify developer environment setup guides and Gradle configuration steps.
- **Architecture & Protocol Docs**: Expand security threat models, transport specifications, and database schema documentation.
- **Troubleshooting & FAQs**: Document common Android permission issues, ADB debugging tips, and build error fixes.
- **Tutorials & Diagrams**: Create clear flowcharts, sequence diagrams, and visual walk-throughs for new contributors.

---

## Before You Start

Before starting work on a contribution, please complete the following steps:

1. **Read the Documentation**:
   - Review [README.md](file:///d:/Users/HP/OneDrive/Desktop/LinkUp/README.md) for project setup, architecture overviews, and feature matrix.
   - Review [docs/SECURITY.md](file:///d:/Users/HP/OneDrive/Desktop/LinkUp/docs/SECURITY.md) for security threat models, cryptographic specifications, and vulnerability handling.
   - Review this `CONTRIBUTING.md` guide completely.
2. **Search Existing Issues & PRs**:
   - Search open and closed GitHub Issues and Pull Requests to ensure your proposed bug fix or feature is not already being addressed.
3. **Claim or Discuss Your Work**:
   - Check if another contributor is already assigned to the issue.
   - Comment on the issue to express your intent to work on it.
4. **Architectural & Security Proposals**:
   - For major architectural modifications, transport protocol changes, or security-sensitive updates, open a GitHub Issue or Discussion to align with maintainers **before** writing code.

> **Important**: Security-sensitive changes must be discussed with maintainers before implementation.

---

## Development Environment

To build and run LinkUp locally, ensure your environment meets the following requirements:

- **Node.js**: Version `>= 22.11.0` (as specified in `package.json` engines).
- **Package Manager**: `npm` (included with Node.js).
- **Java Development Kit (JDK)**: JDK 17 (recommended for React Native 0.86 Android builds).
- **Android Studio & SDK**: Android Studio with SDK Platform API level 34 or higher and Android SDK Build-Tools installed.
- **Environment Variables**:
  - `ANDROID_HOME` configured to your Android SDK directory location.
  - `JAVA_HOME` pointed to JDK 17 installation.
- **Physical Android Device**: Recommended running Android 8.0 (API level 26) or higher with USB Debugging enabled (essential for Bluetooth, Wi-Fi Direct, Camera, and Microphone testing).
- **Version Control**: Git.
- **React Native Tooling**: React Native CLI (uses `@react-native-community/cli` version `20.1.0`).

---

## Getting the Repository

1. **Fork the Repository**: Click the **Fork** button on GitHub to create your personal copy of the codebase.
2. **Clone Your Fork**:
   ```bash
   git clone YOUR_REPOSITORY_URL
   cd LinkUp
   ```
3. **Install Dependencies**:
   ```bash
   npm install
   ```

---

## Running the Project

### 1. Verify TypeScript Compilation
Run the TypeScript compiler to verify that there are no type errors:
```bash
npx tsc --noEmit
```

### 2. Run Linting Checks
Run ESLint to check for code style issues:
```bash
npm run lint
```

### 3. Run Automated Unit & Integration Tests
Execute the Jest test suite:
```bash
npm test
```

### 4. Start the Metro JavaScript Bundler
In a dedicated terminal window, launch Metro:
```bash
npm start
```

### 5. Run the Application on Android
With a physical Android device connected via USB (or an active emulator), run:
```bash
npx react-native run-android
```
*(Alternatively: `npm run android`)*

#### Setting JDK 17 Environment (Windows PowerShell Example):
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17.0.16"
npx react-native run-android
```

### 6. Compiling a Signed Production Release Build
To compile a standalone Android Release APK:

1. Generate the offline JavaScript bundle for Android:
   ```bash
   npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --sourcemap-output android/app/src/main/assets/index.android.bundle.map
   ```
2. Navigate to the `android` directory and compile via Gradle wrapper:
   - **Windows (PowerShell / Command Prompt)**:
     ```cmd
     cd android
     .\gradlew.bat assembleRelease --no-daemon
     ```
   - **Linux / macOS**:
     ```bash
     cd android
     ./gradlew assembleRelease --no-daemon
     ```
3. Output APK Location:
   `android/app/build/outputs/apk/release/app-release.apk`

---

## Repository Structure

The LinkUp codebase is organized logically into React Native TypeScript source code, native Android Kotlin modules, design assets, and documentation:

```
LinkUp/
├── android/                           # Android native Gradle project & Kotlin source
│   ├── app/
│   │   ├── build.gradle               # App-level Gradle build configuration & dependencies
│   │   └── src/main/
│   │       ├── AndroidManifest.xml    # Permissions, foreground services & activity declarations
│   │       └── java/
│   │           ├── com/com.linkup.app/ # Main Application entry & Nearby Connections bridge
│   │           │   ├── MainActivity.kt
│   │           │   ├── MainApplication.kt
│   │           │   └── nearby/        # LinkUpNearbyModule & LinkUpNearbyPackage
│   │           └── com/linkup/        # Native hardware engines & RN module bridges
│   │               ├── auth/          # LinkUpAuthModule (Android BiometricPrompt)
│   │               ├── calls/         # AudioEngineNative, VideoEngineNative, LinkUpCallModule
│   │               ├── notifications/ # LinkUpCallService (Foreground call service)
│   │               ├── qr/            # Native QR image generation helper
│   │               ├── storage/       # Encrypted storage native integration
│   │               └── transfer/      # 64-bit TransferEngine, TransferManager, LinkUpTransferService
├── assets/                            # Application icons, images, and visual assets
├── docs/                              # Project documentation & architecture specifications
│   ├── ARCHITECTURE.md                # System design & layer specifications
│   ├── DESIGN_SYSTEM.md               # UI color tokens, typography & spacing rules
│   ├── FEATURE_MATRIX.md              # Feature status mapping
│   ├── MANUAL_TEST_CHECKLIST.md       # Manual QA testing procedures
│   ├── PRIVACY_DATA_MAP.md            # On-device data handling & privacy map
│   ├── PRODUCTION_AUDIT.md            # Production readiness assessment
│   ├── SECURITY.md                    # Cryptographic threat model & protocol specification
│   ├── SECURITY_MODEL.md              # Security boundaries specification
│   ├── TEST_MATRIX.md                 # Test coverage breakdown
│   ├── THREAT_MODEL.md                # Security attack vectors & defenses
│   └── UX_AUDIT.md                    # UI/UX consistency audit
├── src/                               # Primary React Native TypeScript codebase
│   ├── background/                    # Background event handlers & task execution
│   ├── calls/                         # Voice & video calling screens, overlays, stores & transports
│   │   ├── components/                # CallScreen, VideoCallScreen, IncomingCallModal
│   │   ├── screens/                   # CallHistoryScreen
│   │   ├── services/                  # CallService, CallSignalingService, CallHistoryService
│   │   ├── store/                     # callStore
│   │   └── transport/                 # RealtimeCallTransport
│   ├── components/                    # Reusable UI components (AppButton, AppCard, Icon, Avatar)
│   ├── constants/                     # Application constants & asset keys
│   ├── contacts/                      # Contact management, QR screens, services & models
│   ├── dashboard/                     # HomeScreen and StorageScreen dashboard components
│   ├── media/                         # Media chunking, queuing, and file storage utilities
│   ├── mesh/                          # Multi-hop mesh packet queue, routing table & services
│   ├── models/                        # TypeScript type definitions (Message, User, CallSession)
│   ├── navigation/                    # RootNavigator, MainTabNavigator & route parameters
│   ├── notifications/                 # Local notification managers & channel setup
│   ├── repositories/                  # SQLite & storage repositories (MessageRepository, etc.)
│   ├── screens/                       # Application screens grouped by domain
│   │   ├── about/                     # AboutScreen
│   │   ├── auth/                      # AuthLockScreen, BiometricEnrollmentScreen
│   │   ├── chat/                      # ChatScreen, MediaLinksDocsScreen
│   │   ├── edit-profile/              # EditProfileScreen
│   │   ├── groups/                    # GroupListScreen, CreateGroupScreen, GroupProfileScreen
│   │   ├── home/                      # HomeScreen
│   │   ├── network/                   # LinkUpDiagnosticsScreen (LinkUp Topology Map)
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
│   ├── services/                      # Application core services (Crypto, Identity, Messaging, etc.)
│   ├── storage/                       # Local SQLite database abstractions
│   ├── store/                         # Zustand stores (authStore, messageStore, userStore, etc.)
│   ├── tests/                         # Integration and persistence test suites
│   ├── theme/                         # Color tokens, typography, layout constants & theme engine
│   ├── transfer/                      # Large file transfer screens, services & stores
│   ├── transports/                    # Transport layer (RealNearbyTransport, TransportManager, protocol)
│   └── utils/                         # Helper utilities (formatters, logger, ID generator)
├── __tests__/                         # Root level Jest application test
├── App.tsx                            # Root application entry component
├── app.json                           # App display name and package identifier config
├── babel.config.js                    # Babel transformer configuration
├── index.js                           # React Native registry entry point
├── jest.config.js                     # Jest testing runner configuration
├── metro.config.js                    # Metro JavaScript bundler configuration
├── package.json                       # Dependencies, scripts, and engine specifications
└── tsconfig.json                      # TypeScript compiler rules
```

---

## Understanding the Architecture

LinkUp follows a clean layered architecture designed for local-first execution:

```
┌─────────────────────────────────────────────────────────────┐
│                 React Native UI Layer                       │
│    (Screens, Components, Modals, Theme Engine)              │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│               Zustand State Management                      │
│   (authStore, messageStore, conversationStore, etc.)        │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 Application Services                        │
│   (MessagingService, CryptoService, IdentityService, etc.)  │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               ▼                              ▼
┌──────────────────────────────┐┌─────────────────────────────┐
│    Repositories & Storage    ││   P2P Transport & Native    │
│(MessageRepository, SQLite,   ││(RealNearbyTransport,        │
│ AsyncStorage)                ││ Native Kotlin Modules)      │
└──────────────────────────────┘└─────────────────────────────┘
```

### High-Level Data Flow:
```
Nearby Peer Discovery
       │
       ▼
Physical Transport Connection (Google Nearby / Wi-Fi Direct / Sockets)
       │
       ▼
Public Key & Identity Exchange (HELLO / HELLO_ACK Handshake)
       │
       ▼
Ephemeral Session Key Agreement (ECDH + HKDF)
       │
       ▼
Authenticated Message / File / Call Frame Transmission (AEAD AES-256-GCM)
       │
       ▼
Local Database Persistence (SQLite & Repositories)
       │
       ▼
Reactive UI State Update (Zustand Stores -> React Native Screens)
```

---

## Finding Work

Look for open GitHub Issues tagged with labels matching your interest or experience level:

- `good first issue`: Ideal tasks for beginners or first-time open-source contributors.
- `help wanted`: Issues where community assistance is actively sought.
- `bug`: Confirmed software bugs or defects.
- `enhancement`: New feature requests or improvements.
- `documentation`: Documentation updates, guides, and visual diagrams.
- `UI/UX`: Design, layout, styling, and accessibility polish.
- `android`: Native Kotlin code, Android manifests, or Gradle configuration tasks.
- `networking`: Nearby transport, socket handling, and protocol encoding.
- `messaging`: Text messaging, delivery receipts, and queue management.
- `file-transfer`: Native chunking, resumable transfers, and foreground service progress.
- `voice-call`: Audio capture, PCM streaming, AEC/NS, and speaker routing.
- `video-call`: Camera2 frame capture, PiP preview, and video streaming.
- `security`: Cryptographic checks, identity verification, and local storage hardening.
- `performance`: Memory footprint optimization, battery efficiency, and query tuning.
- `testing`: Unit and integration test coverage additions.

> **Tip for Beginners**: Start by picking issues labeled `good first issue`, `documentation`, `UI/UX`, `testing`, or accessibility tasks to familiarize yourself with the codebase setup.

---

## Creating an Issue

If you discover a bug or wish to suggest an enhancement, please submit a GitHub Issue.

### Required Details for Bug Reports:
- **Clear Title**: Concise summary of the bug.
- **Description**: Detailed explanation of what went wrong.
- **Expected Behavior**: What should have happened.
- **Actual Behavior**: What actually occurred.
- **Steps to Reproduce**: Numbered list of steps to consistently reproduce the issue.
- **Environment & Hardware**:
  - Physical Device model (e.g., Google Pixel 7, Samsung Galaxy S22).
  - Android OS version (e.g., Android 14 / API 34).
  - LinkUp build version or commit hash.
- **Relevant Logs & Screenshots**: ADB logcat output or terminal logs (where applicable).

> **CRITICAL SECURITY REQUIREMENT**:
> **NEVER** upload, paste, or attach private keys, passwords, authentication tokens, keystore files, signing credentials, or personal user data in GitHub issues or public comments.

> **Security Vulnerabilities**:
> If you discover a security vulnerability, **DO NOT** create a public GitHub Issue. Instead, follow the confidential disclosure instructions documented in [docs/SECURITY.md](file:///d:/Users/HP/OneDrive/Desktop/LinkUp/docs/SECURITY.md).

---

## Development Workflow

Follow this standard open-source workflow when submitting contributions:

1. **Fork** the official LinkUp repository.
2. **Clone** your fork locally:
   ```bash
   git clone YOUR_REPOSITORY_URL
   cd LinkUp
   ```
3. **Create a Feature/Fix Branch** off `main`:
   ```bash
   git checkout -b feature/example-feature
   ```
4. **Make Your Changes**: Implement your changes adhering to project coding standards.
5. **Test Your Changes**: Verify TypeScript type safety (`npx tsc --noEmit`), run linter (`npm run lint`), run unit tests (`npm test`), and test on hardware.
6. **Commit Your Changes**: Create clear, descriptive commit messages.
7. **Push to Your Fork**:
   ```bash
   git push origin feature/example-feature
   ```
8. **Open a Pull Request**: Submit your PR against the primary repository `main` branch.

---

## Branch Naming

Use descriptive branch names with appropriate domain prefixes:

- `feature/feature-name` (e.g., `feature/qr-scanner-haptics`)
- `fix/bug-name` (e.g., `fix/message-queue-retry-ordering`)
- `refactor/component-name` (e.g., `refactor/audio-engine-buffers`)
- `docs/documentation-name` (e.g., `docs/android-setup-guide`)
- `test/test-name` (e.g., `test/add-crypto-service-tests`)
- `perf/performance-name` (e.g., `perf/optimize-chat-list-flatlist`)
- `security/security-name` (e.g., `security/harden-keystore-isolation`)

---

## Commit Messages

Write concise, clear commit messages following Conventional Commits formatting:

### Examples:
- `feat: add friend request handling UI`
- `fix: resolve message delivery state receipt update failure`
- `fix: handle camera permission denial gracefully in QR scanner`
- `refactor: improve nearby transport connection retry logic`
- `docs: update Android setup guide for JDK 17`
- `test: add unit tests for message repository local queries`
- `perf: optimize chunked file transfer buffer allocations`

Ensure commit messages accurately describe the changes made in the commit.

---

## Pull Requests

When submitting a Pull Request (PR), provide a thorough explanation in the PR description template:

### Required PR Description Information:
- **Summary of Changes**: What was added, modified, or removed?
- **Rationale**: Why was this change necessary? What problem does it solve?
- **Verification & Testing**:
  - How did you test your changes?
  - What physical devices or OS versions were tested?
- **UI Screenshots / Screen Recordings**: Required for UI modifications (include Before and After comparisons where helpful).
- **Documentation Updates**: Specify if README or `docs/` files were updated.

> **P2P, File Transfer, and Calling PRs**:
> PRs affecting core transport (`RealNearbyTransport.ts`), file streaming (`TransferEngine.kt`), or voice/video calling (`AudioEngineNative.kt`, `VideoEngineNative.kt`) **MUST** include testing results performed across at least **two physical Android devices**.

---

## Pull Request Checklist

Before submitting your PR, verify that all items in this checklist are completed:

- [ ] Code compiles and builds successfully without errors.
- [ ] TypeScript strict type checks pass (`npx tsc --noEmit`).
- [ ] Code linting checks pass (`npm run lint`).
- [ ] Existing application functionality remains unbroken.
- [ ] Relevant unit and integration tests pass (`npm test`).
- [ ] Real-device testing has been completed for P2P/hardware-dependent code.
- [ ] UI changes have been tested across multiple screen sizes and aspect ratios.
- [ ] Dark and Light theme compatibility verified.
- [ ] Error states and exception handling are properly implemented.
- [ ] Loading and empty states are gracefully rendered.
- [ ] Offline-first behavior and disconnected states have been considered.
- [ ] No secrets, passwords, or private key materials are committed.
- [ ] No personal or sensitive test data is committed.
- [ ] Project documentation has been updated where applicable.

---

## Testing

LinkUp's offline-first architecture requires thorough testing across multiple functional areas:

### Key Testing Categories:

1. **Nearby Transport**:
   - Device discovery and beaconing speed.
   - Connection handshakes and session establishment.
   - Disconnect handling when devices move out of range.
   - Automatic reconnection when radio signal is restored.
2. **Friendships & Contacts**:
   - Sending, accepting, rejecting, and canceling friend requests.
   - Blocking contacts and verifying message/call suppression.
3. **P2P Messaging**:
   - Sending and receiving encrypted text messages.
   - Live delivery receipt updates (`queued` -> `sending` -> `sent` -> `delivered` -> `read`).
   - Message deduplication upon retries.
   - Offline message queuing and automatic flush on reconnect.
4. **File & Media Transfers**:
   - Transmitting images, video clips, audio files, and documents.
   - Transfer progress bar accuracy and throughput monitoring (MB/s).
   - Pausing, resuming, and canceling active file transfers.
   - SHA-256 integrity verification upon completion.
5. **Voice & Video Calling**:
   - Outgoing and incoming call notifications and fullscreen overlay banners.
   - Mute/Unmute microphone toggle.
   - Speakerphone vs. earpiece audio routing toggle.
   - Camera flip (front camera to rear camera).
   - Call termination and resource cleanup (microphones, cameras, AudioTracks).

---

## Real Device Testing

P2P communication cannot be adequately validated using a single Android emulator. Real-device testing requires connecting at least two physical Android devices:

```
┌──────────────┐                             ┌──────────────┐
│  Device A    │ ◄─── P2P Radio Link ──────► │  Device B    │
│ (Physical)   │    (Bluetooth / Wi-Fi)      │ (Physical)   │
└──────────────┘                             └──────────────┘
```

### Why Physical Devices Are Essential:
Android emulators have known hardware virtualization limitations and cannot accurately replicate:
- Real-world Bluetooth Low Energy (BLE) and Bluetooth Classic radio discovery.
- Wi-Fi Direct (P2P) group owner negotiation and socket formation.
- Hardware microphone AudioRecord PCM capture and system echo cancellation (`AcousticEchoCanceler`).
- Camera2 API physical sensor initialization and frame rates.
- OS-level battery saver restrictions and background process throttling.
- Network interface transitions (switching between Wi-Fi and Bluetooth).

---

## Security

LinkUp handles sensitive peer identity data and local messages. All security contributions must adhere strictly to the threat model and cryptographic rules documented in [docs/SECURITY.md](file:///d:/Users/HP/OneDrive/Desktop/LinkUp/docs/SECURITY.md).

### Crucial Security Guidelines:
- **Never Commit Secrets**: Never commit private keys, signing keystores (`*.keystore`, `*.jks`), passwords, tokens, API keys, or `.env` credential files.
- **Private Key Isolation**: Private keys managed by `KeyStoreService.ts` must remain isolated in memory and must **never** be logged, sent over packets, or saved in plain text files.
- **Fail-Closed Security**: Decryption or AEAD authentication tag failures must fail closed—discarding unauthenticated payloads without rendering them to the UI.

### Key Security Source Files:
- `src/services/CryptoService.ts`: ECDH key agreement and AES-GCM payload encryption.
- `src/services/SecureMessagingService.ts`: Envelope creation and authentication tag validation.
- `src/services/KeyStoreService.ts`: On-device identity key isolation and Keystore interaction.
- `src/services/IdentityService.ts`: Public key fingerprint derivation.
- `src/services/TrustService.ts`: Out-of-band SAS code computation and verification states.
- `src/services/AuthService.ts`: Biometric app lock authentication.
- `src/transports/RealNearbyTransport.ts`: Production nearby packet transport layer.

> **Reporting Vulnerabilities**: Security issues must be disclosed confidentially per [docs/SECURITY.md](file:///d:/Users/HP/OneDrive/Desktop/LinkUp/docs/SECURITY.md). Do not post security flaws in public GitHub issues.

---

## P2P / Networking Contributions

P2P transport code (`RealNearbyTransport.ts`, `TransportManager.ts`, `protocol.ts`) directly impacts communication reliability.

### Guidelines for Networking Contributors:
- **Understand the Protocol**: Familiarize yourself with LinkUp's packet envelope structure in `src/transports/protocol.ts`.
- **Maintain Backward Compatibility**: Avoid changing wire protocol fields or binary packet formats without project discussion.
- **Test Edge Cases**: Always test network dropouts, device out-of-range scenarios, app backgrounding, and rapid connection toggling.
- **Detailed Logging**: Add descriptive logging using the project logger (`src/utils/logger.ts`) for connection state changes without printing packet payload contents.
- **Strict Transport Separation**: Keep mock development transport logic in `MockMessagingTransport.ts` isolated from real radio transport code in `RealNearbyTransport.ts`.

---

## Messaging Contributions

Messaging components handle message lifecycle, queueing, and local storage:

- **Local Persistence**: Messages must be saved locally via `MessageRepository.ts` and `LocalDatabaseService.ts` before or during transmission.
- **Consistent States**: Update delivery receipts consistently (`queued`, `sending`, `sent`, `delivered`, `read`, `failed`).
- **Deduplication**: Enforce packet message ID checks to prevent duplicate messages from being rendered if packets are re-transmitted.
- **Offline Queue**: Ensure unreachable messages are saved to `P2PMessageQueue.ts` and flushed automatically when `DiscoveryService.ts` reconnects the peer.

---

## File and Media Transfer Contributions

File transfers use LinkUp's 64-bit native Kotlin file engine (`com.linkup.transfer`):

- **Android Storage Permissions**: Work within Android Scoped Storage and MediaStore APIs (`LinkUpFileService.ts`).
- **Chunked File Streaming**: Files are processed in 4 MB chunks via `TransferEngine.kt` to maintain a constant ~8 MB RAM footprint regardless of file size.
- **Checksum Integrity**: Transfers write to temporary `.linkup.part` files and calculate SHA-256 hashes, atomically renaming upon full verification.
- **Resumable Transfers**: Interrupted transfers resume from the last verified chunk offset.
- **Background Foreground Service**: Long-running transfers run under `LinkUpTransferService.kt` with live system notification progress.
- **No Production Mocks**: Never substitute fake media arrays in production file transfer code.

---

## Voice and Video Contributions

Voice and video engines run in native Android Kotlin modules (`android/app/src/main/java/com/linkup/calls/`):

- **Hardware Testing**: Test voice and video calling changes on physical hardware to verify real microphone and camera sensors.
- **Android Runtime Permissions**: Verify `RECORD_AUDIO` and `CAMERA` permissions before initializing call engines (`PermissionService.ts`).
- **Lifecycle Management**: Properly release native `AudioRecord`, `AudioTrack`, and Camera2 resources when calls terminate or when the app is destroyed.
- **Audio Routing**: Handle speakerphone toggle (`AudioManager.setSpeakerphoneOn`) and hardware echo cancellation initialization.
- **Camera Flip**: Handle front (`LENS_FACING_FRONT`) and rear (`LENS_FACING_BACK`) camera flipping gracefully without leaking camera session instances.

---

## UI/UX Contributions

When contributing UI code, adhere to LinkUp's design system:

- **Design System Tokens**: Use pre-defined colors, spacing, radius, and typography tokens from `src/theme/`.
- **Safe-Area Handling**: Wrap screen components with `react-native-safe-area-context` to accommodate device notches, status bars, and home indicators.
- **Theme Compatibility**: Test all screens in both Dark and Light modes (`useSettingsStore`).
- **Accessibility**: Provide meaningful `accessibilityLabel` attributes on interactive touchables and icons.
- **State Handling**: Always implement visual UI indicators for Loading, Empty, and Error states.
- **Icons**: Use existing LinkUp icons (`src/components/common/Icon.tsx`).

---

## Performance

LinkUp runs directly on mobile hardware and must remain performant and resource-efficient:

- **Battery Efficiency**: Avoid frequent polling timers, unthrottled loop execution, or continuous high-power radio scanning when idle.
- **Memory Footprint**: Maintain zero Base64 conversion when passing file streams across the React Native JavaScript bridge.
- **FlatList Optimization**: Use `keyExtractor`, `getItemLayout`, and optimized item rendering for chat lists and transfer queues.
- **Database Indexing**: Optimize SQLite query execution in `LocalDatabaseService.ts` to prevent UI thread blocking.

---

## Documentation Contributions

Improving documentation is one of the most valuable ways to contribute to LinkUp:

- **Area of Focus**: Clarify setup guides, update feature status matrices, fix typos, improve API comments, or add architectural diagrams.
- **Markdown Standards**: Use clean GitHub Flavored Markdown (GFM) formatting.
- **Accuracy**: Ensure all documented commands and file paths reflect the actual codebase structure.

Documentation-only Pull Requests are welcomed and appreciated!

---

## Good First Issues

If you are new to open-source or React Native, look for beginner-friendly tasks:

- Adding missing TypeScript interfaces or JSDoc comments.
- Improving error messages and visual feedback in UI screens.
- Adding loading or empty state illustrations to lists.
- Improving screen accessibility labels.
- Writing unit tests for utility functions or state stores.
- Updating developer documentation and setup tutorials.

> **Note**: Maintainers recommend that beginners gain experience with UI, testing, or documentation before taking on core cryptography or native radio transport tasks.

---

## Code Quality

Maintain high code quality standards across the repository:

- **TypeScript**: Use explicit TypeScript types and interfaces. Avoid using `any`.
- **Naming Conventions**: Use camelCase for variables/functions, PascalCase for React components/TypeScript types, and UPPER_CASE for constants.
- **Modularity**: Keep components and functions small, modular, and focused on a single responsibility.
- **Error Handling**: Use explicit `try/catch` blocks and pass user-friendly error messages.
- **Clean Code**: Remove unused imports, commented-out debug code, or temporary console logs before submitting PRs.

---

## Review Process

When you submit a Pull Request, it will go through the following review steps:

1. **Automated Checks**: TypeScript compilation, linting, and automated unit tests execute.
2. **Maintainer Review**: Project maintainers review code structure, security compliance, design patterns, and hardware implications.
3. **Feedback & Revisions**: Maintainers may request revisions or clarifications. Revisions should be pushed directly to your feature branch.
4. **Hardware Verification**: For transport/native changes, maintainers verify functionality across hardware devices.
5. **Approval & Merge**: Once approved, your Pull Request will be merged into `main`.

Please remember that review feedback is provided to ensure code quality, security, and project stability. We appreciate your patience and collaboration during code review!

---

## Contributor Recognition

We appreciate every contribution! Contributors may be recognized in the repository release notes, README, and project documentation for contributions including:

- Code features and bug fixes
- UI/UX designs and styling improvements
- Software testing and bug reporting
- Documentation and setup guide improvements
- Security research and vulnerability disclosures
- Community assistance and discussion support

---

## Code of Conduct

Please follow the project's Code of Conduct when contributing. Be respectful, inclusive, and constructive in all communication within issues, pull requests, and discussions.

---

## Questions and Community

If you need help or have questions while contributing:

1. Search existing documentation in `README.md` and `docs/`.
2. Search open and closed GitHub Issues and Pull Requests.
3. Open a new issue or discussion thread on GitHub to ask for guidance from maintainers and community members.

---

Thank you for contributing to LinkUp.

**LinkUp — Connect. Communicate. Offline.**
