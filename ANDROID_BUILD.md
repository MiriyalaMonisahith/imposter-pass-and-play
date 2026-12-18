# Building the Offline Android APK (No Manual Signing Setup Needed)

This Android project (`android/`) wraps the 100% offline **Imposter** Pass & Play game using Capacitor with strict security hardening:

- **Zero Permissions:** `AndroidManifest.xml` requests no permissions at all (not even `INTERNET`), so Android OS prevents any network access.
- **No Manual Keystore Setup Required:** Release builds automatically fall back to Android's built-in local key in Android Studio, and the GitHub Actions workflow auto-generates a temporary v2/v3 certificate if no secrets are configured. (Android OS still requires a certificate on every installable APK, so this handles it automatically without asking you for keystores or passwords.)
- **Hardened Manifest:** `android:allowBackup="false"`, `android:dataExtractionRules` blocking cloud/device backups, `android:usesCleartextTraffic="false"`, and `network_security_config.xml` blocking cleartext HTTP.
- **Release Optimization:** `debuggable false`, `minifyEnabled true`, and `shrinkResources true` enabled for release builds.

## Option A: Build Directly in Android Studio (Zero Setup)

1. Open the **`android/`** folder inside **Android Studio** (`File -> Open -> select the android folder`).
2. Wait for Gradle Sync to finish.
3. In the bottom-left **Build Variants** panel, switch `app` to **`release`** (optional; `debug` also works, `release` enables R8 obfuscation).
4. Click **`Build -> Build App Bundle(s) / APK(s) -> Build APK(s)`**.
5. Android Studio creates your installable APK at `android/app/build/outputs/apk/release/app-release.apk` with no keystore prompts.

## Option B: Zero-Secret GitHub Releases Build

Push any version tag (`git tag v1.0.0 && git push origin v1.0.0`) and `.github/workflows/release-apk.yml` automatically builds, signs, verifies, computes `sha256sum`, and attaches the `.apk` + `.sha256` to GitHub Releases.

## Updating the APK After Code Changes

Run:

```bash
npm run mobile:sync
```

Then rebuild the APK in Android Studio.
