# Soft Steps backups & optional cloud copies

## What Soft Steps does

Grown-ups can export one **encrypted** `.softsteps-backup` file that holds the AAC profile data on this device (boards, motor-planning masks, photos, voice clips, settings, check-in ids / feeling fields, daily usage **counts** only — no spoken message text; check-in **sentences redacted**; partner-model **labels redacted**; last partner utterance and session-note **text redacted**; SLP usage-log **labels redacted**; partner message history **omitted**; favorite-place **labels** may be included but precise GPS coordinates are **not**; optional birthday auto-age **opt-in flags** may be included but exact **birth dates are not**; optionally all profiles). Encryption uses **WebCrypto AES-GCM** with a **caregiver-chosen passphrase** (PBKDF2-SHA256, 600k iterations). Soft Steps never logs or stores that passphrase. A lost passphrase cannot be recovered. Older backups that still include message history, check-in sentences, or partner-model labels remain importable; new exports do not wipe on-device history when message history is absent. Device-local pre-restore safety snapshots may keep that text for rollback.

**Strict lock recovery secrets are device-local only.** The salted recovery-code hash (`soft-steps-strict-lock-v1`) is **never** included in `.softsteps-backup` exports, board/device packages, or safety snapshots. Restoring a backup will not re-arm strict lock or carry a recovery code — if you lose both PIN and recovery code on a locked device, clearing Soft Steps app data is the remaining path.

**Exact birth dates are device-local only.** When a caregiver opts a child into birthday auto-age, the YYYY-MM-DD birth date lives in `soft-steps-profile-birthdates-v1` and is **never** included in `.softsteps-backup` exports, board/device packages, Admin JSON, or safety snapshots (same redaction idea as GPS coords and the recovery hash). After restore, the opt-in flag may still be on with no birthday on the new device; Grown-ups dashboard shows the missing-birthday notice, auto-age does not run without a date, and the caregiver can re-enter the birthday or turn the option off. Soft Steps never logs birth dates.

Export uses the **OS share sheet / Files / AirDrop / USB** on Capacitor builds (`@capacitor/filesystem` + `@capacitor/share`), or a browser download on web/PWA. Import uses the OS document picker (`<input type="file">`). Restore always shows a preview, asks **replace vs merge**, and writes an **encrypted pre-restore safety snapshot** on-device first (AES-GCM with a device-local key — **not** the caregiver passphrase, which is never stored). That device key lives as hex in same-origin `localStorage` — honest limit: same-device DevTools / app-data access can read it; the encryption is for accidental plaintext exposure, not a same-origin adversary. Access is **PIN-gated** (Parent Dashboard / full caregiver session). The PIN authorizes the action; it is **not** the encryption key.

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
