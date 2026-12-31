# Soft Steps — Privacy Policy

**Last updated:** December 30, 2026 (America/Indianapolis)  
**App:** Soft Steps (`com.softsteps.aac`)  
**Audience:** Children ages ~3–18, adults (18+) who use AAC, and their caregivers / educators  
**Product type:** Offline AAC communication device (not a learning-games hub)

This policy is the store-facing HTML source. The same commitments appear in-app at `/privacy`.

## Summary
Soft Steps does **not** collect personal information for Soft Steps servers. Soft Steps is **offline-first** after install. AAC boards, profiles, progress, photos, voice clips, and caregiver usage totals stay in **local storage on the device** unless a grown-up exports a file themselves. Sensitive items are encrypted on the device. Optional partner Mic listening runs only when on-device speech recognition is available (it is off in the iOS app) — Soft Steps does not fall back to cloud ASR.

- No accounts  
- No cloud sync operated by Soft Steps  
- No ads  
- One-time **$9.99 USD** paid download (App Store / Google Play) — **no** subscriptions, free trials, or in-app purchases; Soft Steps never collects payments inside the app  
- No third-party analytics SDKs for behavioral tracking  

## Who Soft Steps is for
Soft Steps helps autistic and non-verbal people communicate with a fixed-position Talk board (Fitzgerald Key colors, Mulberry symbols, First–Then, feelings check-in, calm supports). Grown-ups configure the device behind a math gate / PIN, including child age bands (3–18) or an adult profile with a starting communication level.

## What stays on the device
Soft Steps may store locally (browser `localStorage` / app sandbox):

- Parent PIN (salted hash only — never plain digits)  
- Profiles, age setting (child 3–18 or adult) / adult starting level, favorites  
- Optional birthday auto-age opt-in (flag only in settings); exact birth dates stay in a **device-local** store and are **excluded** from caregiver backups / Admin JSON (Soft Steps never logs them)  
- AAC phrases, custom photos, local mastery / streaks  
- Message history, recent spoken phrases, session notes, Speech Map entries, and a local activity log of tapped and searched words  
- Grown-up-only usage log: per-day session counts, messages-spoken counts, and active foreground time (no utterance text), plus local integrity notes (clears / gaps / clock skew / lock-mode event counts — not cryptographic security). Viewable only in Grown-ups settings after the **PIN** (the Talk math check does not open it) so parents and therapists can confirm the tablet is actually being used (for example at school). Soft Steps does not show these totals on Talk.  
- Strict lock recovery code: salted hash only, **device-local** (plaintext shown once when enabling; never included in backups/exports); no Soft Steps cloud reset  
- Optional check-in history and sensory / accessibility preferences  
- Optional on-device voice-bank audio clips  
- Optional favorite-place **labels/ids** in settings; precise coordinates (when GPS matching is used) stay in a **device-local** store and are excluded from caregiver backups / board JSON  

Soft Steps does **not** create accounts on Soft Steps servers and does **not** upload AAC taps, usage totals, vocabulary content, or location to Soft Steps.

## Encryption on the device
Soft Steps encrypts these items on the device with AES-GCM: message history, recent spoken phrases, check-ins, session notes, Speech Map, activity-log words, mastered words and phrases, birth dates, saved place locations, custom photos, and voice recordings.

- **iOS:** the key is kept in the iOS Keychain, on this device only.  
- **Android:** the key is protected by the Android Keystore.  
- **Web browser:** the key is a non-extractable WebCrypto key kept by the browser. Page scripts cannot read the key itself, but any script running on the same site, a browser extension, or someone using developer tools in that browser profile could still use it to read the data. Clearing site data deletes the key and the data.  
- The key is never included in a backup and does not move to a new device. Talk opens without an extra passphrase.  
- **Not encrypted by Soft Steps:** board words and layout, saved phrases, profile names, settings, and daily usage counts. These rely on the device’s own lock and storage protection.  
- If a browser or device offers no secure key storage, data is stored without app encryption and the app says so.  
- If the key is missing or data cannot be decrypted, Soft Steps leaves that data untouched and keeps Talk working. A grown-up can retry or choose to erase the locked items.  
- Encryption protects stored files. It does not hide content from someone using Soft Steps on an unlocked device.

## Camera & microphone
Camera is used only when a grown-up adds a photo (stories, AAC tiles, routines). Microphone is used for optional voice-bank clips and for partner Mic **only when on-device speech recognition is available** (off in the iOS app). Soft Steps does **not** fall back to cloud speech recognition and does **not** upload photos or audio to Soft Steps servers. The OS prompts for permission when those features are used.

### Android permission map (feature → permission)
| Permission | Feature |
|------------|---------|
| `INTERNET` | Capacitor WebView / same-origin assets (no Soft Steps servers) |
| `CAMERA` | Snap & Add / photo tiles (grown-up) |
| `RECORD_AUDIO` | Voice bank + optional on-device Mic |
| `ACCESS_COARSE_LOCATION` | Optional grown-up favorite-place labels (off by default) |

