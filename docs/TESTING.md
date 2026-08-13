# LinkUp Comprehensive Testing Matrix

This testing matrix outlines manual QA checklist items, hardware test configurations, and edge case test scenarios for validating LinkUp across devices and functional areas.

---

## 1. P2P Messaging Test Matrix

| Test Scenario | Test Steps | Expected Outcome | Pass/Fail |
|---|---|---|---|
| **Text Messaging** | Send 1-to-1 encrypted text message to connected peer. | Message displays instantly in chat window on both devices. | [ ] |
| **Delivery Receipts** | Observe status icon on sent message bubble. | State updates sequentially: `queued` ➔ `sending` ➔ `sent` ➔ `delivered` ➔ `read`. | [ ] |
| **Message Deduplication** | Simulate duplicate packet delivery over transport. | Receiving device filters duplicate packet ID; zero duplicate messages in database. | [ ] |
| **Offline Queue** | Send message to disconnected/out-of-range peer. | Message status shows `queued`; saved to `P2PMessageQueue.ts` / SQLite database. | [ ] |
| **Reconnection Auto-Flush**| Bring peer back within radio range. | Connection restores; queued messages flush and deliver automatically. | [ ] |
| **In-Chat Search** | Enter query in search bar on ChatScreen. | Search results filter correctly by text query and date range. | [ ] |

---

## 2. Media & File Transfer Matrix

| Test Scenario | Test Steps | Expected Outcome | Pass/Fail |
|---|---|---|---|
| **Image Attachment** | Pick image from gallery and send via chat. | Image transfers via native engine, renders preview card in bubble. | [ ] |
| **Video Clip Transfer** | Send MP4 video file to peer. | Video transfers, saves to disk, plays cleanly in media viewer. | [ ] |
| **Voice Note Transfer** | Record audio note and send to peer. | Voice note transfers, audio playback control operates correctly. | [ ] |
| **Document Transfer** | Transfer PDF or document file. | Document transfers with original filename and size preserved. | [ ] |
| **Large File Transfer** | Transfer file > 500 MB (up to 20 GB target). | 4 MB native Kotlin streaming engine operates without RAM spikes or bridge lag. | [ ] |
| **Resumable Transfer** | Interrupt transfer at 50% and reconnect. | Transfer resumes from last verified chunk offset without re-downloading. | [ ] |
| **SHA-256 Verification** | Modify byte in transit or complete file. | Cryptographic checksum match verified before `.part` file is renamed. | [ ] |

---

## 3. Real-Time Voice & Video Calling Matrix

| Test Scenario | Test Steps | Expected Outcome | Pass/Fail |
|---|---|---|---|
| **Voice Call Outgoing/Incoming** | Initiate voice call from Device A to Device B. | Device B triggers fullscreen incoming call notification; audio streams on accept. | [ ] |
| **Microphone Permission Check** | Launch call with `RECORD_AUDIO` permission revoked. | App prompts for permission check gracefully; call cancels if denied. | [ ] |
| **Hardware Echo Cancellation** | Speak into Device A microphone near Device B. | Hardware AEC (`AudioEngineNative.kt`) suppresses echo feedback. | [ ] |
| **Mute/Unmute Mic** | Toggle mute button during active call. | Audio stream suppresses when muted; resumes when unmuted. | [ ] |
| **Speaker / Earpiece Toggle** | Toggle speaker button during active call. | Audio routing switches dynamically between speakerphone and earpiece. | [ ] |
| **Video Call Camera Capture** | Initiate video call from Device A to Device B. | Camera2 video pipeline renders remote video feed and PiP local preview. | [ ] |
| **Front/Rear Camera Flip** | Tap camera flip button during active video call. | Camera switches seamlessly between `LENS_FACING_FRONT` and `BACK`. | [ ] |
| **Call Termination & Cleanup**| Tap End Call on either device. | Call session terminates cleanly; microphones, cameras, and AudioTracks release. | [ ] |

---

## 4. Nearby P2P Radio Matrix

| Test Scenario | Test Steps | Expected Outcome | Pass/Fail |
|---|---|---|---|
| **Nearby Discovery** | Open LinkUp Radar on two nearby devices. | Peer device appears in discovery list within 5–15 seconds. | [ ] |
| **P2P Connection** | Initiate peer connection request. | Handshake packet (`HELLO` / `HELLO_ACK`) completes; ECDH session key derived. | [ ] |
| **Graceful Disconnect** | Disable Bluetooth/Wi-Fi on one device. | Connection state updates to `DISCONNECTED`; peer store reflects offline state. | [ ] |
| **Peer Re-Discovery** | Re-enable wireless radios. | Devices re-discover each other automatically. | [ ] |
| **Peer Unavailable** | Attempt connection to unresponsive node. | Request times out gracefully with user notification after timeout threshold. | [ ] |

---

## 5. Social & Group Feature Matrix

| Test Scenario | Test Steps | Expected Outcome | Pass/Fail |
|---|---|---|---|
| **Friend Request** | Send friend request to discovered peer. | Friend request notification arrives; pending status updates. | [ ] |
| **Accept Request** | Accept pending friend request. | Contact added to trusted list; trust badge updates. | [ ] |
| **Reject Request** | Reject incoming friend request. | Request removed; contact remains unverified. | [ ] |
| **Block Contact** | Block contact via Profile or Settings. | Contact added to Blocked Users list; messages and call attempts suppressed. | [ ] |
| **Unblock Contact** | Unblock contact from `BlockedUsersScreen.tsx`. | Contact restored; normal messaging restored. | [ ] |
| **Group Creation** | Create group with name, description, and members. | Group created locally; group chat timeline initialized. | [ ] |
| **Group Messaging** | Broadcast message to group members. | Group message propagates to online group peers. | [ ] |

---

## 6. UI / UX & Device Form Factor Matrix

| Device Form Factor | Orientation | Theme | Screen / Area Tested | Pass/Fail |
|---|---|---|---|---|
| **Small Phone (e.g. 4.7" - 5.0")** | Portrait | Light Mode | HomeScreen, ChatScreen, Radar | [ ] |
| **Medium Phone (e.g. 6.1" - 6.4")** | Portrait | Dark Mode | ChatScreen, CallScreen, QR Scan | [ ] |
| **Large Phone / Phablet (6.7"+)** | Portrait | Dark Mode | TransfersScreen, Settings, Groups | [ ] |
| **Landscape Orientation** | Landscape | Light/Dark | VideoCallScreen, Media Grid | [ ] |
| **System Theme Transition** | Dynamic | System Auto | Theme engine updates colors without restart | [ ] |
