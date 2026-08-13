## Description

<!-- Provide a clear, concise summary of the changes introduced in this Pull Request. -->

## Related Issue

<!-- Link the GitHub issue fixed or addressed by this PR (e.g., Fixes #123, Closes #456). -->

## Type of Change

- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Enhancement (improves existing functionality)
- [ ] Documentation update
- [ ] Performance optimization
- [ ] Security fix / hardening
- [ ] Code refactoring
- [ ] UI/UX improvement
- [ ] Testing additions / improvements

## What Changed

<!-- Detail the technical changes made in this PR (file additions, function updates, schema changes). -->

## Testing

<!-- Describe the verification performed on this PR. -->

- **Device Tested**: <!-- e.g., Google Pixel 7 / Samsung Galaxy S22 / Emulator -->
- **Android Version**: <!-- e.g., Android 14 (API 34) -->
- **Build Result**: <!-- e.g., Gradle assembleDebug successful -->
- **Tests Performed**: <!-- e.g., npm test, npx tsc --noEmit -->

## Screenshots / Videos

<!-- Required for UI/UX changes. Please attach screenshots or video recordings showing before/after state. -->

## P2P Testing

<!-- Required for P2P transport, file transfer, messaging, or calling changes. -->

- [ ] **Device A Tested**: <!-- Model / OS version -->
- [ ] **Device B Tested**: <!-- Model / OS version -->
- [ ] **Same LAN / Wi-Fi Direct Tested**: <!-- Yes / N/A -->
- [ ] **Offline Test (No Internet)**: <!-- Verified offline transport works -->
- [ ] **Reconnection Test**: <!-- Verified connection restores after disconnection -->

## Security Considerations

<!-- Note any security-sensitive changes, key management modifications, or protocol adjustments. -->

## Checklist

- [ ] Existing functionality is preserved and unbroken.
- [ ] TypeScript checks pass cleanly (`npx tsc --noEmit`).
- [ ] Linting checks pass (`npm run lint`).
- [ ] Unit and integration tests pass (`npm test`).
- [ ] Android build succeeds (`npx react-native run-android` / `./gradlew assembleDebug`).
- [ ] No secrets, API keys, keystores, or private keys committed.
- [ ] Documentation updated where required.
- [ ] UI changes tested on multiple screen sizes and aspect ratios.