Fine and background location are not declared. Talk, Speak, and the 4×4 board work with every optional permission denied.

## Location (optional place detection)
GPS / approximate location is **off by default**. Soft Steps does **not** request location at launch or during a normal Talk session. A grown-up may enable place detection (parental gate / Display & icons) so Soft Steps can match nearby **favorite place labels** (for example Home or School) for AAC context suggestions.

- **iOS:** When In Use only (`NSLocationWhenInUseUsageDescription`) — no Always keys  
- **Android:** coarse location only (`ACCESS_COARSE_LOCATION`) — no fine or background location  
- Precise coordinates stay on the device for local matching and are **not** included in encrypted backups or Admin board JSON; Soft Steps does **not** collect, transmit, or reverse-geocode location to Soft Steps servers or third parties  
- Talk, Speak, and the fixed 4×4 board work fully with location denied or GPS turned off  
- Manual place chips always work without GPS

## Network
Soft Steps is offline-first after install. Soft Steps does not embed YouTube Kids or other external video hosts for core AAC use. Soft Steps does not sell personal data and does not show third-party ads. Optional Mic controls stay off when only cloud ASR would be available.

## Pricing
Soft Steps is sold as a **one-time $9.99 (USD)** paid download on the App Store and Google Play. There are no subscriptions, no free trials, and no in-app purchases. Soft Steps has no checkout, Stripe, or card entry inside the app. The live storefront price must be set in App Store Connect and Google Play Console (not from this repository).

## Backups
Grown-ups may export an encrypted backup (AES‑GCM, key derived with PBKDF2 from a passphrase of at least 12 characters for new backups; PIN only authorizes the action) as a `.softsteps-backup` file containing boards, settings, progress, check-in ids / feeling fields, and **daily usage counts** — not message history, not recent or other spoken phrases, not check-in sentences, not partner-model labels, not last partner utterance or session-note text, not Speech Map hear/say text, not SLP usage-log labels, not precise favorite-place coordinates, and not exact birth dates (auto-age opt-in flags may be included). Backups **do include** the individual words used from the board and how often. Older backups, including those with shorter passphrases, spoken phrases, check-in sentences, or partner-model labels, remain importable. Soft Steps does not embed Drive/iCloud SDKs, does not hold OAuth tokens, and does not sync to Soft Steps-operated cloud storage.

## Unencrypted exports
Only the `.softsteps-backup` file is encrypted. Anyone who gets a copy of the following can read it. Soft Steps warns before each one.

- **Board JSON, Full Admin JSON, board + progress package:** custom words, names on buttons, photos, and voice recordings. Message history, recent and other spoken phrases, session-note text, Speech Map text, last partner utterance, activity-log words, and exact locations are left out.  
- The **board + progress package** also includes the individual words used from the board and how often, so progress can move to another device.  
- **Folder QR codes:** the folder’s words and phrases, plus short audio if enabled.  
- **Printed board:** visible board words.  
- **Week summary:** profile name and check-in feelings and needs, without sentences.  
- **Progress (IEP) PDF:** profile name and counts, without search words.

## Grown-up unlock
Parent settings require a PIN (salted PBKDF2). The PIN also protects the usage log, backups, the board editor, board file imports, message history, session notes, check-in sentences, and Speech Map. The math check on Talk opens only quick tools such as Edit Mode. Recent spoken phrases can still appear on the Talk board for the communicator.

Unlock sessions expire after 15 minutes or 5 minutes idle, and end when the app goes to the background or the screen locks. Talk stays available. The iOS app blurs its screen in the app switcher. Android 13+ hides the recents preview; older Android versions block recents previews and screenshots while grown-up tools are unlocked. Web browsers cannot hide these previews.

The PIN is a deterrent. Set a device passcode and use Guided Access or Android screen pinning.

## Clinics, schools & HIPAA
Soft Steps is **not** a HIPAA covered service and does **not** claim HIPAA compliance. Soft Steps does not host protected health information, so it offers no business associate agreement (BAA). Caregivers and staff who use Soft Steps in a clinic, school, or other organization should follow that organization’s privacy, device, and sharing rules.

Soft Steps is not a medical device and does not diagnose or treat any condition.

## Children’s privacy (COPPA)
Soft Steps is directed in part to children under 13. Soft Steps is designed so that Soft Steps itself does **not** collect personal information from children online. Data remains on-device. Soft Steps does not condition use of AAC on providing personal information to Soft Steps. If a future feature ever required online collection, Soft Steps would obtain verifiable parental consent first and update this policy — that is not part of the current product.

## Third-party symbols
AAC Talk includes Mulberry Symbols (© Steve Lee), licensed under Creative Commons Attribution-ShareAlike 4.0 — see [mulberrysymbols.org](https://mulberrysymbols.org).

## Contact
Privacy questions: use the support email published with the App Store / Play listing (see `store/support/support-page.md`). Project feedback may also use the GitHub Issues link behind a grown-up check.

## Changes
Material changes will update this document’s “Last updated” date and the in-app Privacy page.
