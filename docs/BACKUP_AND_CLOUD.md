# Soft Steps backups & optional cloud copies

## What Soft Steps does

Grown-ups can export one **encrypted** `.softsteps-backup` file that holds the AAC profile data on this device (boards, motor-planning masks, photos, voice clips, settings, check-in ids / feeling fields, daily usage **counts** only; AAC word mastery labels **are included**; recent spoken phrases and spoken-phrase mastery **omitted** (restoring a new backup keeps the ones on this device); check-in **sentences redacted**; partner-model **labels redacted**; last partner utterance and session-note **text redacted**; SLP usage-log **labels redacted**; partner message history **omitted**; favorite-place **labels** may be included but precise GPS coordinates are **not**; optional birthday auto-age **opt-in flags** may be included but exact **birth dates are not**; optionally all profiles). Encryption uses **WebCrypto AES-GCM** with a **caregiver-chosen passphrase** (PBKDF2-SHA256, 600k iterations). New backups require at least 12 characters and refuse the Grown-ups PIN and `1234`. Restore does not apply that rule, so older backups with shorter passphrases still open. Soft Steps never logs or stores that passphrase. A lost passphrase cannot be recovered. Older backups that still include message history, spoken phrases, check-in sentences, or partner-model labels remain importable; new exports do not wipe on-device history when message history is absent. Device-local pre-restore safety snapshots may keep that text for rollback.

**Strict lock recovery secrets are device-local only.** The salted recovery-code hash (`soft-steps-strict-lock-v1`) is **never** included in `.softsteps-backup` exports, board/device packages, or safety snapshots. Restoring a backup will not re-arm strict lock or carry a recovery code — if you lose both PIN and recovery code on a locked device, clearing Soft Steps app data is the remaining path.

**Exact birth dates are device-local only.** When a caregiver opts a child into birthday auto-age, the YYYY-MM-DD birth date lives in `soft-steps-profile-birthdates-v1` and is **never** included in `.softsteps-backup` exports, board/device packages, Admin JSON, or safety snapshots (same redaction idea as GPS coords and the recovery hash). After restore, the opt-in flag may still be on with no birthday on the new device; Grown-ups dashboard shows the missing-birthday notice, auto-age does not run without a date, and the caregiver can re-enter the birthday or turn the option off. Soft Steps never logs birth dates.

Export uses the **OS share sheet / Files / AirDrop / USB** on Capacitor builds (`@capacitor/filesystem` + `@capacitor/share`), or a browser download on web/PWA. Import uses the OS document picker (`<input type="file">`). Restore always shows a preview, asks **replace vs merge**, and writes an **encrypted pre-restore safety snapshot** on-device first (AES-GCM with a device-local key — **not** the caregiver passphrase, which is never stored). That is the same device key used for encryption at rest (iOS Keychain, Android Keystore, or a non-extractable WebCrypto key on web). Older snapshots that used a hex key in `localStorage` are re-encrypted on launch and the hex key is removed. Deleting private data or resetting a board also deletes the snapshot. Backup and restore are paused while encrypted on-device data is locked. Access is **PIN-gated** (Parent Dashboard / full caregiver session). The PIN authorizes the action; it is **not** the encryption key.

## Moving to a new device

The on-device encryption key never leaves the device. Export an encrypted backup before switching. On a device restored from an iOS system backup, Soft Steps keeps the locked data untouched and Talk keeps working; choose **Erase locked data** in Security & privacy, then restore the `.softsteps-backup`.

## Unencrypted exports

Board JSON, the board + progress package, Admin JSON, folder QR codes, printed boards, week summaries, and IEP PDFs are **not** encrypted. Each shows a warning that offers the encrypted backup. Week summaries omit check-in sentences and IEP PDFs omit search words. Board files omit recent spoken phrases. The device package also omits spoken-phrase mastery and keeps word mastery labels so progress can move.

## What Soft Steps deliberately does **not** build

| Approach | Why not |
|----------|---------|
| Soft Steps–operated cloud sync / accounts | Violates AAC offline / COPPA-safe “no Soft Steps servers” invariant |
| Embedded Google Drive or iCloud SDKs | Would require OAuth tokens held by the app and network calls from Soft Steps |
| Background automatic upload | Would need credentials, servers, or vendor APIs Soft Steps refuses to ship |

**User-controlled cloud copy (supported):** after the file is encrypted on-device, the caregiver saves it into **their own** iCloud Drive or Google Drive folder via the system share sheet or Files app. Soft Steps never opens those clouds itself and remains fully usable offline without any backup.

## Reminders

Opt-in “backup recommended” nudges can appear when edits happened since the last encrypted export, or when the last backup was about a week ago. Reminders are local only.

## Related

- In-app: Grown-ups → Backup & restore
- Security posture: [SECURITY.md](./SECURITY.md)
- Privacy: `store/privacy/privacy-policy.md`
