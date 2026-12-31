# Soft Steps

**Autism AAC communication device** for non-verbal children (ages 3–18) and adults (Capacitor iOS/Android + Home Screen install). Offline after install. Browser preview is for development only. Guided setup presets cover Kid / Early Communicator, Adult / Literate (keyboard-first), and Adult Symbol / Aphasia; caregivers can still fine-tune age bands or adult communication levels. Dual-mode Talk builds sentences with symbols, an offline QWERTY keyboard, or a mix. A grown-up-only usage log tracks sessions, messages spoken, and active time on-device.

Soft Steps is **not** a learning / school-games app.

## Demo

- Preview: `http://127.0.0.1:4173/`
- Parent PIN (Grown-ups): **1234**
- One-time **$9.99 USD** paid download · no subscriptions · no in-app purchases / no in-app payment collection (see [`PRICING.md`](./PRICING.md))

```bash
git clone https://github.com/1988Mufasa/soft-steps.git
cd soft-steps
chmod +x scripts/run-local.sh
./scripts/run-local.sh
```

Healthy boot prints Vite ready + `Local: http://127.0.0.1:5173/`. Leave Terminal open. On failure, paste the full Terminal output.

## App shape (AAC only)

| Route | Role |
|-------|------|
| **`/`** | **Talk board** — only kid home (Core Words, Speak/strip/Clear, folders, QuickFires, Topics) |
| `/talk/edit` | Grown-up AAC editor (PIN) |
| `/parent`, `/parent/dashboard` | Grown-ups AAC setup (PIN) |
| `/privacy` | Privacy policy |
| `/schedule/*` `/check-in` `/feelings` `/calm` `/meltdown` `/stories` | **Redirect to Talk**. First–Then, body check, feelings, and calm live on the Talk board |
| `/abc` `/hub` `/online` `/videos` … | **Redirect to Talk** (former learning surfaces) |

Kids always land on Talk. There is no hub that markets learning modules.

## Talk board

- Landscape tablet-first, fixed 4×4 Fitzgerald grid — **fits the viewport with no page scroll** (tested 1024×768, 1366×1024, phone landscape). Keyboard / Mix surfaces are additive; symbol-grid modes keep the fixed core guarantee.
- Dual-mode strip: Symbols · Keyboard · Mix switch under Speak/Clear (user-reachable, no caregiver gate). Offline predictive text + adult quick-phrase banks (medical / workplace / social / small talk). Per-button symbol on/off for literacy (grown-up session).
- Progressive masking with **Grow** (child) and **Simplify** (fatigue / ALS / dementia) directions — motor-planning lock always on; slots never move. Mask paint / Grow / Simplify require **Everyday** (not an active mood) so the Everyday snapshot cannot drift. Voice banking requires explicit local consent; clips ride in encrypted backup. **Tuning & Access**: switch scanning, dwell/touch, classroom volume boost, same-tile cooldown (throttles symbol re-taps only — sentence Speak and the emergency card always speak immediately; boost does not unblock a cooling-down tile). **Display & icons**: high-contrast / large targets, symbol set, GPS, honest head-tracking / eye-gaze limits (OS Switch Control / Switch Access only — no webcam tracker).
- **Mood / environment quick-switch** (user-reachable): Everyday · School/Work · Tired/Sensory/Pain · Medical/Emergency. Shared-device friendly; masks + fringe context change; core 4×4 never rearranges; Medical opens a high-contrast emergency card.
- First viewport = one calm board: Speak | strip | Clear + **self-advocacy strip** + left nav (Back / Core Words / QuickFires / Topics) + core 4×4 + Regulate FAB (works while locked). Talk always shows the full master 4×4 — legacy smaller `gridLayout` values no longer hide core cells.
- **Collapsed by default** (⋯ everyday: Grown-ups / context / Regulate / **Edit Mode…**). Snap & Add, themes, masks, Partner, Tuning & Access live in the gated Edit Mode drawer — Talk stays distraction-free. Find-symbol add and VSD upload/edit require the grown-up math session; Guided Access tips from a lock attempt are read-only (toggles only after Edit Mode / Parent tools).
- Topics (AAC only): Phrases, First/Then, Body check, Feelings, Calm, Big grid, About me, Excuse me — **no Learn games folder**
- Motor-planning slots, mask/stage, Model mode, word forms, parental gate, board lock
- Display themes: **Playful Bright**, Calm Light, Softer palette, High contrast, Sensory Dark, **Minimalist Dark** (stack with high-contrast / large-target toggles). Symbol display per user: cartoon (Mulberry CC BY-SA offline), real photos (user photos only — no stock pack; missing → text), or text-only. Presets default sensibly (Kid → playful/cartoon; Adult Literate → minimalist/text; Adult Symbol → photos) and stay changeable in Edit Mode.
- **Contextual prompts** (not onboarding): after **3 spoken sentences** (`prefs.spokenSentenceCount`), each tip surfaces once and never again after dismissal — (a) Guided Access / screen pin kit on first padlock tap, (b) “Add Mom/Dad photo” in People, (c) Tuning & Access (scanning, dwell, volume boost, anti-spam cooldown).

