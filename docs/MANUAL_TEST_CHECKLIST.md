# LinkUp Manual Verification Checklist

Use this checklist for physical dual-device manual testing (Phone A & Phone B).

- [ ] **1. Identity Initialization & Profile**
  - Launch LinkUp -> verify local profile name, avatar, and 16-character public key fingerprint (`A7C4-91D2-38F1-72AB`).

- [ ] **2. QR Code Pairing & Identity Audit**
  - Phone A opens "My QR" -> Phone B opens "Scan QR" -> scan code -> verify out-of-band fingerprint match.

- [ ] **3. Nearby Peer Discovery**
  - Enable Bluetooth & Wi-Fi Direct on both phones -> verify Phone B appears in Phone A's "Discovered Nearby Devices" list.

- [ ] **4. End-to-End Encrypted Messaging**
  - Send message from Phone A to Phone B -> verify delivery status transitions: `sending` -> `sent` -> `delivered` -> `read`.

- [ ] **5. Offline Messaging & Reconnection**
  - Move Phone B out of range -> Phone A sends message -> verify message is queued offline -> move Phone B back into range -> verify automatic delivery.

- [ ] **6. Multi-Hop Mesh Routing**
  - Position Phone B between Phone A and Phone C -> Phone A sends message to Phone C -> verify message arrives via Phone B relay.

- [ ] **7. Photo & File Transfer**
  - Send photo from Phone A -> verify progress percentage -> tap image upon transfer completion -> verify clear resolution.

- [ ] **8. Real-Time Voice Calling**
  - Initiate voice call from Phone A -> accept on Phone B -> toggle mute / speaker -> end call -> verify audio resources released cleanly.

- [ ] **9. Real-Time Video Calling**
  - Initiate video call from Phone A -> accept on Phone B -> verify live camera stream -> switch front/rear camera -> end call.

- [ ] **10. Background Notifications & App Restart**
  - Background LinkUp on Phone B -> send message from Phone A -> verify native Android notification banner -> tap notification -> opens correct chat.
