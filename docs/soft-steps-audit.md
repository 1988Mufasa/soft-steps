# Soft Steps AAC — full audit (PR #2)

**Branch:** `cursor/aac-first-home-5418`  
**PR:** https://github.com/1988Mufasa/soft-steps/pull/2  
**Audited:** Sunday, Dec 6, 2026 (America/Indianapolis)  
**Method:** code review of Talk / Admin / QR / speech / prefs / routing + headless Playwright at 1024×768, 1366×1024, 844×390.

**Invariants checked:** AAC-only shell, decluttered no-scroll Talk, fixed 4×4 core slots, offline / no accounts.

---

## Executive snapshot

Talk main is in good shape for an MVP demo: one-screen landscape board, floor-hold keeps the strip, EN↔ES swaps labels without moving slots, Regulate / VSD / reactions stay collapsed. Several speech and routing bugs were **fixed in this pass** (see below). Remaining risk is packaging polish, incomplete bilingual/VSD tooling, Web Speech / OS voice limits, and grown-up dashboard leftovers from the pre–AAC-only product.

---

## Fixed in this audit (pushed)

| Severity | Fix |
|----------|-----|
| **P0** | **AAC-only routing** — `/calm`, `/feelings`, `/schedule*`, `/stories`, `/meltdown`, `/check-in` now redirect to Talk (same as learning games). Care modules default **off** except `talk`. |
| **P0** | **Peer packs reachable** — pack UI checked before Topics page (was dead). Topics Calm/First–Then/Feelings stay on Talk (no legacy care routes). |
| **P0** | **Full Admin gate** — parental verify opens Admin (not Quick-Edit). Regulate FAB hidden while board locked; Calm tools no longer navigate away. |
| **P0** | **SessionGate** — removed ungated “I am a grown-up — continue”. |
| **P1** | **Age-band voices ignored on normal taps** — default EN path used `speakAacButton` without `voiceURI` / lang; now applies `voiceAgeBand` + babble volume. |
| **P1** | **Babble/phonics/ES path skipped custom voice-bank clips** — custom recordings play again on EN taps; ES / phonics / form overrides still force localized TTS. |
| **P1** | **Fatigue Assist** — applies `is-large`; never enables dwell from 0; short/abandoned taps feed heuristic (not stim cooldown); phonics off while babble. |
| **P1** | **Editor PIN** — `/talk/edit` always requires ParentLock PIN (math Quick-Edit session alone is not enough). |
| **P1** | **ES labels** on QuickFires / folders / search; search matches ES glossary. |
| **P1** | Dwell exclusive of press (no double-fire); reactions respect `soundOn`; Vite `geolocation=(self)`; Android/iOS camera/mic/location permission strings. |
| **P3** | Removed dead / confusing unlock-hold branch in `AacBoardLock`. |

Explorer deep-dives (internal): `internal/aac-talk-board-audit.md` ([Audit AAC Talk core](bc-09daec38-b6db-5779-89ab-d6dde3d5cba0)), `internal/aac-admin-sharing-audit.md` ([Audit Admin QR access](bc-66cd0caf-b216-539e-bd7e-585f21d0b89b)).

---

## 1. Bugs (prioritized)

### P0 — ship blockers
_None open after this pass (routing + speech regressions closed)._

### P1 — high impact

| ID | Area | Issue | Evidence / notes |
|----|------|-------|------------------|
| B1 | **Phonics UX** | “Highlight spelling while speaking” is **TTS-only** — no on-screen letter highlight. | Headless: no `.aac-phonics-hl`; `speakPhonics` sequences letter names then word (`calmAudio.ts`). |
| B2 | **Bilingual coverage** | ES map covers core + some fringe; QuickFires / Topics / peer packs / folders largely stay English when board is ES. | `AAC_ES_BY_ID` in `aacI18n.ts` is a small dictionary; unresolved ids fall back to EN label. |
| B3 | **VSD authoring** | Photo upload creates a scene with one generic “Look” hotspot; UI says “add hotspots later in Admin” but **Admin has no hotspot editor**. | `AacVsdPanel.onUpload`; no hotspot editor in `AacAdminPortal`. |
| B4 | **Sentence strip labels vs Speak** | Strip chips keep underlying button objects; display remaps via `resolveAacLabel`, but chip `label` field may still be EN in aria/save-gestalt paths. | `saveStripAsGestalt` joins `b.speak \|\| b.label` without `resolveAacLabel`. |