Screenshots: `media/aac-main-fit-screen.png`, `media/aac-main-decluttered.png`, `media/aac-device-core.png`, `media/aac-main-screen-calm-light.png`

## Removed vs kept (AAC device cut)

**Removed from kid product surfaces**
- Learn games folder on Topics
- ABCs, shapes, colors, numbers, foods games, sign-language lessons
- Learning videos, interest rewards, social-cues practice, Extra games / Online hub
- `/hub` More-tools marketing home (redirects to Talk)
- Grown-ups toggles for practice modules / extra games / practice streaks

**Kept**
- Talk AAC board, folders, QuickFires, Phrases/scripts, Mulberry, photo/custom tiles
- First–Then, body check, feelings check-in, Calm / Meltdown
- Model mode, mask/unmask, word forms, parental gate, lock-to-AAC, sensory themes, profiles, export/backup, offline

Game page files may still exist in the repo but are **unlinked** (routes redirect home). `AacLearnPanel` / learn destinations deleted.


## Privacy & security

- Sensitive data (message history, check-ins, session notes, photos, voice clips, birth dates, coordinates) is AES-GCM encrypted on device. The key lives in the iOS Keychain, Android Keystore, or a non-extractable WebCrypto key. Details and limits: [`SECURITY.md`](./SECURITY.md).
- Message history, session notes, check-in sentences, and the usage log need the Grown-ups PIN. The grown-up session ends when the app is backgrounded.
- Unencrypted exports show a warning first. New encrypted backups need a passphrase of at least 12 characters.
- Soft Steps is not a HIPAA covered service and makes no HIPAA compliance claim.

## Therapist features (shipped on device)

Working offline UI on Talk (core motor-planning slots **never move**):

- **Context bar (environment-aware)** — always on Talk (one-tap Hide/Show):
  - **Time bucket** auto from device clock (Morning / Meal / Afternoon / Evening / Night) with live refresh
  - **Partner said** field + optional Mic (Web Speech) boosts matching fringe words in the bar only
  - **GPS** parental-gated, OFF by default; Cap builds declare **coarse / when-in-use** only (no fine, background, or Always). Soft Steps asks after grown-up opt-in — never at launch. Manual place chips always work. Location is matched on-device to favorite place labels and never uploaded
  - Manual place chips still work; core 4×4 never moves
  - **Built-in fringe packs** (no programming required): Zoo includes giraffe/penguin/lion/elephant/tiger/monkey… + ticket/map/snack; also Park, School, Meal, Home, Play, Bedtime, Store/Out — Mulberry symbols when available, emoji fallback. Custom words still optional later.
  - Screenshot: `media/aac-context-zoo-pack.png`
  - Screenshots: `media/aac-context-time-bucket.png`, `media/aac-context-partner-boost.png`, `media/aac-context-place-zoo.png`
- **Speech → AAC map** — Web Speech Recognition when available; grown-ups teach approximation → clear phrase (on-device only, no cloud voice training). Unsupported browsers get typed maps + TTS.
- **Board JSON export/import** — offline share (no accounts). Unencrypted; warns first.

Screenshots: `media/aac-therapist-context-gestalt.png`, `media/aac-therapist-context-meal.png`, `media/aac-therapist-regulation.png`

## AAC MVP wave (PR #2) — offline, no accounts

Core 4×4 motor-planning slots **never auto-rearrange** on updates, new words, packs, QR import, symbol/text slider, or masking.

