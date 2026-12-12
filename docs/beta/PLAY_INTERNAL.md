# Soft Steps — Google Play Internal testing (Android)

App id / applicationId: `com.softsteps.aac`. Prefer **AAB** (Android App Bundle) for Play Console.

## Prerequisites (Daniel)

1. Google Play Console developer account.
2. Soft Steps app created with package name `com.softsteps.aac`.
3. Upload keystore created **locally** (never commit `.jks` / `.keystore` / passwords).
4. Privacy policy HTTPS URL + Data safety answers (`store/privacy/`).
5. Internal testers email list (Play Console → Testing → Internal testing).

## Signing (local secrets only)

1. Create a keystore on your machine (example — run yourself, do not paste passwords into chat):

```bash
keytool -genkey -v -keystore soft-steps-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias soft-steps
```

2. Copy `android/keystore.properties.example` → `android/keystore.properties` (gitignored) and fill paths/passwords.

3. `android/app/build.gradle` reads `keystore.properties` only when the file exists and applies a `release` signing config. Without it, release builds stay unsigned / debug-signed for local experiments.

**Never** commit `keystore.properties`, `*.jks`, or `*.keystore`. CI expects the same values as GitHub Actions secrets (base64 keystore + passwords) that **you** add — see `.github/workflows/beta-release.yml`.

## versionCode scheme

- `versionName` tracks marketing (`1.0.0`).
- `versionCode` is a monotonic integer (`1`, `2`, `3`…).
- Bump with `./scripts/beta/bump-build.sh` before every Play upload.

## Build AAB locally / on Linux CI

```bash
cd soft-steps
git pull
npm ci
./scripts/beta/bump-build.sh
npm run build && npx cap sync android
./scripts/beta/android-bundle.sh          # debug or release if keystore present
```

Output path printed by the script (typically `android/app/build/outputs/bundle/release/app-release.aab`).

## Upload

### Manual (Play Console)

1. Play Console → Soft Steps → Testing → **Internal testing**.
2. Create release → upload AAB → release notes (paste from `docs/beta/RELEASE_NOTES.md`).
3. Add testers → copy opt-in link → install on devices.
4. Smoke-test with `docs/beta/RELEASE_NOTES.md` + real-device run sheet.

### Fastlane supply (optional)

Stub under `android/fastlane/`. Needs a Play **service account JSON** stored outside git:

```bash
cd android
bundle exec fastlane internal   # after Appfile + SUPPLY_JSON_KEY path
```

## Reversible / minimal

- Signing block is inert until `keystore.properties` exists.
- Workflow is manual-trigger only.
- You can ignore fastlane and upload AABs by hand forever.
