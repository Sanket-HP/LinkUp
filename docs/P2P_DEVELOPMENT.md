# LinkUp Physical P2P Testing & Development Guide

This guide explains how to test LinkUp's serverless, offline-first peer-to-peer (P2P) features between two physical Android devices.

> **CRITICAL REQUIREMENT**:
> LinkUp operates **without centralized cloud servers or internet connections**. Do NOT assume internet, WebSocket, Firebase, or external API functionality exists during P2P testing.

---

## 📱 Hardware Setup Requirements

Testing P2P communication requires **two physical Android devices**:

```text
┌────────────────────────────────┐                             ┌────────────────────────────────┐
│           Device A             │ ◄─── Physical Radio Link ──►│           Device B             │
│  (Physical Android Device 1)   │      (Bluetooth / Wi-Fi)    │  (Physical Android Device 2)   │
└────────────────────────────────┘                             └────────────────────────────────┘
```

### Hardware Prerequisites:
- **Device A & Device B**: Physical Android hardware running Android 8.0 (API level 26) or higher.
- **Enabled Radios**: Bluetooth and Wi-Fi enabled on both devices.
- **Location Services**: Location / GPS toggled ON (required by Android OS for Bluetooth LE and Wi-Fi Direct peer scanning).
- **USB Debugging**: USB Debugging enabled on both devices for ADB logging.

---

## 🛠️ Step-by-Step Testing Procedure

### Step 1: Install Debug APKs on Both Devices
1. Connect Device A via USB and install LinkUp:
   ```bash
   npx react-native run-android
   ```
2. Connect Device B via USB and install LinkUp:
   ```bash
   npx react-native run-android
   ```

### Step 2: Grant Runtime Permissions
On both Device A and Device B, launch LinkUp and grant all requested runtime permissions:
- Nearby Devices / Bluetooth
- Location
- Camera & Microphone (required for QR scanning, voice calls, and video calls)
- Notification permissions

---

## 📋 Comprehensive P2P Feature Verification Checklist

Complete the following test sequences across **Device A** and **Device B**:

### 1. Peer Discovery & Radar
- [ ] Open **LinkUp Radar** (`LinkUpRadarScreen.tsx`) on Device A and Device B.
- [ ] Verify Device B appears on Device A's radar sweep with signal strength indicator.
- [ ] Verify Device A appears on Device B's radar sweep.

### 2. QR Code Pairing & Identity Verification
- [ ] Open **My QR Code** on Device A.
- [ ] Open **Scan QR Code** on Device B (pass single-prompt biometric check if enabled).
- [ ] Scan Device A's QR code using Device B's camera.
- [ ] Verify public fingerprint match badge (e.g. `A7C4-91D2-38F1-72AB`).

### 3. Friend Request & Connection
- [ ] Send a **Friend Request** from Device A to Device B.
- [ ] Verify incoming friend request notification banner on Device B.
- [ ] Tap **Accept** on Device B.
- [ ] Verify contact status transitions to `TRUSTED` / `VERIFIED` on both devices.

### 4. Encrypted Text Messaging & Delivery Receipts
- [ ] Open direct chat between Device A and Device B.
- [ ] Send text message from Device A.
- [ ] Observe real-time message status transitions: `queued` ➔ `sending` ➔ `sent` ➔ `delivered` ➔ `read`.
- [ ] Verify 12-hour timestamp formatting (`10:42 AM`) and date headers (`TODAY`).

### 5. Reconnection & Offline Message Queue Test
- [ ] Disable Bluetooth and Wi-Fi on Device B (simulating peer moving out of radio range).
- [ ] Send 2 text messages from Device A to Device B.
- [ ] Verify messages enter `queued` state in `PendingMessagesScreen.tsx`.
- [ ] Re-enable Bluetooth and Wi-Fi on Device B.
- [ ] Verify automatic reconnection and queue flushing—messages deliver automatically to Device B.

### 6. Media & Large File Transfer
- [ ] Select an image or document file on Device A and tap **Send File**.
- [ ] Verify live progress bar, throughput (MB/s), and notification in Android system tray.
- [ ] Verify SHA-256 integrity check completion on Device B.
- [ ] Verify file opens correctly on Device B without corruption.

### 7. Real-Time Voice Calling
- [ ] Initiate a **Voice Call** from Device A to Device B.
- [ ] Verify fullscreen incoming call banner on Device B.
- [ ] Accept call on Device B.
- [ ] Verify bi-directional clear 16kHz PCM audio stream between microphones and speakers.
- [ ] Test Mute/Unmute and Speakerphone toggles.
- [ ] Terminate call from Device A and verify clean resource teardown on both devices.

### 8. Real-Time Video Calling
- [ ] Initiate a **Video Call** from Device A to Device B.
- [ ] Accept call on Device B.
- [ ] Verify live Camera2 video feeds on both devices and PiP local preview.
- [ ] Test front/rear camera flip toggle.
- [ ] Terminate call and check Call History log (`CallHistoryScreen.tsx`).

---

## 🔍 Log Monitoring & ADB Debugging

To monitor transport events during physical testing, run ADB logcat filtered by LinkUp tags:

```bash
# Monitor ADB logs for nearby transport and security events
adb logcat -s LinkUpNearby:V RealNearbyTransport:V LinkUpSecurity:V LinkUpCall:V
```