| Feature | MVP behavior | Screenshot |
|---------|--------------|------------|
| **Partner coaching** | Parental-gated Parent/Teacher Mode; soft pulse on current target + dashed outline on next 3–5 path words during snack/play routines; minimal kid distraction | `media/aac-mvp-partner-pulse.png` |
| **QR board sharing** | SLP picks custom folder (e.g. Field trip) → single QR or multi-QR chunks (~900 chars/page). Parent scans with device camera (`BarcodeDetector` where available) or pastes JSON. Photos/voice stripped from QR payload. Large boards → use Edit JSON share. No login/cloud. Nearby Wi‑Fi transfer not built (JSON/QR only). | `media/aac-mvp-qr-share.png` |
| **Native GLP / NLA** | Tone bar: Excited, Mad, Whisper, Question (+ Neutral/Calm/Frustrated). Mic records local audio onto a gestalt; optional short local video (≤8s, WebM; hardware/browser may refuse). ✂ splits gestalt into visual child chips **without deleting** the original. Recorded clip plays instead of TTS when present. | `media/aac-mvp-glp-tones.png`, `media/aac-mvp-core-first-then.png` |
| **Regulate corner** | Persistent **Regulate** FAB → dim/declutter board with 6 high-contrast tiles: Too loud, Need a break, Help, Don't touch, All done, Stop. Core paused, not moved. | `media/aac-mvp-regulate-corner.png` |
| **First–Then** | Collapsible First–Then / visual schedule **inside Talk** (not a separate app) | `media/aac-mvp-core-first-then.png` |
| **Masking** | Menu → Swipe-mask vocabulary: paint across tiles to dim/hide; Clear all masks; positions stay | `media/aac-mvp-mask-symbol-text.png` |
| **Motor access** | Touch-exit (activate on lift), dwell, edge/palm dead zones (12/24/40px), tremor cooldown, scanning. Access panel documents eye-gaze as future hardware. | Access panel + edge pad CSS |
| **Age 3–18** | Symbol↔Text slider (slots unchanged). Mature icon preference = Mulberry display mode. Peer packs on Topics: Playground banter, Gaming, Funny reactions (bruh / no way / my turn…) | `media/aac-mvp-peer-packs-topics.png`, `media/aac-mvp-peer-playground.png` |

## AAC MVP wave 2 — gatekeeper, roles, data, team sync

| Feature | MVP behavior | Screenshot |
|---------|--------------|------------|
| **Kid-safe lock** | Tap padlock → simple **add/subtract** math check with **easy/medium/hard** difficulty (default hard) | `media/aac-mvp-admin-gatekeeper.png` |
| **Two-tier grown-up UI** | **Quick-Edit** overlay on Talk (mask presets, coaching, pause log, Snap & Add). **Full Admin** portal tabs: Reports, Gatekeeper, Motor, Team sync, Customize | `media/aac-mvp-quick-edit.png`, `media/aac-mvp-admin-reports.png` |
| **Mask Mode + presets** | Eye icons + tap/drag; presets: Starter Core 8–12, GLP Stage 1, Sensory/Meltdown, Clear. **Ghost** vs **Blank** hidden tiles | `media/aac-mvp-mask-mode-eyes.png` |
| **Snap & Add** | 3-step: type → Mulberry auto or camera photo → TTS emotion / mic record. Fringe only — core never moves | `media/aac-mvp-snap-add.png` |
| **Script-to-Chunk** | ✂ visual split keeps original; 📁 creates linked custom subfolder of chunk words | GLP bar on Talk |
| **Motor sandbox** | Live preview: press vs release, dwell, repeat lockout, edge dead-zone padding | `media/aac-mvp-motor-sandbox.png` |
| **Affirming data** | Partner/Model presses logged as `partner` vs `child`; scripts/chunks/singles; search-miss + unmask-need; regulation by hour. **Pause data logging** on Talk. Local **IEP PDF** 30/90 day (jsPDF, download only) | Admin → Reports |
| **QR + audio** | Optional short audio in QR when it still fits (else stripped + multi-QR). Photos never in QR | Team sync / QR panel |
| **Weekly coaching** | Bath / Snack / Playground / Bedtime prompts highlight target words ~10 min for parents | `media/aac-mvp-coaching-bath.png` |

## AAC MVP wave 3 — repair, bilingual, fatigue, VSD, voices

Keeps decluttered one-screen Talk; core slots never move.

