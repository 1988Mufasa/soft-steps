# Soft Steps — Privacy Policy

**Last updated:** December 13, 2026 (America/Indianapolis)  
**App:** Soft Steps (`com.softsteps.aac`)  
**Audience:** Children ages ~3–18, adults (18+) who use AAC, and their caregivers / educators  
**Product type:** Offline AAC communication device (not a learning-games hub)

This policy is the store-facing HTML source. The same commitments appear in-app at `/privacy`.

## Summary
Soft Steps does **not** collect personal information for Soft Steps servers. Soft Steps is **offline-first** after install. AAC boards, profiles, progress, photos, voice clips, and caregiver usage totals stay in **local storage on the device** unless a grown-up exports a backup file themselves. Optional partner Mic / Speech Map listening runs only when on-device speech recognition is available — Soft Steps does not fall back to cloud ASR.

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
- Grown-up-only usage log: per-day session counts, messages-spoken counts, and active foreground time (no utterance text), plus local integrity notes (clears / gaps / clock skew / lock-mode event counts — not cryptographic security). Viewable only in Grown-ups settings after the math/PIN gate so parents and therapists can confirm the tablet is actually being used (for example at school). Soft Steps does not show these totals on Talk.  
- Strict lock recovery code: salted hash only, **device-local** (plaintext shown once when enabling; never included in backups/exports); no Soft Steps cloud reset  


- Optional check-in history and sensory / accessibility preferences  
- Optional on-device voice-bank audio clips  
- Optional favorite-place **labels/ids** in settings; precise coordinates (when GPS matching is used) stay in a **device-local** store and are excluded from caregiver backups / board JSON  

Soft Steps does **not** create accounts on Soft Steps servers and does **not** upload AAC taps, usage totals, vocabulary content, or location to Soft Steps.

## Camera & microphone
Camera is used only when a grown-up adds a photo (stories, AAC tiles, routines). Microphone is used for optional voice-bank clips and for partner Mic / Speech Map **only when on-device speech recognition is available**. Soft Steps does **not** fall back to cloud speech recognition and does **not** upload photos or audio to Soft Steps servers. The OS prompts for permission when those features are used.

### Android permission map (feature → permission)
| Permission | Feature |
|------------|---------|
| `INTERNET` | Capacitor WebView / same-origin assets (no Soft Steps servers) |
| `CAMERA` | Snap & Add / photo tiles (grown-up) |
| `RECORD_AUDIO` | Voice bank + optional on-device Mic / Speech Map |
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
Soft Steps is offline-first after install. Soft Steps does not embed YouTube Kids or other external video hosts for core AAC use. Soft Steps does not sell personal data and does not show third-party ads. Optional Mic / Speech Map controls stay off when only cloud ASR would be available.

## Pricing
Soft Steps is sold as a **one-time $9.99 (USD)** paid download on the App Store and Google Play. There are no subscriptions, no free trials, and no in-app purchases. Soft Steps has no checkout, Stripe, or card entry inside the app. The live storefront price must be set in App Store Connect and Google Play Console (not from this repository).

## Backups
Grown-ups may export an encrypted backup (AES‑GCM, passphrase-derived key; PIN only authorizes the action) as a `.softsteps-backup` file containing boards, settings, progress, check-in ids / feeling fields, and **daily usage counts** — not spoken message text, not check-in sentences, not partner-model labels, not last partner utterance or session-note text, not Speech Map hear/say text, not SLP usage-log labels, not precise favorite-place coordinates, and not exact birth dates (auto-age opt-in flags may be included). Older backups that still include check-in sentences or partner-model labels remain importable. Board, device-package, and Full Admin JSON exports blank last partner utterance and session-note text the same way. Soft Steps does not embed Drive/iCloud SDKs, does not hold OAuth tokens, and does not sync to Soft Steps-operated cloud storage.

## Grown-up unlock
Parent settings require a PIN (salted PBKDF2). Unlock sessions expire. Soft Steps is not a medical device and does not diagnose or treat any condition.

## Children’s privacy (COPPA)
Soft Steps is directed in part to children under 13. Soft Steps is designed so that Soft Steps itself does **not** collect personal information from children online. Data remains on-device. Soft Steps does not condition use of AAC on providing personal information to Soft Steps. If a future feature ever required online collection, Soft Steps would obtain verifiable parental consent first and update this policy — that is not part of the current product.

## Third-party symbols
AAC Talk includes Mulberry Symbols (© Steve Lee), licensed under Creative Commons Attribution-ShareAlike 4.0 — see [mulberrysymbols.org](https://mulberrysymbols.org).

## Contact
Privacy questions: use the support email published with the App Store / Play listing (see `store/support/support-page.md`). Project feedback may also use the GitHub Issues link behind a grown-up check.

## Changes
Material changes will update this document’s “Last updated” date and the in-app Privacy page.
