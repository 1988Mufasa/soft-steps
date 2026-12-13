# Soft Steps security

## Threat model
Curious kids on a shared device. Soft Steps does **not** host child accounts or learning data in the cloud, and has **no in-app purchases** / payment collection.

**Honest limit:** the Talk math gate and Grown-ups PIN are a **deterrent**, not device security. They slow casual exits and settings edits. They do **not** protect against DevTools, sessionStorage forgery, or a kid who can leave the app. Always pair Soft Steps with **iOS Guided Access** or **Android screen pinning** (see the in-app Guided Access guide). Soft Steps has no MDM and no cloud accounts. Soft Steps **cannot** block a factory reset — see [OS_PROTECTION.md](./OS_PROTECTION.md) for Screen Time, MDM, and Android Enterprise limits.

## Frontend
- Parent PIN: PBKDF2-SHA256 (210k iterations for new hashes), random salt, constant-time compare
- PIN lockout persisted in `localStorage` with escalating delays
- Grown-up session: random token in `sessionStorage`, 15 min absolute / 5 min idle (client-side only)
- Routine builder / AAC editor unlock requires the same PIN
- Backups: AES-GCM encrypted with a caregiver-chosen passphrase (PBKDF2 600k, ≥16-byte salt, 12-byte IV, integrity-checked); PIN authorizes export/import but is not the file key; PIN hashes stripped from payload; usage counts included (no message text); `.softsteps-backup` via share sheet / Files (no Soft Steps cloud); pre-restore safety snapshot is AES-GCM encrypted with a **device-local** key (never the passphrase) + rollback on failed restore
- Cap iOS/Android: camera + mic for Snap & Add / voice bank; optional **coarse / when-in-use** location only for grown-up GPS place detection (off by default; never requested at launch; no fine/background/Always)
- CSP + Permissions-Policy (`geolocation=(self)` so PWA place detection can work after opt-in; payment blocked) + frame busting
- No Stripe / checkout / payment API

## Android backup
- `android:allowBackup="false"` plus `data_extraction_rules.xml` exclude cloud/device-transfer backup of app data
- AAC boards, voice clips, and kid profiles stay on-device (COPPA-safe)
- Grown-ups share boards via in-app JSON / encrypted backup export — do not re-enable OS backup without that flow

## Ops tips
- Change the default PIN (`1234`) immediately
- Soft Steps never asks for card numbers or payment info
- Pair Lock-to-Talk + OS Guided Access / screen pin; soft kiosk is not MDM