### P2 — medium

| ID | Area | Issue | Notes |
|----|------|-------|-------|
| B5 | **Repair menu** | “Repair” chip label not localized in ES; menu may overflow small phone landscape heights. | `AacFloorHoldBar` hardcodes `Repair`. |
| B6 | **Reactions** | SFX are oscillator stubs — fine offline, easy to confuse with “broken” audio vs laugh/sigh. | `aacReactions.ts` |
| B7 | **Fatigue Assist** | Auto mode stays on until manual dismiss; no auto-decay timer after a calm stretch. | `fatigueActive` only set true; toast force-off. |
| B8 | **Partner gate** | Partner toggle opens parental dialog (good); easy to miss that Model Mode vs Partner Mode are separate chrome. | Talk ⋯ menu |
| B9 | **Snap & Add discoverability** | Not in ⋯ menu — only inside Quick-Edit (intentional declutter, but SLPs hunt for it). | Headless menu scan |
| B10 | **Main bundle size** | ~1.1 MB JS chunk; PWA precache ~2.7 MB — slow first install on school Wi‑Fi. | Vite build warning |
| B11 | **Parent Dashboard care toggles** | Dashboard still exposes Calm / Feelings / Schedule / Stories toggles that **no longer route anywhere**. | `ParentDashboard.tsx` + App redirects |

### P3 — low

| ID | Area | Issue |
|----|------|-------|
| B12 | Gatekeeper | Dual-corner unlock needs real multi-touch; desktop mouse path is hold + challenge only (documented). |
| B13 | Cap app id | `capacitor.config.ts` still `com.softsteps.learn` (learning-era id). |
| B14 | CSP / YouTube | Security doc mentions YouTube Kids frames; AAC-only may not need that allowlist long-term. |

---

## 2. UX polish (decluttered Talk kept)

| Priority | Suggestion |
|----------|------------|
| High | Add a single **grown-up “Tools” sheet** entry labels: Snap & Add, QR, Access, VSD — still behind gate; avoid burying Snap only under Quick-Edit. |
| High | Expand **ES glossary** for QuickFires + peer packs (same ids/slots). |
| Medium | Phonics: flash letters in the Speak strip or a one-line caption under the spoken tile. |
| Medium | Babble mode: tiny persistent “soft volume” chip so partners know taps are quiet (Speak still full). |
| Medium | Fatigue toast: auto-clear after N successful activations; keep manual override. |
| Medium | Hide or relabel obsolete **Parent Dashboard care modules** (or deep-link into Talk Regulate / First–Then). |
| Low | Localize Floor-hold “Repair” + reaction labels; soften emoji-only chrome for older teens. |
| Low | VSD sample scenes: real playground/snack photos (SVG/emoji placeholders read as “toy” UI). |
| Low | Code-split Admin / jsPDF / QR so kid Talk first paint stays lean. |

**Verified OK (headless):**
- No page scroll at 1024×768, 1366×1024, 844×390 with default declutter prefs.
- 16 core cards; Hold on does **not** clear strip; Repair has 3 items; ES shows Yo/Quiero and keeps strip chips.
- Context / Topics / QuickFires / Regulate / VSD + upload control open.
- Even with Context + Gestalt + First–Then + Reactions forced on at 1366×1024, no document scroll (tight; avoid enabling all on phones).

Audit screenshots: `media/aac-audit-repair-menu.png`, `aac-audit-vsd.png`, `aac-audit-topics.png`, `aac-audit-phone-landscape.png`, `aac-audit-chrome-on.png` (and related).

---

## 3. Feature gaps (MVP vs next)

