# Soft Steps — real-device test checklist

Manual pass on **physical** iPad, iPhone, and Android after Cap sync / TestFlight / debug APK. Soft Steps is AAC-only: fixed **4×4** core slots, landscape-first, offline, no cloud accounts.

**App id:** `com.softsteps.aac`

Companion automated coverage lives in Playwright (`e2e/device-matrix.spec.ts` + `e2e/smoke.spec.ts`). Use this doc for what Chromium viewport emulation **cannot** prove.

---

## Emulation vs real hardware

| Check | Playwright / Chromium emulation | Needs Daniel’s physical devices |
|-------|----------------------------------|----------------------------------|
| Fixed 4×4 ids / rows / cols | Yes — desktop + device matrix | Spot-check after install |
| Non-overlapping core tiles | Yes (bounding boxes) | Finger miss / neighbor taps |
| Touch targets ≥ 44 CSS px | Speak / More always; core tiles ≥44 when viewport height ≥560 CSS px (short phone landscape may shrink tiles to keep one-screen 4×4) | Real finger / stylus feel on physical short phones |
| No horizontal page scroll | Yes | Notch / safe-area / system bars |
| Speak button in viewport | Yes | Reach zone with child grip |
| Themes: Playful Bright + Minimalist Dark | Yes (seeded prefs) | Contrast under real room light |
| Symbol / text / keyboard-mix surfaces | Yes (Mix keeps 4×4 slots in DOM on short phones even if the grid is clipped under the keyboard) | OS keyboard / IME chrome; confirm Mix is usable on real short phones |
| Offline Talk via service worker | Yes (`context.setOffline`) | **Airplane mode** + force-quit / cold start on Cap |
| Guided Access / Screen Pinning | No | **Required** |
| Strict lock mode (in-app) + recovery exit | Partial (Playwright smoke) | **Required** on device for long-press + PIN / break-glass + OS pin pairing |
| Switch access / external switch | No | **Required** |
| Scanning highlight + select timing | Partial unit coverage only | **Required** on device |
| OS TTS voices / pitch / child packs | No | **Required** |
| iOS Silent / Ring switch & volume | No | **Required** |
| Orientation lock (landscape only) | No (viewport forced) | **Required** — rotate + lock |
| Status bar / home indicator insets | Partial | **Required** |
| Wake lock / keep-awake | No | **Required** |
| Hardware Back (Android) | No | **Required** |
| Native splash → Talk | No | **Required** |

Cloud / CI agents **do not** have your tablets or phones. Anything in the “physical” column stays on you (or a connected Mac worker with a plugged-in device).

---

## Devices to run

- [ ] iPad (landscape) — primary classroom form factor  
- [ ] iPad Mini (landscape)  
- [ ] iPhone (landscape)  
- [ ] Android tablet (Pixel Tablet or similar)  
- [ ] Android phone (Pixel-class)  
- [ ] Small Android phone (≤ ~360 CSS px short side)

Record build / commit SHA in the sign-off table below.

---

## 1. Install, orientation, chrome (5 min)

1. Install from TestFlight / Xcode / debug APK — open from the **home icon**, not a browser tab.
2. Confirm splash → **Talk** board (not a learning hub).
3. With **orientation lock off**, rotate through both landscapes — UI stays landscape-first; core slots **do not** rearrange.
4. Enable **orientation lock** in landscape — board stays usable; no portrait chrome.
5. Notch / Dynamic Island / camera cutout / home indicator: top bar, Speak strip, and orange nav stay tappable and unclipped.

**Pass if:** one-screen Talk, no clipped Speak / nav, slots fixed.

---

## 2. OS lock pass — Screen Time, Guided Access, MDM, Android kiosk

**Requires Daniel’s physical devices.** Cloud / CI agents and Chromium viewport emulation cannot prove these. Soft Steps’ math gate, Grown-ups PIN, and strict lock mode are a **hardened in-app deterrent only** — they do not replace the OS features below and are not an unbypassable kiosk. Soft Steps **cannot** block a factory reset. See also `docs/OS_PROTECTION.md`.

Record device + OS build in the sign-off table. Check **Pass** or **Fail** for each row.

### 2a. iPad / iPhone — Screen Time restrictions

| Step | Expected | Pass | Fail |
|------|----------|------|------|
| Settings → Screen Time → set a **Screen Time passcode** different from the device passcode | Passcode set; Soft Steps does not know it | ☐ | ☐ |
| Content & Privacy Restrictions → **On** | Restrictions toggle stays on | ☐ | ☐ |
| Passcode Changes → **Don’t Allow**; Account Changes → **Don’t Allow** | Options locked behind Screen Time passcode | ☐ | ☐ |
| Optional: restrict deleting apps | Soft Steps cannot be deleted without Screen Time passcode (menu names vary by iOS) | ☐ | ☐ |
| Honest limit check | Child / tester **cannot** treat Soft Steps alone as preventing every erase path (recovery / Finder still exist) | ☐ | ☐ |

