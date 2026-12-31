# Soft Steps — real-device tablet test script

Use this on a physical **iPad / Android tablet** after a Cap sync + install (TestFlight, Xcode run, or debug APK). Soft Steps is an **AAC-only** device: fixed 4×4 core slots, offline, no cloud accounts.

For a shorter sign-off that separates **Playwright emulation** from **hardware-only** checks (Guided Access, voices, switch access, airplane mode, silent switch, orientation lock), use [`docs/real-device-test-checklist.md`](./real-device-test-checklist.md).

**Mac self-hosted worker note:** On-device runs are left to Daniel when the Mac worker is disconnected. Cloud VMs can sync/config-check iOS and may Gradle-build Android; they cannot talk to a tablet.

**App id:** `com.softsteps.aac` · **Orientation:** landscape-only

---

## 0. Install & launch (5 min)

1. Install the build (TestFlight / Xcode / `android/app/build/outputs/apk/debug/`).
2. Open Soft Steps from the **home icon**, not a browser tab.
3. Confirm splash shows briefly, then the **Talk** board (not a learning hub).
4. Confirm the device stays in **landscape** (rotate the tablet — UI should not flip to portrait).
5. Confirm status bar / safe insets do not clip the top bar, Speak strip, or orange nav column.

---

## 0b. Guided presets & dual-mode strip (5 min)

1. Fresh install (or clear site data) → Grown-ups → finish setup with each preset once on a spare profile if available:
   - **Kid / Early** — high-contrast Fitzgerald tiles, large targets, symbols surface.
   - **Adult / Literate** — opens keyboard; phrase banks visible; tap **Symbols** / **Mix** and confirm the fixed 4×4 returns with the same slots.
   - **Adult Symbol / Aphasia** — adult wording on core overlays, larger text, no toy chrome.
2. On Talk, use **Symbols · Keyboard · Mix** under the strip (no math gate). Build a mixed sentence (tile + typed word) → Speak.
3. Grown-ups session: toggle strip symbols (Aa / 🔣) and one per-button symbol toggle — slots must not move.
4. Existing upgraded installs: board looks unchanged until a preset is applied.

**Pass if:** keyboard is additive; core ids/rows/cols stable across surface switches; presets never require an account.

---

## 0c. Masks, voices, access (8 min)

1. Quick-Edit → **Simplify** presets (Essential needs / Fatigue) — confirm tiles hide in place; Grow presets restore more without reshuffling ids/rows/cols.
2. Voice banking: consent required before Record; clip speaks on tap; delete works; backup/restore keeps clip (local only).
3. Voice picker: region + gender filters list OS voices; empty region shows fallback note.
4. Access: enable switch scanning on Symbols surface; confirm Space/Select activates highlight. Read head-tracking limits — no fake webcam tracker.
5. High-contrast + larger targets from Access; system Large Text still applies if OS-enabled.

**Pass if:** motor-planning lock blurb visible; no head-tracking calibration UI; scanning does not claim to cover the keyboard surface.

---

## 0d. Mood / environment quick-switch (4 min)

1. On Talk (locked or unlocked), tap **School** → denser school fringe; core ids/rows/cols unchanged.
2. Tap **Tired** → fewer visible tiles (simplify); switch back to **Everyday** → prior masks restore.
3. Tap **Medical** → emergency card; speak one phrase; **Everyday** returns to Talk with stable core.
4. Confirm mood chips do **not** open Grown-ups / PIN / math gate.

**Pass if:** shared-device mood changes never rearrange the 4×4; Medical is reachable by the user.

## 0d. Themes, Edit Mode & contextual prompts (8 min)

1. Edit Mode (⋯ → Edit Mode, math gate) → switch **Playful Bright** and **Minimalist Dark**; confirm high-contrast / large targets still stack.
2. Symbol display: Cartoon → Photos → Text. Photos without a user image must show **text only** (no stock photo). Add a Snap & Add photo on Mom/Dad and confirm Photos mode uses it.
3. Talk ⋯ menu stays short (no Snap/Admin/More tools dump). Advanced tools only inside Edit Mode.
4. Speak **3** messages → unlock → confirm Tuning & Access soft prompt appears once; dismiss → never returns. Open People folder → personalization card once; dismiss. Tap padlock (after 3 speaks, unlocked) → Guided Access guide once (**tips only** — no lock toggles until Edit Mode / Parent tools). Confirm Find symbol and VSD upload require grown-up math; sample VSD speak works without it. With same-tile cooldown on: mash one core tile → second tap quiet; sentence **Speak** and Medical emergency still talk immediately.
5. Confirm Mulberry licensing note remains visible in Edit Mode (CC BY-SA; no third-party photo pack shipped).

