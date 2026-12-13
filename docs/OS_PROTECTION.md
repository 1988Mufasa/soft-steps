# OS-level protection for Soft Steps (accurate limits)

Soft Steps’ math gate and Grown-ups PIN are a **soft deterrent** for curious kids. They are **not** device security. Soft Steps **cannot** block a factory reset, MDM wipe, or someone who can leave the app (DevTools, multitasking, browser chrome). Pair Soft Steps with the OS features below.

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

This blocks Home, multitasking, and control-center exits while active. Soft Steps’ Lock-to-Talk padlock only hides in-app grown-up chrome.

## Schools / clinics — MDM (Apple)

For supervised fleets (not consumer Screen Time alone):

- **Apple School Manager** (or Business Manager) + an MDM such as **Jamf**, **Microsoft Intune**, or similar.
- Put the iPad in **Supervised** mode.
- Use **Single App Mode** or **Autonomous Single App Mode** for Soft Steps.
- Restrict erase / Activation Lock / account changes via MDM payloads.

Soft Steps does **not** ship its own MDM profile and cannot supervise a device.

## Android — screen pinning

1. Settings → Security (or Biometrics & security) → **App pinning** / **Screen pinning** → On.
2. Open Soft Steps → Recents → pin Soft Steps.
3. Use Soft Steps Lock-to-Talk so in-app exits stay behind the math gate.
4. Unpin with the device gesture + device PIN/password.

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
| Lock-to-Talk + soft kiosk (trap casual Back) | Block factory reset or recovery erase |
| Point caregivers to OS checklists | Hold cloud accounts or remote wipe |

Keep an **encrypted local backup** (Grown-ups → Backup) before loans, OS upgrades, or MDM re-enrolls.

## Location / place detection (optional)

Soft Steps may request **approximate / when-in-use** location only after a grown-up enables GPS place detection. Soft Steps does **not** ask at launch, does not use Always / background location, and does not upload coordinates. Caregivers can leave GPS off forever — manual place chips still work. Pair OS privacy settings (iOS Location Services → Soft Steps → While Using; Android App permissions → Location → Approximate) with Soft Steps’ own GPS toggle.