**Pass if:** Screen Time passcode protects the listed Settings paths; Soft Steps copy does not overclaim factory-reset blocking.

### 2b. iPad / iPhone — Guided Access (lock to Talk)

| Step | Expected | Pass | Fail |
|------|----------|------|------|
| Settings → Accessibility → Guided Access → **On**; set Guided Access passcode | Feature enabled | ☐ | ☐ |
| Open Soft Steps on **Talk** (AAC board visible) | Talk home, fixed 4×4 | ☐ | ☐ |
| Triple-click Side/Home → **Start** Guided Access | Session starts; Soft Steps stays foreground | ☐ | ☐ |
| Try Home, App Switcher, Control Center, notification pull | Blocked / unavailable while Guided Access is on | ☐ | ☐ |
| Soft Steps Lock-to-Talk + math gate alone (without Guided Access) | Soft deterrent only — not a substitute for Guided Access | ☐ | ☐ |
| End Guided Access with passcode | Exits cleanly; board state / 4×4 slots intact | ☐ | ☐ |

**Pass if:** child cannot casually leave Talk while Guided Access is active; caregiver can exit with the Guided Access passcode; core slots unchanged.

### 2c. Schools / clinics — MDM / Single App Mode (supervised fleets)

*Skip if you have no supervised MDM device. Soft Steps has **no** MDM of its own.*

| Step | Expected | Pass | Fail |
|------|----------|------|------|
| Device is **Supervised** (ASM/ABM + Jamf / Intune / similar) | Supervision visible in MDM | ☐ | ☐ |
| Single App Mode or Autonomous Single App Mode → Soft Steps (`com.softsteps.aac`) | Soft Steps is the only interactive app | ☐ | ☐ |
| MDM restricts erase / account changes per school policy | Matches site policy; Soft Steps does not enforce this | ☐ | ☐ |
| Talk usable offline under Single App Mode | AAC board works; no Soft Steps cloud login | ☐ | ☐ |

**Pass if:** MDM owns lockdown; Soft Steps remains usable as the pinned AAC app without claiming to be the MDM.

### 2d. Android — screen pinning

| Step | Expected | Pass | Fail |
|------|----------|------|------|
| Settings → Security (or Biometrics & security) → **App pinning / Screen pinning** → On | Feature enabled (OEM menus vary) | ☐ | ☐ |
| Open Soft Steps → Recents → **Pin** Soft Steps | Pin confirmation shown | ☐ | ☐ |
| Soft Steps Lock-to-Talk on | In-app grown-up chrome stays behind math gate | ☐ | ☐ |
| Try leaving Soft Steps | Requires unpin gesture + device PIN/password | ☐ | ☐ |
| Unpin → Talk still works offline | Board intact; no network required | ☐ | ☐ |

**Pass if:** pinning blocks casual escapes; caregiver can unpin with the device credential.

### 2e. Android Enterprise — Device Owner / lock task / kiosk

*Skip if unmanaged consumer device.*

| Step | Expected | Pass | Fail |
|------|----------|------|------|
| Device Owner / Android Enterprise enrollment | Device managed | ☐ | ☐ |
| Lock task / kiosk policy allows Soft Steps | Soft Steps launches into locked task | ☐ | ☐ |
| Factory reset / unknown sources restricted by **enterprise policy** (not Soft Steps) | Policy enforced by MDM/EMM | ☐ | ☐ |
| Talk usable offline in kiosk | Fixed 4×4; Speak works | ☐ | ☐ |

**Pass if:** enterprise policy provides the hard lock; Soft Steps does not claim Device Owner powers itself.

### 2f. Strict lock mode (hardened in-app lock — still needs OS pin)

Soft Steps strict lock is **not** unbypassable without Guided Access / screen pinning / MDM. Copy must stay honest.

| Step | Expected | Pass | Fail |
|------|----------|------|------|
| Grown-ups → **Enable strict lock…** → read honest limits → confirm → save recovery code | Code shown once; only salted hash stored; Talk opens locked | ☐ | ☐ |
| Grown-ups / More options / settings deep links (`/parent`, `/privacy`, `/talk/edit`) | Hidden or redirected to Talk | ☐ | ☐ |
| Short tap padlock | Does **not** unlock (math alone is not enough) | ☐ | ☐ |
| Press-and-hold padlock → PIN exit | Exits strict lock; 4×4 unchanged | ☐ | ☐ |
| Re-enable → fail PIN repeatedly | Escalating lockout survives reload / force-quit | ☐ | ☐ |
| Break-glass with recovery code after visible delay | Exits; usage integrity notes a break-glass count (no utterance text) | ☐ | ☐ |
| Speak + Medical / Emergency card while locked / locked-out | Always works; ignores tile cooldown | ☐ | ☐ |
| Best-effort OS pin (Android lock task / iOS GA request) or guidance | Attempts pin or shows clear Guided Access / pinning guidance | ☐ | ☐ |
| Losing PIN + recovery code | Documented path is clear app data (no cloud reset) | ☐ | ☐ |

