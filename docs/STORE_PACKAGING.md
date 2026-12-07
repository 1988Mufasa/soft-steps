# Soft Steps — store packaging (TestFlight / Play Internal)

## App identity
- **Name:** Soft Steps  
- **Short:** Soft Steps  
- **Category:** Education / Kids  
- **Age:** 3–12 (grown-up gated controls)

## Icons & splash
- PWA / web: `public/icons/icon-192.png`, `icon-512.png`, `favicon.svg`  
- Capacitor Android / iOS splash assets under `android/.../splash.png` and `ios/.../Splash.imageset`  
- Theme color `#3661B0`, background `#F7F7F2`

## Privacy URL (in-app)
- Route: `/privacy`  
- Copy covers on-device storage, camera/mic, offline-first, no IAP / no payments, backup files  
- Link also from Grown-ups → Security & privacy

## Permissions checklist (real device)
1. Install via **Add to Home Screen** (or TestFlight / internal APK)  
2. Open from the home icon (not Safari tab)  
3. Tap install banner **Check camera & mic** or add a story photo  
4. Confirm OS prompts; Soft Steps does not upload media to Soft Steps servers  

## Store listing blurbs (draft)
**Subtitle:** Autism AAC communication device  

**Description (short):** Soft Steps is an AAC communication device for autistic and non-verbal kids ages 3–12. Fixed-position Talk board, Mulberry symbols, First–Then, feelings check-in, and calm supports — 100% offline. No learning-games hub, no account, no IAP. Grown-ups unlock setup with a PIN.

**Description (long — AAC / COPPA trust angle):** Soft Steps is built as an AAC device, not a learning app. The Talk board uses fixed motor-planning slots, Fitzgerald Key colors, Mulberry symbols, folders, QuickFires, phrases/scripts, First–Then, body/feelings check-in, and calm tools. Speech is on-device TTS. Soft Steps is 100% offline after install. It does not create child accounts, does not collect payments, does not send AAC usage to the cloud, and does not embed YouTube Kids.

**Keywords:** autism, AAC, non-verbal, communication board, first then, calm, offline AAC, COPPA

## Build notes
- Web PWA: `npm run build`  
- Native shell: Capacitor project already present (`ios/`, `android/`)  
- No payment server / Stripe / in-app purchases  

## TestFlight prep (needs Mac + Apple Developer)
1. On a Mac with Xcode: `npm run build && npx cap sync ios`
2. Open `ios/App/App.xcworkspace` in Xcode
3. Set Team / signing, bump version + build number
4. Product → Archive → Distribute App → App Store Connect
5. In App Store Connect → TestFlight: add internal testers, wait for processing
6. Smoke-test on device: Talk board, Mulberry offline, camera/mic for voice banking, board lock

## Play Internal testing prep
1. `npm run build && npx cap sync android`
2. Open `android/` in Android Studio; set `applicationId` / signing config
3. Build → Generate Signed Bundle / APK (AAB preferred)
4. Play Console → Internal testing track → upload AAB
5. Add testers by email/list; install via Play Store internal link
6. Smoke-test: Talk AAC offline, scan/dwell prefs, print backup, parental gate

## AAC feature checklist for store QA
- [ ] Phrases bar save/speak + Scripts folder
- [ ] Mulberry picker in Edit; symbols render offline
- [ ] Partner path highlight + Model mode
- [ ] Dwell + switch scanning Select
- [ ] Big grid overlay (temporary)
- [ ] Printable board backup
- [ ] Voice banking + session notes (on-device only)
- [ ] Device status chip (battery when supported)


## Mac Terminal (web preview — no cloud ports)

```bash
git clone https://github.com/1988Mufasa/soft-steps.git
cd soft-steps
git checkout cursor/aac-first-home-5418
chmod +x scripts/run-local.sh
./scripts/run-local.sh
```

Healthy boot prints Vite ready + `Local: http://127.0.0.1:5173/`. Open that URL in Safari/Chrome. Leave Terminal open. If it fails, paste the **full** Terminal output.

## Capacitor on Mac (you sign — cloud cannot)

**iOS (Xcode + Apple Developer):**
```bash
npm run mobile:ios
```
Opens `ios/App/App.xcworkspace`. In Xcode: pick your Team, set signing for target **App**, bump Version/Build, Product → Archive → Distribute App → App Store Connect / TestFlight. Smoke-test Talk board offline on a device.

**Android (Android Studio):**
```bash
npm run mobile:android
```
Opens `android/`. Set `applicationId` / signing, Build → Generate Signed Bundle (AAB), upload to Play Console Internal testing. Smoke-test Talk board offline.
