# Soft Steps — submission checklist (Daniel only)

Cloud / agent prep in this repo is done under `store/`. These items need **Daniel’s Mac, developer accounts, and signing**. Do not ask the cloud agent to complete them.

## Accounts & legal
- [ ] Apple Developer Program membership active (team selected in Xcode)  
- [ ] Google Play Console developer account active  
- [ ] Final support email chosen; replace placeholder in `store/support/support-page.md` and host the page  
- [ ] Host privacy policy HTML (from `store/privacy/privacy-policy.md`) at a stable HTTPS URL  
- [ ] Confirm Mulberry attribution remains in-app + store description  

## Signing & identifiers
- [ ] Bundle / application id stays `com.softsteps.aac`  
- [ ] Xcode → Signing & Capabilities → Team + unique Bundle ID  
- [ ] Create / secure Android upload keystore (local only; never commit)  
- [ ] Bump marketing **Version** + **Build** / `versionCode` for the release  

## Icons & splash into native projects
- [ ] Review generated assets in `store/icons` and `store/splash`  
- [ ] On Mac: copy masters to `resources/` if needed, run `npm run icons` / `npx @capacitor/assets generate`, then `npx cap sync`  
- [ ] Confirm App Store 1024 icon has no alpha if Apple rejects transparency (use `icon-1024-opaque.png`)  

## Screenshots
- [ ] Review `store/screenshots/*.png` (Talk board landscape phone + tablet)  
- [ ] Optionally re-capture on real devices / Simulator for exact store device classes  
- [ ] Upload required phone + tablet screenshots in App Store Connect and Play Console  

## Listing copy
- [ ] Paste Apple copy from `store/listing/apple-app-store.md`  
- [ ] Paste Play copy from `store/listing/google-play.md`  
- [ ] **Pricing:** App Store Connect → set Soft Steps to **one-time $9.99 USD** (paid app; no IAP products) — see `docs/PRICING.md`  
- [ ] **Pricing:** Play Console → set Soft Steps default price to **one-time $9.99 USD** (paid app; no in-app products / subscriptions)  
- [ ] Complete Apple age rating using answers in that file  
- [ ] Complete Play IARC / Data Safety using `store/privacy/data-safety-google-play.md`  
- [ ] Complete Apple App Privacy using `store/privacy/app-privacy-apple.md`  
- [ ] Attach privacy + support URLs  

## Build & upload
### TestFlight / App Store
```bash
cd soft-steps
git pull
npm install
npm run build && npx cap sync ios
# open ios/App/App.xcodeproj → Archive → Upload
# or: ./scripts/beta/ios-archive-upload.sh  (Mac + Xcode; see docs/beta/TESTFLIGHT.md)
```
- [ ] Archive on **Any iOS Device**  
- [ ] Upload to App Store Connect  
- [ ] Wait for processing; add internal TestFlight testers  
- [ ] Paste `docs/beta/WHAT_TO_TEST.md` into TestFlight “What to Test”  
- [ ] Smoke-test offline Talk board, voice bank mic, Find strip, scanning, import/export, parental gate  

### Play Internal testing
```bash
npm run build && npx cap sync android
# Prefer: ./scripts/beta/android-bundle.sh  (needs android/keystore.properties)
# or Android Studio → Generate Signed Bundle (AAB)
```
- [ ] Upload AAB to Internal testing track  
- [ ] Add testers; install via Play link  
- [ ] Same AAC smoke-test on a physical Android tablet/phone  
- [ ] See also `docs/beta/` for beta release notes + versioning  

Beta pack: [`docs/beta/README.md`](../docs/beta/README.md).

## Store QA (device)
- [ ] Core 4×4 slots never rearrange; landscape board fits without page scroll  
- [ ] Airplane mode: Talk still works after install  
- [ ] Camera / mic prompts only when those features are used; no Soft Steps upload  
- [ ] No IAP / payment UI anywhere (paid download is storefront-only; $9.99 set in consoles)  
- [ ] Privacy page readable behind grown-up gate  

## Submit for review
- [ ] App Store Connect → submit for App Review (note AAC / COPPA offline stance in review notes)  
- [ ] Play Console → send Internal → Closed/Open → Production when ready  
- [ ] Keep upload keystore + Apple distribution cert backed up offline  

## Out of scope for agents
Cloud agents cannot: open Xcode Organizer, create paid developer accounts, hold your keystore, answer SMS 2FA, or click “Submit for Review” in your consoles.