| Feature | MVP behavior | Screenshot |
|---------|--------------|------------|
| **Floor-hold + repair** | Compact Hold on / Wait / I have something — speaks **without clearing** the strip. Repair menu: That’s not what I meant / Listen again / I’m joking | `media/aac-mvp-floor-hold.png` |
| **EN↔ES code-switch** | One-tap **ES/EN** on Talk; same grid spots; labels + TTS lang swap; strip keeps chips (labels refresh) | `media/aac-mvp-bilingual-es.png` |
| **Fatigue Assist** | Heuristic on rapid blocked/miss taps → widen edge pad / dwell / targets (slots unchanged). Manual force on/off in ⋯ | toast when active |
| **Babble / stimming** | Soft volume on exploratory tile taps; **Speak** stays full room volume | ⋯ menu |
| **VSD + grid** | Playground + snack sample scenes with hotspots → core/fringe suggestions under scene; grown-up photo upload (local) | `media/aac-mvp-vsd-playground.png`, `media/aac-mvp-vsd-hotspot.png` |
| **Age-band voices** | young / child / teen picks best available Web Speech voice (OS packs limit true aging) | ⋯ Voice: … |
| **Reactions & sounds** | Optional strip: laugh / sigh / groan / gasp / silly (local Web Audio) | `media/aac-mvp-reactions.png` |
| **Phonics bridge** | Optional sound-out letters then word while speaking singles | ⋯ Phonics |

## AAC device upgrades (six) — PR #5

Keeps decluttered one-screen Talk; core motor-planning slots **never rearrange**. Offline / no cloud accounts.

| # | Feature | Behavior |
|---|---------|----------|
| 1 | **Voice banking** | Grown-ups record short local clips for core (+ optional fringe). Speak/tap prefers banked clip over OS TTS when present. Manage/delete in Editor / Full Admin → Voice banking. |
| 2 | **Find / recent strip** | Search icon opens a thin strip on Core. Search or recent-word chips add to the sentence strip without leaving Core or moving slots. Hidden when closed. |
| 3 | **Message history** | Last spoken utterances keyed by profile (encrypted on device). ⋯ → Edit Mode → Message history (PIN): re-speak, clear, pause logging. No upload. |
| 4 | **Scanning / switch** | Linear or row→column auto-scan; Pause; Space/Enter/Select. Access panel documents the single-switch path. Touch-exit / dwell / edge pads unchanged. |
| 5 | **Backup restore UX** | **Board + progress** JSON (Admin Team sync + Grown-ups), unencrypted, with a warning first; accepts legacy board-only JSON too. Use the encrypted full-app backup for personal or health-related content. |
| 6 | **Store packaging** | `npx cap sync` after build; `docs/STORE_PACKAGING.md` has TestFlight + Play Internal steps Daniel runs on a Mac (no Apple/Google credentials in cloud). |

Also: partner ASR lang tracks board EN/ES; ES word-form tables for common core ids.

## Parent / SLP feature wave — UX, advocacy, voices, lock, display

Same invariants: AAC-only Talk, no-scroll landscape board, fixed 4×4 core, offline / no cloud accounts, COPPA-safe. Cross-device = local JSON/QR restore (no login).

| Theme | What landed |
|-------|-------------|
| **1. Faster grown-up UX** | Quick-Edit leads with Partner / Model / coaching; ⋯ menu flattened (primary actions + More tools…); Snap & Add from top bar |
| **2. Snap & Add** | Photo-first + **Save now** (skip mic); 📷 on Talk when unlocked; fringe only |
| **3. Cross-device / offline** | Full Admin + Grown-ups **Copy to another device** handoff (phone/tablet/home/school); QR blurb; PWA offline after install |
| **4. Self-advocacy** | Always-on advocacy strip + Regulate + QuickFires: *I don't want to*, *Leave me alone*, *I need space*, *Bathroom*… Core 4×4 unchanged |
| **5. Voices** | Kid-aged / expressive / regional (US·UK·AU·ES) picks in VoicePicker + voice bank; OS pack limits documented |
| **6. Builders + GLP** | Talk path toggle: Word builders / Gestalt scripts / Both (gestalt chrome only when needed) |
| **7. Lock & anti-stim** | Soft kiosk traps Back + Escape; stim dampening gentle/strong; Regulate FAB while locked; Guided Access kit updated |
| **8. Sensory display** | Four themes with one-tap cycle on Talk + Grown-ups / Quick-Edit chips |

### Known limits
- Soft kiosk is **not** MDM — still need iOS Guided Access / Android pin to block Home and videos.
- Web Speech cannot ship true aging / regional packs; empty region falls back to Auto.
- QR still strips photos; large boards use JSON package.
- No cloud accounts / sync.

## AAC next six — lock kit, voice, routines, replay, symbols, autosave

Same invariants: AAC-only Talk, no-scroll landscape board, fixed 4×4 core, offline / no accounts, COPPA-safe local storage.

