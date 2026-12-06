# Soft Steps — launch QA checklist

Run on a real **iPhone** and **Android** device before TestFlight / Play Internal.

## Install & shell
- [ ] Add to Home Screen (iOS Share → Add to Home Screen; Android Install / A2HS)
- [ ] Open from home icon (standalone), not the browser tab
- [ ] Splash / icon look correct
- [ ] Install banner camera/mic checklist → allow permissions

## Security
- [ ] First Grown-ups unlock with `1234` forces **Set your PIN** before other tools
- [ ] New PIN cannot be `1234`; confirm must match
- [ ] Wrong PIN 5× locks out; refresh does not clear lockout
- [ ] Idle ~5 min on Grown-ups → redirected to PIN gate
- [ ] Routine builder requires PIN (no math/hold shortcut)

## Core kid path
- [ ] Today’s path: First / Then → practice → Calm
- [ ] Weekly theme banner links work (foods kind / story / videos)
- [ ] Quiet calm / Meltdown Mode opens
- [ ] Quiet mode (Grown-ups) mutes celebrations + softens motion/colors

## Photos & storage
- [ ] Story photo, AAC photo, routine step photo — camera or library
- [ ] Oversized photos resize or show a clear error (no crash)
- [ ] Encrypted backup download + restore with PIN
- [ ] Restore keeps current device PIN

## Videos & offline
- [ ] Offline topic lessons play without Wi‑Fi
- [ ] Learning videos: offline topic lessons only (no YouTube Kids)
- [ ] Airplane mode: Home, Talk, Extra games (mix/timer/match) all usable
- [ ] Extra games hub never blocks for “needs Wi‑Fi” / no sync demo
- [ ] No billing / purchase screens anywhere in the app

## Profiles & content
- [ ] Add sibling profile; progress stays separate
- [ ] Sign language shows ASL‑inspired disclaimer
- [ ] Caregiver onboarding banner dismisses once

## AAC Talk board
- [ ] Talk main screen (landscape tablet): top bar + Speak | strip | Clear + left orange nav (Back / Core Words / QuickFires / Topics) + fixed 4×4 grid, no page scroll
- [ ] Core Words rows: I / want / all done / All Word Lists; help / open / more / Personal; potty / go / eat / no; Stop / play / Actions / chewy
- [ ] Fitzgerald colors: yellow pronoun, green verbs, orange nouns/descriptors, pink folders (All Word Lists, Personal, Actions), white social/misc
- [ ] QuickFires + Topics (Learn / Phrases / Body check / Big grid / About me) reachable; folder taps auto-return to Core Words
- [ ] Sentence strip: tap words → icons line up → Speak / Clear; motor-planning slots stay fixed
- [ ] Calm Light + Sensory Dark themes both readable with Mulberry symbols
- [ ] Hold Edit 3s → PIN → photos / signs / voice / stage change
- [ ] About Me + Guided Access guide work
- [ ] Adult Communication Lock: padlock hides Home/Edit/About; hold 4s → PIN or spelled numbers
- [ ] Parent Controls: toggle board lock; Guided Access badge; How to Lock iPad Screen guide
- [ ] Mask/Unmask in Edit keeps empty permanent slots (no grid shift)
- [ ] Hold a verb (eat/go) → word-forms popup; pick a form
- [ ] Model mode: taps glow + speak without filling sentence strip
- [ ] Export AAC board JSON → import on another device restores layout/masks/media
- [ ] Editor Snap & crop photo + Hold-to-record family voice on a word
- [ ] Attention bell speaks “Excuse me / Look!” from Talk (even when board-locked)
- [ ] Body check opens one-tap pain/sensory screen without folders
- [ ] Home ↔ School board switch (parental gate); core slots unchanged
- [ ] Repeat tap cooldown (Off/1s/1.5s/2s/3s): same tile ignored; different tiles instant
- [ ] Quick-Talk: load Fall/Field trip pack in editor → strip on Talk; Clear leaves home board alone
- [ ] First–Then Schedule Bar toggle default off; when on: speak “First …, then …”, checkmark greens FIRST, adult picker behind parent session
- [ ] Classroom volume boost + strong tap highlight / “Tapped” banner
- [ ] Parent Controls → For Therapists & Educators → guide modal + Share Guide (share sheet / copy / download)
- [ ] ParentalGateModal: Grown-ups / Privacy / Share Guide / Support / board edit — randomized challenge + keypad; wrong answer new challenge; Cancel returns to child screen

## Store copy
- [ ] Privacy page `/privacy` readable; public HTTPS privacy URL ready for listing
- [ ] Age rating / permission strings match camera + mic use
- [ ] Listing mentions offline AAC / no child account / no cloud AAC tracking
