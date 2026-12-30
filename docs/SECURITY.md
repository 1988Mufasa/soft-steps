# Soft Steps security

## Threat model
Curious kids on a shared device. Soft Steps does **not** host child accounts or learning data in the cloud, and has **no in-app purchases**, **no subscriptions**, and **no in-app payment collection**. Soft Steps is sold as a **one-time $9.99 USD** paid download (store consoles — see [`PRICING.md`](./PRICING.md)).

**Honest limit:** the Talk math gate, Grown-ups PIN, and **strict lock mode** are a **hardened in-app deterrent**, not full device security. They slow casual exits and settings edits. A web/Capacitor app **cannot** fully stop leaving Soft Steps without OS support. They do **not** protect against DevTools, sessionStorage forgery, or a determined user who can leave the app. Always pair Soft Steps with **iOS Guided Access** or **Android screen pinning** (see the in-app Guided Access guide). Soft Steps has no MDM and no cloud accounts. Soft Steps **cannot** block a factory reset — see [OS_PROTECTION.md](./OS_PROTECTION.md) for Screen Time, MDM, and Android Enterprise limits.

## Frontend
- Parent PIN: PBKDF2-SHA256 (210k iterations for new hashes), random salt, constant-time compare
- PIN lockout persisted in `localStorage` with escalating delays
- Grown-up session: random token in `sessionStorage`, 15 min absolute / 5 min idle (client-side only)
- Routine builder / AAC editor unlock requires the same PIN
- **Strict lock mode:** caregiver PIN + confirmation; hides Grown-ups chrome; blocks settings deep links; exit via long-press + PIN (math alone is not enough) or one-time recovery code (**salted hash stays device-local in `soft-steps-strict-lock-v1` — never included in backups/exports**; break-glass logged as counts; 30s visible delay); exit lockout persists across reload; Speak + emergency card always work; usage-log clear paused while locked; best-effort OS `startLockTask` / Guided Access session request (no new permissions / no network). If OS pinning fails, **in-app strict lock stays on** and Soft Steps shows pinning guidance — enable is never refused. Not unbypassable without OS pin / MDM.
- Usage log: local integrity checksum chain flags clears / gaps / clock skew and lock events (counts only, not cryptographic security)
- Backups: AES-GCM encrypted with a caregiver-chosen passphrase (PBKDF2 600k, ≥16-byte salt, 12-byte IV, integrity-checked); PIN authorizes export/import but is not the file key; PIN hashes stripped from payload; **daily usage counts** included; SLP `usageLog` labels and partner **message history text are omitted/redacted**; caregiver exports also redact **check-in sentences**, **partner-model labels**, **last partner utterance**, and **session-note text** (ids / feeling fields / button ids / counts may remain); board / device-package / Full Admin JSON use the same last-partner-utterance and session-note scrub (plaintext, not a backup); older backups that still carry message history, check-in sentences, or partner-model labels restore for backward compatibility; favorite-place **labels/ids** may be included — precise **lat/lng are never** in settings backups (device-local coords store only); optional **auto-age opt-in** may be included — exact **birth dates are never** in backups/Admin JSON (device-local `soft-steps-profile-birthdates-v1` only, same posture as the strict-lock recovery hash); after restore, if auto-age is still on and this device has no birthday, Grown-ups dashboard shows the missing-birthday notice and auto-age does not run; Soft Steps never logs birth dates; `.softsteps-backup` via share sheet / Files (no Soft Steps cloud); pre-restore safety snapshot is AES-GCM encrypted with a **device-local** key (never the passphrase) + rollback on failed restore. That snapshot may keep on-device utterance / check-in / partner-model text for rollback. The snapshot key is hex in same-origin `localStorage` (`soft-steps-snapshot-device-key`) — it protects against accidental plaintext dumps / casual file inspection, **not** against same-device DevTools or anyone who already has the Soft Steps origin storage.
- Partner Mic / Speech Map: **on-device speech recognition only** (`processLocally` where supported). Soft Steps **disables** Mic/Listen when the browser would require cloud ASR — no silent network fallback. Typed partner text and on-device TTS Speak still work.
- Cap iOS/Android: camera + mic for Snap & Add / voice bank; optional **coarse / when-in-use** location only for grown-up GPS place detection (off by default; never requested at launch; no fine/background/Always); precise favorite coords stay device-local and out of backups
- CSP (`connect-src 'self'` in production builds; Vite HMR `ws:`/`wss:` only in `npm run dev`) + Permissions-Policy (`geolocation=(self)` so PWA place detection can work after opt-in; payment blocked) + frame busting
- No Stripe / checkout / payment API
- **Android feature → permission map (declared, not requested at launch):** `INTERNET` (Capacitor WebView / same-origin asset loads); `CAMERA` (Snap & Add / photo tiles); `RECORD_AUDIO` (voice bank + optional on-device Mic); `ACCESS_COARSE_LOCATION` (optional grown-up place labels). Fine/background location are removed. Talk works with every optional permission denied.
- **Capacitor major:** Soft Steps ships Capacitor **8.x** intentionally. Capacitor 9 is tracked as a planned upgrade, not a silent mid-pilot bump.

## Android backup
- `android:allowBackup="false"` plus `data_extraction_rules.xml` exclude cloud/device-transfer backup of app data
- AAC boards, voice clips, and kid profiles stay on-device (COPPA-safe)
- Grown-ups share boards via in-app JSON / encrypted backup export — do not re-enable OS backup without that flow

## Ops tips
- Change the default PIN (`1234`) immediately
- Soft Steps never asks for card numbers or payment info inside the app (store paid download is $9.99 USD one-time)
- Tooling `npm audit` may still report `@capacitor/assets` / `domutils` advisories with no upstream fix; those packages are install/build only, not Talk runtime. Do not treat a non-zero audit as “hidden.”
- Pair Lock-to-Talk / strict lock + OS Guided Access / screen pin; soft kiosk and strict lock are not MDM
- Store the strict-lock recovery code offline when enabling; losing PIN + code means clearing app data (no remote reset)
