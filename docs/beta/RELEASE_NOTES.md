# Soft Steps — beta release notes

**Audience:** caregivers, SLPs, teachers, and grown-up testers  
**Build:** marketing version `1.0.0` · first beta build number `1`  
**App id:** `com.softsteps.aac`  
**Date:** 2026-12-12 (America/Indianapolis)

Thank you for trying Soft Steps. This is an **AAC communication device** (not a learning-games hub). Talk opens first with a **fixed 4×4 Core Words** board. Soft Steps works **offline** after install. There are **no accounts**, **no Soft Steps cloud sync**, and **no analytics servers**.

---

## What to try first

1. Install from TestFlight (iOS) or the Play Internal testing link (Android).
2. Open Soft Steps from the **home icon** — you should land on **Talk** (Core Words 4×4), not a learning hub.
3. Tap a few tiles, then **Speak**. Confirm you hear OS TTS (or a banked clip if you recorded one).
4. Rotate to landscape if needed. Soft Steps is **landscape-first**; the 16 core slots must stay in the same places.
5. Grown-ups → unlock with the math check → starter PIN `1234` → **change the PIN** immediately.
6. Optional: Snap & Add one personal word, voice-bank one clip, export an encrypted backup from Backup & restore.
7. Optional: Context bar → Enable GPS (Grown-ups) behind the math gate — Soft Steps should ask for **approximate / when-in-use** location only then (never at launch). Deny or allow; Talk must keep working either way. Save “here as Home/School” and confirm Soft Steps shows a **place label**, not raw coordinates.
8. Enable **Guided Access** (iOS) or **screen pinning** (Android) and confirm Soft Steps stays foreground. Soft Steps’ own Lock-to-Talk / math gate / **strict lock mode** is a hardened in-app deterrent — not an unbypassable kiosk; use the OS lock for real protection.
9. Optional: Grown-ups → **Strict lock mode** — confirm honest limits, save the one-time recovery code, verify Speak/Emergency still work, and exit with long-press + PIN (math alone must not exit).

A printable step-by-step script lives in `docs/real-device-test-checklist.md` (repo) and the project run sheet used for device QA.

---

## What we want feedback on

- Does Talk feel calm and usable for the person who communicates?
- Do core slots **never** rearrange after edits, moods, age masks, or scanning?
- Is Speak reliable offline (airplane mode + force-quit + reopen)?
- Voice banking, Find strip, First–Then, Partner Mode, switch scanning — what works or confuses?
- Phone vs tablet: can you hit Speak / Clear / all 16 tiles without clipping at notches?
- Anything that looks like an account, cloud sync, ad, or payment screen? (There should be none.)

---

## Known limitations (honest)

These need a **real device**. Simulators / web prep cannot prove them:

- **Guided Access** (iOS) and **screen pinning** (Android), including leave-app gestures.
- **Airplane-mode cold start** after a real OS force-quit from the home icon.
- **iOS Silent / Ring switch** behavior while Speak plays.
- **Real OS TTS quality** and child voice packs (desktop voices ≠ iPadOS/Android).
- **External Bluetooth / wired switch** hardware for scanning.
- **Native splash → Talk** from the home icon (Capacitor shell).
- Some Mulberry symbols may look thin / placeholder-like offline until assets are confirmed warm on device — please recheck after opening Talk once online, then go offline.
- Soft Steps **cannot** block factory reset. Use Screen Time / MDM / Guided Access as documented in `docs/OS_PROTECTION.md`.
- Sensitive on-device data is AES-GCM encrypted with a Keychain / Keystore key. The grown-up session ends on backgrounding. Unencrypted exports warn first.
- Encrypted `.softsteps-backup` uses **AES-GCM** on-device; Soft Steps does not upload that file — you choose where to save it (Files, AirDrop, USB, or your own Drive via the OS share sheet).

Mac prep note: full Xcode / Android SDK may be missing on Daniel’s Mac; cloud Linux can build Android when the SDK is installed, but **iOS archive/upload requires a Mac**.

---

## How to send feedback (no in-app cloud)

Soft Steps has **no** in-app crash reporter, chat, or Soft Steps server to receive feedback. Please use one of:

1. **Email** the support inbox listed with the TestFlight / Play invite (see `store/support/support-page.md` — final address is Daniel’s).
2. **GitHub Issues** for grown-ups only: [github.com/1988Mufasa/soft-steps/issues](https://github.com/1988Mufasa/soft-steps/issues) — do **not** post children’s names, photos, voice clips, or school identifiers.
3. **Paper / notes app** using the feedback form in `docs/PILOT_GUIDE.md`, then share that file with Daniel out-of-band.

Please include: device model + OS version, TestFlight/Play build number, and whether you were online or in airplane mode.

---

## Privacy in one line

Everything stays on the device unless a grown-up exports a backup file. Soft Steps does not create child accounts or send AAC usage or location to Soft Steps. Optional GPS place detection (off by default) matches favorite place labels on-device only.
