# LinkUp Privacy & Data Map

## 1. Local Storage Inventory
| Data Category | Key / Location | Sensitivity | Retention Policy | Cloud Transmission |
| :--- | :--- | :--- | :--- | :--- |
| User Profile | `@linkup_user_profile` | Low (Name, Avatar) | Until Reset | 0% (Offline Only) |
| Device Identity | `@linkup_device_identity` | Critical (Public Key, ID) | Permanent | 0% (Offline Only) |
| Identity Keypair | Android Keystore / Memory | Critical (Private Key) | Permanent | 0% (Never Exported) |
| Contacts Database | `@linkup_contacts` | Medium (Peer Public Keys) | Until Deleted | 0% (Offline Only) |
| Message History | `@linkup_messages` | High (AEAD Encrypted Text) | Persistent | 0% (Offline Only) |
| Media Files | `file:///linkup/media/` | High (Photos, Audio) | User Managed | 0% (Offline Only) |
| Activity Logs | `@linkup_activity_log` | Low (Event Timestamps) | Bounded (200 items) | 0% (Offline Only) |
| Event Queue | `@linkup_event_queue` | Low (Deduplication IDs) | Bounded (500 items) | 0% (Offline Only) |

---

## 2. Privacy Controls
- **Discoverability Toggle**: Users can turn off Bluetooth / Wi-Fi Direct discoverability in Settings.
- **Notification Privacy Modes**:
  - `Show Preview`: Full sender and text content displayed in notifications.
  - `Sender Only`: Displays sender name with `"New message"`.
  - `Hide Content`: Displays `"New notification"`.
- **Zero Cloud Backends**: LinkUp operates 100% offline without analytics, telemetry, or external servers.
