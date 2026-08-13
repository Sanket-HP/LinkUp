# LinkUp Release Process & Maintainer Checklist

This document outlines the step-by-step process for maintainers preparing, building, and publishing official open-source releases of LinkUp.

> **Note**: Maintainers must verify all CI checks and physical device tests before tagging a production release.

---

## 📋 Release Checklist

### Step 1: Verify CI Status
- Check GitHub Actions workflows (`LinkUp CI`, `Android Build Workflow`, `Security Audit`) to confirm all automated checks pass cleanly on `main`.

### Step 2: Run Local Test Suite
Verify local TypeScript compilation, linting, and unit tests:
```bash
npx tsc --noEmit
npm run lint
npm test
```

### Step 3: Compile Signed Release APK
1. Bundle offline JavaScript assets for Android:
   ```bash
   npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --sourcemap-output android/app/src/main/assets/index.android.bundle.map
   ```
2. Build signed Android Release APK:
   - **Windows**:
     ```cmd
     cd android
     .\gradlew.bat assembleRelease --no-daemon
     ```
   - **Linux / macOS**:
     ```bash
     cd android
     ./gradlew assembleRelease --no-daemon
     ```
3. Verify release binary generated at:
   `android/app/build/outputs/apk/release/app-release.apk`

### Step 4: Test Binary on Physical Hardware
- Install the release APK on at least two physical Android devices.
- Perform sanity checks for peer discovery, encrypted text messaging, 64-bit file transfer, voice call, and video call functionality per `docs/TESTING.md`.

### Step 5: Update CHANGELOG.md
- Move items under `## [Unreleased]` in `CHANGELOG.md` to a new version header (e.g. `## [1.0.0] - 2026-08-15`).
- Ensure all major additions, fixes, and security improvements are documented.

### Step 6: Update Version Numbers
Update the project version number in:
- `package.json` (`"version": "1.0.0"`)
- `android/app/build.gradle` (`versionName "1.0.0"`, increment `versionCode`)

### Step 7: Create Git Commit and Release Tag
```bash
git add package.json android/app/build.gradle CHANGELOG.md
git commit -m "chore(release): bump version to 1.0.0"
git tag -a v1.0.0 -m "LinkUp Version 1.0.0 Release"
git push origin main --tags
```

### Step 8: Create GitHub Release
1. Navigate to the GitHub repository **Releases** section.
2. Draft a new release for tag `v1.0.0`.
3. Set Title to `LinkUp v1.0.0`.
4. Copy the release section notes from `CHANGELOG.md`.

### Step 9: Attach Release Artifacts
- Attach `app-release.apk` to the GitHub Release.

### Step 10: Publish Release Notes
- Click **Publish release** to make the release available to the community.