**Pass if:** in-app exits are hardened; Speak/emergency never blocked; docs/UI never claim unbypassable kiosk.

### Quick regress after any OS lock test

- [ ] Core 4×4 ids/rows/cols unchanged  
- [ ] Speak still works  
- [ ] No Soft Steps account / cloud prompt  

---


## 3. Voices & audio (8 min)

1. Tap core tiles and **Speak** — OS TTS (or banked clip) is audible at arm’s length.
2. Grown-ups → voice / rate / volume: change rate and volume; Speak still intelligible.
3. **iPhone / iPad:** flip the hardware **Silent / Ring** switch both ways; confirm Soft Steps Speak still behaves as expected for classroom use (document actual OS behavior).
4. Hardware **volume** up/down while Speak plays — level changes; no crash.
5. Background Soft Steps 10s → return → Speak again.
6. Interrupt: start Speak, immediately tap another tile — prior utterance cancels.

**Pass if:** no blank hang; tiles still select if TTS is missing.

---

## 4. Scanning & switch access (10 min)

1. Grown-ups / Access → enable **switch scanning** on the Symbols surface.
2. Confirm highlight advances; Space / Select (or switch) activates the highlighted cell.
3. Confirm scanning does **not** claim to cover the keyboard-only surface.
4. If you have a Bluetooth / wired switch: map select and advance; complete one sentence → Speak.
5. Disable scanning — board returns to direct touch without rearranging the 4×4.

**Pass if:** scanning is usable for at least one full utterance; motor-planning slots unchanged.

---

## 5. Themes, symbol modes, dual-mode strip (6 min)

1. Edit Mode (math gate) → **Playful Bright** and **Minimalist Dark** — grid ids/rows/cols unchanged; Speak still reachable.
2. Symbol display: Cartoon → Text (and Photos if you have a Snap & Add image). Missing photos → text only.
3. On Talk (no gate): **Symbols · Keyboard · Mix** — build a mixed sentence → Speak; return to Symbols with the same 4×4.

**Pass if:** themes/modes never reshuffle core slots.

---

## 6. Offline / airplane mode (8 min)

1. Open Talk once so assets warm (or use a Cap build that ships symbols).
2. Enable **Airplane Mode** (Wi‑Fi + cell off).
3. Force-quit Soft Steps → reopen from the home icon.
4. Verify: Talk + Mulberry symbols, folders / QuickFires, TTS or banked clips, **no** sign-in or sync blocker.
5. Speak three tiles offline.

**Pass if:** full kid AAC path works with zero network.

---

## 7. Touch sizing & Speak reach (5 min)

1. With a finger (not a mouse), tap all 16 core slots — reliable hits, minimal neighbor misfires.
2. Speak + Clear reachable from a typical child grip in landscape.
3. Top-bar More / lock targets feel ≥ ~44–48 pt.

**Pass if:** a child-sized finger can drive Core Words without frustration.

---

## 8. Place detection permission (GPS) — optional grown-up feature

Soft Steps declares **coarse / when-in-use** location only. GPS is **off by default** and must **not** prompt at launch.

| Step | Expected | Pass | Fail |
|------|----------|------|------|
| Cold start Soft Steps from home icon; stay on Talk | **No** location permission prompt | ☐ | ☐ |
| Expand Context (if enabled) with GPS still off | Status says GPS is off; manual place chips work | ☐ | ☐ |
| Grown-ups unlock → Enable GPS (Context parental gate or Display & icons) | OS asks for approximate / when-in-use location **only after** this action | ☐ | ☐ |
| Deny permission | Talk / Speak / 4×4 still work; status explains denied; no crash | ☐ | ☐ |
| Allow permission → pick a place chip → **Save here as …** | Saved place label appears; UI shows **label**, not raw lat/lng | ☐ | ☐ |
| Airplane mode with GPS on | Matching still local; no network / upload attempt | ☐ | ☐ |
| Turn GPS off | Polling stops; Talk unchanged | ☐ | ☐ |

**Pass if:** permission is never requested at launch; Talk never blocks on location; Soft Steps never uploads coordinates.

---

## 9. Regression guards

- [ ] Core 4×4 **never rearranges** after theme, mode, import, or Guided Access.
- [ ] No child accounts / cloud login.
- [ ] Talk is home (no learning-games hub).
- [ ] Usage log only after Grown-ups gate.
- [ ] Location permission only after grown-up GPS opt-in (never at launch).

---

## Sign-off

| Device | OS | Build / commit | Tester | Date | Result |
|--------|----|----------------|--------|------|--------|
|        |    |                |        |      | Pass / Fail + notes |

Failures: screenshot + section number. Prefer attaching board+progress JSON when layout/TTS issues look content-related.

See also: `docs/DEVICE_TEST_CHECKLIST.md` (longer tablet script) and `docs/LAUNCH_QA.md`.