**Pass if:** Talk chrome stays calm; prompts are one-shot; core 4×4 slots unchanged across theme/symbolDisplay changes.

---

## 1. Voice quality & TTS fallbacks (8 min)

1. Tap **Speak** with an empty strip — no crash.
2. Tap core tiles (`I`, `want`, `eat`, …) — each speaks via on-device TTS (or a banked clip if present).
3. Build a short sentence → **Speak** — full utterance is clear at arm’s length.
4. Grown-ups → voice / rate / volume:
   - Raise pitch slightly for a younger learner; confirm still intelligible.
   - Lower volume; confirm Speak still audible.
5. **Airplane mode ON** → repeat Speak on 3 tiles. Speech must still work (OS TTS is local).
6. If the OS has no child voice pack: confirm Soft Steps still speaks with a warm default (pitch raised) and does not hang.
7. Optional: bank a family clip on one word → that tile prefers the clip; clear/disable clip → TTS resumes.
8. Interrupt: start Speak, then immediately tap another tile — prior utterance cancels; new one plays.
9. Background Soft Steps for 10s (home screen), return, Speak again — audio resumes (no stuck “paused” TTS).

**Pass if:** every Speak path produces audio or a banked clip; never a blank hang; Talk remains usable if TTS is missing (tiles still select into the strip).

---

## 2. Landscape layout & safe areas (5 min)

1. Hold tablet in landscape with the Home indicator / camera notch on a long edge.
2. Top bar buttons (menu, lock, attention) stay tappable and inside the safe area.
3. Orange nav (Back / Core Words / QuickFires / Topics) fully visible; labels not clipped.
4. Fixed **4×4** core grid fills the content pane **without page scroll**.
5. Rotate 180° (other landscape) — layout still correct; slots do **not** rearrange.
6. Sensory Dark theme (if enabled) — contrast still readable; no white flash on rotate.

**Pass if:** one-screen Talk board, no portrait layout, no clipped chrome.

---

## 3. Touch sizing & motor access (6 min)

1. With a finger (not a stylus), tap each of the 16 core slots — reliable hit, no neighbor misfires.
2. Top-bar icon buttons feel ≥ ~48×48 pt; no “miss the padlock” misses.
3. Speak + Clear hit easily from a child’s reach zone.
4. Sentence-strip undo/mini controls respond without needing a precise poke.
5. Quick-Talk chips (if loaded) are tall enough to tap.
6. Enable dwell / scan briefly if used in your classroom — focus ring visible; select still works.
7. Edge dead zone / touch-exit prefs (if on) do not block the outer core column.

**Pass if:** a child-sized finger can drive Core Words without frustration; 4×4 slots stay fixed.

---

## 4. Math / grown-up gate (5 min)

1. With Adult Communication Lock **on**, try leaving Talk / opening Grown-ups — kid path blocked.
2. Tap the lock → **math challenge** (not a 5s hold).
3. Enter a **wrong** answer → new problem appears; board stays locked.
4. Solve correctly → grown-up tools unlock.
5. Wrong PIN / lockout paths still work for PIN-gated screens (see `docs/LAUNCH_QA.md`).
6. Android hardware **Back**:
   - On locked Talk → does **not** exit the app.
   - On Talk home unlocked → does **not** accidentally quit; history back only when appropriate.

**Pass if:** math gate is the unlock; locked AAC session resists Back/exit.

---

## 5. Backup / restore (8 min)

1. Grown-ups → export **board + progress JSON** (and/or encrypted full backup).
2. Change one visible preference (theme, a fringe word, or mask a non-core tile).
3. Import the file back.
4. Confirm:
   - Core 4×4 labels/order unchanged (motor planning preserved).
   - Progress / profile data restored as expected.
   - Device PIN behavior stays COPPA-safe (restore does not invent a cloud account).
5. Optional second device / wipe sandbox: import the same file → Talk usable offline.