| # | Feature | Behavior |
|---|---------|----------|
| 1 | **Home-screen / Guided Access kit** | Grown-ups kit: iOS Guided Access + Android screen pin steps + soft in-app kiosk. **Lock-to-Talk launch** opens board already locked; soft kiosk traps casual Back while locked (not MDM). |
| 2 | **Rate & volume per profile** | Kid Speak rate/volume persist on each child profile; grown-up gated defaults in Grown-ups + Editor. Classroom boost still forces full room volume on Speak. |
| 3 | **Topic folders by routine** | Topics → Morning / School / Meal / Bedtime fringe packs. Core slots never move. |
| 4 | **Partner modeling log replay** | Last ~5 adult model sequences (local). ⋯ → Partner model replay for coaching. |
| 5 | **Offline symbol search** | Topics / ⋯ → Find Mulberry by meaning/tags/text offline; add to Family fringe only. |
| 6 | **Crash-safe autosave + storage warning** | Debounced board draft + crash-pending flag; restore prompt after abrupt close. Warns when voice clips / photos fill device storage. |

### Cheap polish in this wave
- Richer local reaction SFX (Web Audio)
- Sample VSD photos (`/vsd/playground.svg`, `/vsd/snack.svg`)
- Android `allowBackup=false` + data extraction rules (documented in `docs/SECURITY.md`)
- Mulberry first-run precache of common AAC aliases into Cache API

### Hardware / browser limits (documented in UI)

- **No eye-gaze** hardware or fake calibration.
- **Web Speech** prosody is device-voice limited (pitch/rate/volume only). Spanish/EN voices and age-band picks depend on **installed OS / browser voice packs** — Soft Steps cannot ship true aging voices.
- **QR camera import** needs Chrome/Edge `BarcodeDetector` + camera permission; otherwise paste QR JSON.
- **Video on gestalts** needs mic/camera permission; some browsers only store short WebM locally; large data URLs can fill device storage — keep clips short.
- **QR size**: ~900 chars/chunk; short audio only when under multi-QR budget (≤8 pages); photos never embedded — use JSON backup for large boards.
- **IEP PDF** generated fully on-device; Soft Steps does not email or upload it.
- Adult Communication Lock unlock is a tap + math check (no press-and-hold).
- Phonics uses letter names from the active TTS engine (not full IPA).
- Reaction SFX are synthesized locally (not studio libraries).
- No cloud accounts, no upload.

### Deferred
- Realtime cloud collaborative editing / accounts
- Always-on GPS without grown-up consent / cloud reverse-geocode accounts
- Real eye-gaze calibration / hardware
- Local Wi‑Fi / Nearby Share for oversized boards (use multi-QR or JSON file today)
- Cloud ML personalization of dysarthric speech
- Server-side IEP delivery / insurance portals

## Audit (PR #2)

Remediation wave closed audit items 1–5 (phonics letter highlight, fuller ES, VSD hotspot editor, Parent Dashboard AAC-only, `com.softsteps.aac` + leaner first load) plus gated ⋯ tools and QR encoded-size budget — see audit doc.


Full prioritized audit (bugs / UX / gaps / security / ship readiness): [`docs/soft-steps-audit.md`](./soft-steps-audit.md) (store copy under Project docs).

## History

- Current branch: `main`
- Prior: `cursor/parent-slp-feature-wave-c5b3` · https://github.com/1988Mufasa/soft-steps/pull/7
- Prior merged: `cursor/aac-next-six-da69` · https://github.com/1988Mufasa/soft-steps/pull/6
- Prior: `cursor/aac-device-upgrades-62fd` · https://github.com/1988Mufasa/soft-steps/pull/5
- Prior AAC MVP: `cursor/aac-first-home-5418` · https://github.com/1988Mufasa/soft-steps/pull/2
- CI: `.github/workflows/ci.yml` and `.github/workflows/ios-simulator.yml`
- Capacitor: `npm run mobile:ios` / `mobile:android` — Daniel signs on Mac (`docs/STORE_PACKAGING.md`)

## Key paths

- Talk board: `src/pages/care/TalkAac.tsx`
- Advocacy strip: `src/components/AacAdvocacyStrip.tsx`
- Device handoff: `src/components/AacDeviceHandoff.tsx`
- Quick-Edit / Snap & Add: `src/components/AacQuickEditPanel.tsx`, `AacSnapAddWizard.tsx`
- Lock kit: `src/components/GuidedAccessGuide.tsx`
- Voices: `src/audio/voices.ts`, `src/components/VoicePicker.tsx`
- Prefs / themes: `src/data/aacPresets.ts`
- Grown-ups: `src/pages/ParentDashboard.tsx`
- Store packaging: `docs/STORE_PACKAGING.md`
- Routes: `src/App.tsx`
