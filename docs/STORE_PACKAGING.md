# Soft Steps — store packaging (TestFlight / Play Internal)

**Submission pack (icons, splash, screenshots, listing copy, privacy/COPPA answers, Daniel-only checklist):** see [`store/`](../store/README.md).

## App identity
- **Name:** Soft Steps  
- **Short:** Soft Steps  
- **Bundle / application id:** `com.softsteps.aac`  
- **Orientation:** landscape-only (Android `sensorLandscape`, iOS landscape Left/Right, PWA `orientation: landscape`)  
- **Category:** Education / Kids  
- **Age:** 3–18 children + adult AAC profiles (grown-up gated controls)

## Beta testing
- TestFlight / Play Internal pack: [`docs/beta/README.md`](./beta/README.md)  
- Tester notes: [`docs/beta/RELEASE_NOTES.md`](./beta/RELEASE_NOTES.md)

## Device QA
- Tablet script: [`docs/DEVICE_TEST_CHECKLIST.md`](./DEVICE_TEST_CHECKLIST.md)

## Icons & splash
- PWA / web: `public/icons/icon-192.png`, `icon-512.png`, `favicon.svg`  
- Capacitor Android / iOS splash assets under `android/.../splash.png` and `ios/.../Splash.imageset`  
- Theme color `#3661B0`, background `#F7F7F2`

## Privacy URL (in-app)
- Route: `/privacy`  
- Copy covers on-device storage, camera/mic, offline-first, one-time $9.99 USD paid download (no IAP / no subscriptions / no in-app payments), backup files  
- Pricing canon: [`docs/PRICING.md`](./PRICING.md) — Daniel sets live $9.99 in App Store Connect / Play Console
- Link also from Grown-ups → Security & privacy

## Permissions checklist (real device)
1. Install via **Add to Home Screen** (or TestFlight / internal APK)  
2. Open from the home icon (not Safari tab)  
3. Tap install banner **Check camera & mic** or add a story photo / voice-bank clip  
4. Confirm OS prompts; Soft Steps does not upload media to Soft Steps servers  

## Store listing blurbs (draft)
**Subtitle:** Autism AAC communication device  

**Description (short):** Soft Steps is an AAC communication device for autistic and non-verbal kids (ages 3–18) and adults who use AAC. Fixed-position Talk board, Mulberry symbols, First–Then, feelings check-in, and calm supports — offline-first after install. One-time $9.99 USD. No learning-games hub, no account, no IAP, no subscriptions. Grown-ups unlock setup with a math gate / PIN.

**Description (long — AAC / COPPA trust angle):** Soft Steps is built as an AAC device, not a learning app. The Talk board uses fixed motor-planning slots, Fitzgerald Key colors, Mulberry symbols, folders, QuickFires, phrases/scripts, First–Then, body/feelings check-in, and calm tools. Speech is on-device TTS (or grown-up voice-bank clips). Soft Steps is offline-first after install — the Talk board works without network; optional grown-up tools may use OS services (camera, mic, coarse location) only when enabled. It does not create child accounts, does not sell subscriptions or in-app purchases, does not collect payments inside the app, does not send AAC usage to the cloud, and does not embed YouTube Kids. Soft Steps is a one-time $9.99 (USD) paid download (live price set in store consoles).

**Keywords:** autism, AAC, non-verbal, communication board, first then, calm, offline AAC, COPPA

## Build notes (this environment)
- Web PWA: `npm run build`  
- Native shells: Capacitor **8.x** (`ios/`, `android/`) — Cap 9 tracked as a planned upgrade, not in this pilot stream
- **`npx cap sync` has been run** after the latest web build — Android + iOS public assets updated  
- No payment server / Stripe / in-app purchases (paid download only — $9.99 USD one-time; see `docs/PRICING.md`)  
- **Apple / Google developer credentials are not required in the cloud VM** — Daniel signs and uploads on a Mac

## TestFlight prep (needs Mac + Apple Developer — Daniel)
Cloud agents cannot open Xcode or upload to App Store Connect. On your Mac:

```bash
cd soft-steps
git pull
npm install
npm run build && npx cap sync ios
# or: npm run mobile:ios
```

1. Open `ios/App/App.xcodeproj` in Xcode (Capacitor SPM packages live under `ios/App/CapApp-SPM`; there is no separate `App.xcworkspace`).  
2. Select target **App** → Signing & Capabilities → Team (your Apple Developer team).  
3. Confirm Bundle Identifier `com.softsteps.aac`. Bump **Version** + **Build**.  
4. Product → Destination → Any iOS Device → **Archive**.  
5. Organizer → Distribute App → App Store Connect → Upload.  
6. App Store Connect → TestFlight → wait for processing → add internal testers.  
7. Smoke-test on device: Talk board landscape, voice banking mic, Find strip, switch scanning, board+progress import, offline after airplane mode.

## Play Internal testing prep (needs Android Studio — Daniel)

```bash
cd soft-steps
npm run build && npx cap sync android
# or: npm run mobile:android
```

1. Open `android/` in Android Studio.  
2. Confirm `applicationId` / namespace `com.softsteps.aac`. Configure signing (upload keystore — local only).  
3. Build → Generate Signed Bundle / APK (**AAB** preferred).  
4. Play Console → Testing → Internal testing → create release → upload AAB.  
5. Add testers by email/list; install via the internal Play link.  
6. Smoke-test: Talk AAC offline, dwell/scan prefs, voice bank, board+progress JSON, parental gate.

## AAC feature checklist for store QA
- [ ] Core 4×4 slots never rearrange; landscape board fits without page scroll  
- [ ] Voice banking (core + optional fringe); Speak/tap prefers banked clip  
- [ ] Find / recent strip adds to sentence without leaving Core  
- [ ] Message history (profile-keyed) + clear / pause  
- [ ] Switch scanning: linear + row→column; Access docs; Space/Enter/Select  
- [ ] One-tap board + progress JSON export/import (Admin / Grown-ups)  
- [ ] Phrases / scripts / Mulberry offline  
- [ ] Partner path + Model mode  
- [ ] Dwell + touch-exit + edge dead zone  
- [ ] Printable / encrypted full backup still available  

## Mac Terminal (web preview — no cloud ports)

```bash
git clone https://github.com/1988Mufasa/soft-steps.git
cd soft-steps
git checkout main   # or the feature branch under review
chmod +x scripts/run-local.sh
./scripts/run-local.sh
```

Healthy boot prints Vite ready + `Local: http://127.0.0.1:5173/`. Open that URL in Safari/Chrome. Leave Terminal open. If it fails, paste the **full** Terminal output.

## Capacitor on Mac (you sign — cloud cannot)

**iOS (Xcode + Apple Developer):**
```bash
npm run mobile:ios
```
Opens `ios/App/App.xcodeproj`. In Xcode: pick your Team, set signing for target **App**, bump Version/Build, Product → Archive → Distribute App → App Store Connect / TestFlight. Smoke-test Talk board offline on a device.

**Android (Android Studio):**
```bash
npm run mobile:android
```
Opens `android/`. Set `applicationId` / signing, Build → Generate Signed Bundle (AAB), upload to Play Console Internal testing. Smoke-test Talk board offline.