**Pass if:** round-trip restore works with no account/cloud step.

---

## 6. Offline / airplane mode (8 min)

1. Open Talk once online so Mulberry/icons can warm the cache (or use a fresh Cap build that ships assets).
2. Enable **Airplane Mode** (Wi‑Fi + cell off).
3. Force-quit Soft Steps → reopen from the home icon.
4. Verify offline:
   - Talk board + Mulberry symbols render (no broken-image cascade).
   - Folders / QuickFires / Phrases / First–Then / Feelings / Calm open.
   - TTS or banked clips still speak.
   - No “sign in”, sync spinner, or network error blocking AAC.
5. Status chip (if shown) reads offline-ready / offline — not a hard failure.

**Pass if:** full kid AAC path works with zero network.

---

## 7. Interruptions & keep-awake (6 min)

1. Leave Talk open 2–3 minutes without touches — screen should **stay awake** (wake lock / idle timer disabled while Soft Steps is foreground).
2. Take a phone call / Control Center glance / notification shade — return to Soft Steps.
3. Confirm session continues on Talk; sentence strip not wiped unexpectedly.
4. Soft Steps → background → foreground: splash does not get stuck; Speak still works.
5. Low-battery system banner: board remains usable under the banner / after dismiss.

**Pass if:** classroom session survives interruptions; tablet does not sleep mid-utterance while Soft Steps is open.

---

## 8. Child vs adult profiles (10 min)

1. Grown-ups → Age & starting level → **Child** band (e.g. 5–6): confirm today’s child look, Potty/Play/Chewy wording, kid-leaning voice defaults.
2. Switch to **Adult** + a starting level (Early / Developing…): confirm Bathroom/Break/Fidget overlays, adult fringe folders (Work / Community / Daily living), calmer tile look, adult voice defaults. **4×4 slots unchanged.**
3. Phone + tablet landscape: Talk still one-screen; adult chrome readable.
4. Grown-ups → **Kid profiles** → optional **Update age automatically on their birthday** (default off): enter a birthday, confirm Talk does **not** show a popup; caregiver notice only appears in Grown-ups after an advance. Export backup → confirm birth date is **not** in the file; restore keeps opt-in flag but needs birthday re-entered on device.
5. Grown-ups → **Usage log for parents and therapists**: today + last 7/14/30 days show sessions, messages spoken, and active time (e.g. `1h 12m`). Confirm this panel is **not** on Talk, sentence bar, or onboarding.
6. Background Soft Steps 15+ minutes → return: session count can increment; active time paused while hidden.
7. Clear usage log for this profile; confirm zeros. Export encrypted backup → restore → counts return (no message text stored).

**Pass if:** child and adult boards both usable; usage log only after the Grown-ups PIN; core slots fixed; auto-age opt-in stays caregiver-only.

---

## 9. Regression guards (do not “fix” by changing product)

- [ ] Core Words **4×4 slots never rearrange** after edits, imports, or theme changes.
- [ ] No child **accounts / cloud login** surfaces.
- [ ] No learning-games hub as the home path (Talk is home).
- [ ] Camera/mic prompts only for on-device Snap & Add / voice bank — nothing uploads to Soft Steps servers.
- [ ] Usage log unreachable without Grown-ups gate (no `/usage` deep link).

## Privacy hardening

- [ ] Grown-ups → Security & privacy reports encryption with the iOS Keychain / Android Keystore.
- [ ] Upgrade over a previous install: photos, voice clips, and message history survive.
- [ ] Force-quit and cold start in airplane mode: Talk opens with no prompt and saved data is intact.
- [ ] App switcher hides content (iOS blur, Android 13+ blank; Android 7–12 while Grown-ups is unlocked).
- [ ] Home or screen lock ends the grown-up session. Talk, Speak, and emergency still work on return.
- [ ] File picker, camera, photo library, share sheet, print, and permission prompts keep the session.
- [ ] iOS: Guided Access status is detected and strict lock still enables when the OS request is denied.

---

## Sign-off

| Device | OS | Build / commit | Tester | Date | Result |
|--------|----|----------------|--------|------|--------|
|        |    |                |        |      | Pass / Fail + notes |

Failures: capture screenshot + which section (#) failed. Prefer describing the issue; attach board+progress JSON (unencrypted, test data only) only when layout/TTS issues are content-related.
