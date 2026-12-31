# Soft Steps — TestFlight beta (iOS)

Cloud / Linux agents **cannot** archive or upload to App Store Connect. This doc + scripts prepare everything the Mac needs. App id: `com.softsteps.aac`.

## Prerequisites (Daniel)

1. Apple Developer Program membership (paid team).
2. App Store Connect app record for Soft Steps (`com.softsteps.aac`).
3. Full **Xcode.app** (not Command Line Tools only) on a Mac.
4. Signing: Team selected on target **App**; automatic or manual provisioning.
5. Hosted privacy policy HTTPS URL + support URL (from `store/privacy/` + `store/support/`).
6. Tester emails for **Internal** (App Store Connect users) and later **External** (up to public beta after Beta App Review).

## Export compliance (AES-GCM backups)

Grown-up backups use **AES-GCM** with a passphrase-derived key for a local `.softsteps-backup` file, and AES-GCM with a Keychain-held key for sensitive data stored on the device. Soft Steps does **not** implement custom network encryption beyond HTTPS for ordinary web loads, and does not ship a Soft Steps crypto service.

- `Info.plist` sets `ITSAppUsesNonExemptEncryption` = **false** (uses only encryption that qualifies for the standard US export **exemption** for local data protection / mass-market crypto — confirm with your counsel if unsure).
- In App Store Connect, answer export compliance consistently with that flag when prompted on the build.
- Document for reviewers: encryption is for **on-device data and backup files**, not a proprietary communications protocol.

## Internal vs external testers

| Track | Who | Gate |
|-------|-----|------|
| **Internal** | People with App Store Connect access (Admin/App Manager/Developer/Marketing) | Processing only — no Beta App Review |
| **External** | Email invites / public link | First build needs **Beta App Review**; then groups can install |

Start with Internal. Add External after smoke-testing Internal on a real iPad/iPhone.

## Mac: build + upload (preferred script)

```bash
cd soft-steps
git pull
npm ci
./scripts/beta/bump-build.sh          # every new upload
npm run build && npx cap sync ios
./scripts/beta/ios-archive-upload.sh  # needs Xcode + notary/ASC auth
```

`ios-archive-upload.sh` runs `xcodebuild archive` then `xcodebuild -exportArchive` using `ios/ExportOptions.plist` (app-store / TestFlight). Upload uses the exported `.ipa` via `xcrun altool` / `notary`-style ASC API — see script comments for `APP_STORE_CONNECT_API_KEY_*` env vars (never commit keys).

### Manual Xcode path

1. `npm run build && npx cap sync ios`
2. Open `ios/App/App.xcodeproj` (Capacitor SPM — no separate workspace required).
3. Target **App** → Signing & Capabilities → Team.
4. Confirm Bundle ID `com.softsteps.aac`, Version `1.0.0`, Build bumped.
5. Product → Destination → Any iOS Device → **Archive**.
6. Organizer → Distribute App → App Store Connect → Upload.
7. App Store Connect → TestFlight → wait for processing → Internal Testing → add testers → paste `docs/beta/WHAT_TO_TEST.md`.

## Fastlane (optional)

Stub under `ios/fastlane/`. On a Mac with fastlane installed:

```bash
cd ios
bundle exec fastlane beta   # after filling Appfile + ASC API key env
```

Requires secrets Daniel adds locally or as CI secrets — see `.github/workflows/beta-release.yml`.

## Reversible / minimal

- No secrets in git.
- Workflow is `workflow_dispatch` only (never on push).
- Delete `ios/fastlane/` / scripts later if you prefer pure Xcode Organizer.
