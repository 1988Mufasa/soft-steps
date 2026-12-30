# OS-level protection for Soft Steps (accurate limits)

Soft Steps’ math gate, Grown-ups PIN, and **strict lock mode** are a **hardened in-app deterrent** for curious kids. They are **not** full device security. A web/Capacitor app **cannot** fully stop a user from leaving Soft Steps without OS support (Guided Access, Android screen pinning, or MDM single-app mode). Soft Steps **cannot** block a factory reset, MDM wipe, or someone with DevTools / multitasking / browser chrome. Never treat Soft Steps alone as an unbypassable kiosk. Pair Soft Steps with the OS features below.

## iPad / iPhone — Screen Time

1. Open **Settings → Screen Time**.
2. If needed, set a **Screen Time passcode** that is different from the device passcode and known only to caregivers.
3. Open **Content & Privacy Restrictions** → turn **On**.
4. Under restrictions, set:
   - **Passcode Changes** → **Don’t Allow**
   - **Account Changes** → **Don’t Allow**
5. Optionally restrict installing/deleting apps and iTunes / App Store changes.

**What this helps with:** makes it harder for a child to change Apple ID settings or the device passcode from Settings, and can hide some erase/account paths behind the Screen Time passcode.

**Limits (do not overclaim):**
- Does **not** prevent every reset path (for example some recovery / Finder / iTunes erase flows, or another adult with the Screen Time passcode).
- Exact menu names vary by **iOS / iPadOS version**.
- Soft Steps itself does not enforce Screen Time.

Also enable **Guided Access** (Settings → Accessibility → Guided Access) and lock Soft Steps on Talk. See the in-app Guided Access kit.

## iPad / iPhone — Guided Access

1. Settings → Accessibility → Guided Access → On (set a passcode).
2. Open Soft Steps on the Talk board.
3. Triple-click Side (or Home) → Start Guided Access.
4. End only with the Guided Access passcode.

This blocks Home, multitasking, and control-center exits while active. Soft Steps’ Lock-to-Talk padlock and **strict lock mode** only harden in-app exits (Grown-ups chrome, deep links, math-only unlock). Soft Steps may best-effort request a Guided Access session where the platform permits (often MDM); otherwise use the manual triple-click flow.

## Schools / clinics — MDM (Apple)

For supervised fleets (not consumer Screen Time alone):

- **Apple School Manager** (or Business Manager) + an MDM such as **Jamf**, **Microsoft Intune**, or similar.
- Put the iPad in **Supervised** mode.
- Use **Single App Mode** or **Autonomous Single App Mode** for Soft Steps.
- Restrict erase / Activation Lock / account changes via MDM payloads.

Soft Steps does **not** ship its own MDM profile and cannot supervise a device.

## Android — screen pinning

1. Settings → Security (or Biometrics & security) → **App pinning** / **Screen pinning** → On.
2. Open Soft Steps → Recents → pin Soft Steps (or enable **strict lock mode**, which best-effort calls `startLockTask` when the OS allows it).
3. Use Soft Steps Lock-to-Talk / strict lock so in-app exits stay behind PIN (strict) or the math gate (ordinary lock).
4. Unpin with the device gesture + device PIN/password. Strict lock exits with long-press + Grown-ups PIN or the one-time recovery code — not the math gate alone.

Menu paths vary by OEM (Samsung, Pixel, etc.).

## Android Enterprise — Device Owner / kiosk

For schools and clinics that manage devices:

- Enroll as **Device Owner** (Android Enterprise).
- Use **lock task mode** / kiosk policies so only Soft Steps (or an approved allow-list) runs.
- Restrict factory reset and unknown sources via enterprise policy.

Soft Steps cannot become Device Owner by itself and cannot block factory reset on an unmanaged phone/tablet.

## Soft Steps app limits (honest)

| Soft Steps can | Soft Steps cannot |
|----------------|-------------------|
| Math / PIN soft gate for Edit Mode & Grown-ups | Replace Guided Access / MDM |
| Lock-to-Talk + soft kiosk (trap casual Back) | Fully stop leaving the app without OS pin |
| **Strict lock mode** (hide Grown-ups, block deep links, PIN/recovery exit, persisted lockout) | Claim an unbypassable kiosk |
| Best-effort `startLockTask` / Guided Access session request | Block factory reset or recovery erase |
| Point caregivers to OS checklists | Hold cloud accounts or remote wipe / remote unlock |

**Strict lock recovery:** Soft Steps shows a one-time recovery code when enabling strict lock and stores only a salted hash **on this device** (never in backups/exports). Break-glass exit waits **30 seconds** before confirm. If Android `startLockTask` / iOS Guided Access request fails, **in-app strict lock still stays on** and Soft Steps shows pinning guidance — enable is not refused. Android reports pin success only when `ActivityManager` lock-task state is pinned or locked after `startLockTask`; a non-throwing call is not treated as OS pin. Losing both PIN and recovery code means clearing Soft Steps app data. There is no cloud backdoor.

Keep an **encrypted local backup** (Grown-ups → Backup) before loans, OS upgrades, or MDM re-enrolls.

## Location / place detection (optional)

Soft Steps may request **approximate / when-in-use** location only after a grown-up enables GPS place detection. Soft Steps does **not** ask at launch, does not use Always / background location, and does not upload coordinates. Caregivers can leave GPS off forever — manual place chips still work. Pair OS privacy settings (iOS Location Services → Soft Steps → While Using; Android App permissions → Location → Approximate) with Soft Steps’ own GPS toggle.