| Area | Now | Better next |
|------|-----|-------------|
| **Floor-hold / repair** | 3 hold chips + 3 repair lines | Partner-facing “I’m listening” ACK; custom repair phrases |
| **Bilingual** | EN↔ES one-tap | More langs; per-folder translations; mid-sentence code-switch chip on strip |
| **Fatigue / babble** | Heuristic + soft volume | IMU / dwell-miss curves; separate “stim tap” vs “intent tap” |
| **VSD** | 2 samples + photo + 1 hotspot | Grown-up hotspot painter; fringe suggestions from photo region |
| **Voices** | Age-band Web Speech pick | Documented OS install guides; optional on-device recorded age banks |
| **Reactions** | 5 synth SFX | Short licensed local clips; volume vs Speak independence |
| **Phonics** | Letter-name TTS | Grapheme→phoneme map; strip highlight; literacy folders |
| **Motor / access** | Touch-exit, dwell, edge pad, scan | Real eye-gaze hardware; switch jack |
| **QR / team** | Multi-QR folders, optional short audio | Local Wi‑Fi / Nearby for big boards |
| **IEP / usage** | On-device PDF + affirming log | Therapist export templates only (still offline) |
| **PWA / Capacitor** | Vite PWA + Cap Android/iOS scripts | Store listing, AAC-specific app id, Guided Access cookbook in-app |

---

## 4. Security & privacy

| Status | Item |
|--------|------|
| Good | No accounts / cloud sync for AAC boards; QR + JSON stay device-local. |
| Good | Parent PIN = PBKDF2 hash; session short-lived; editor gated. |
| Good | Photos never embedded in QR; audio only when chunk budget allows. |
| Good | IEP PDF generated on-device (jsPDF). |
| Watch | GPS “here” places require grown-up gate — keep consent copy obvious. |
| Watch | Voice-bank / VSD photo data URLs inflate `localStorage` / Indexed paths — add storage warnings before large uploads. |
| Watch | Gatekeeper is kid-friction, not cryptographic; determined kids may still reach Quick-Edit if challenge is set to easy. |
| Watch | Parent Dashboard still suggests care modules; after AAC-only redirects those toggles are dead ends (confusion, not a data leak). |
| Doc | Web Speech / OS voice packs, `BarcodeDetector`, multi-touch corners, no eye-gaze — already noted in overview; keep next to Voice / Access UI. |

See also: `docs/soft-steps-security.md` (payments none, PIN hashing).

---

## 5. Ship readiness

| Gate | Status |
|------|--------|
| Build / `tsc` | Pass |
| Decluttered one-screen Talk | Pass (default layoutVersion 3) |
| Core slots fixed on merge | Pass (`mergeAacLibrary` preserves preset row/col) |
| AAC-only routes | Pass after this fix |
| Offline / PWA | Precache works; first download heavy |
| Capacitor | Scripts present; app id / splash still “learn”-era; needs device QA |
| Store screenshots / overview | Present for prior waves + wave 3 |
| Automated tests | No dedicated AAC e2e suite in repo — rely on manual / headless scripts |
| Voice quality | **Hardware-bound** — cannot ship true aging voices |

**Verdict:** Ready for **closed pilot / PR review** as an offline AAC Talk MVP. Not yet “App Store polished”: cut Parent care dead-ends, expand ES + VSD editor, code-split, device-test Capacitor, and add phonics highlighting before wide classroom rollout.

---

## Voice / hardware limits (restate for pilots)

- Age-band and Spanish voices depend on **installed OS / browser TTS packs**; Soft Steps only ranks what’s present.
- Prosody = pitch / rate / volume only (no true emotion modeling beyond GLP mood prefs).
- Phonics uses **letter names**, not IPA phonemes.
- Reaction SFX are local Web Audio stubs.
- Eye-gaze and hardware switches are future; Access panel should keep saying so.
- QR camera import needs Chromium `BarcodeDetector` + permission; else paste JSON.

---

## Suggested next engineering order

1. ES coverage for fringe + peer packs; gestalt save uses localized speak.  
2. VSD hotspot editor in Quick-Edit / Admin.  
3. Phonics visual highlight.  
4. Parent Dashboard AAC-only cleanup + Capacitor app id / icons.  
5. Code-split Admin/PDF/QR; add a small Playwright smoke for strip / ES / floor-hold / routes.
