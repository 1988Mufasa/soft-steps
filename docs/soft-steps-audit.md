# Soft Steps AAC — full audit (PR #2)

**Branch:** `cursor/aac-first-home-5418`  
**PR:** https://github.com/1988Mufasa/soft-steps/pull/2  
**Audited / remediated:** Sunday, Dec 6, 2026 (America/Indianapolis)  
**Method:** code review + headless Playwright (1024×768 / 1366×1024 / 844×390).

**Invariants:** AAC-only shell, decluttered no-scroll Talk, fixed 4×4 core slots, offline / no accounts.

---

## Executive snapshot

Talk MVP is pilot-ready: phonics letter highlight, fuller ES on QuickFires/peers/folders, in-panel VSD hotspot editor, Parent Dashboard care dead-ends removed, Capacitor id `com.softsteps.aac`, main JS ~682 KB (was ~1.1 MB) via Admin/jsPDF/QR splits. Grown-up ⋯ tools gated; QR encodes to ~900-char budget.

---

## Closed this remediation wave

| # | Item | Status |
|---|------|--------|
| 1 | **Visual phonics letter highlight** | Done — `.aac-phonics-hl` highlights letters while speaking (`speakPhonics` progress). Shot: `media/aac-audit-phonics-highlight.png` |
| 2 | **Fuller Spanish** | Done — ES glossary covers fringe folders, QuickFires, peer packs (same ids). Shots: `aac-audit-es-quickfires.png`, `aac-audit-es-peer-pack.png` |
| 3 | **VSD hotspot editor** | Done — Upload → Edit hotspots → tap photo to place; update/remove; suggest ids. Shot: `aac-audit-vsd-editor.png` |
| 4 | **Parent Dashboard care toggles** | Done — replaced with AAC Talk guidance + Open Talk (no dead Calm/Stories routes) |
| 5 | **Cap app id + first-load** | Done — `com.softsteps.aac` (Cap + Android/iOS ids); lazy Admin; dynamic jsPDF; QR/html2canvas chunks; main ~682 KB gzip ~200 KB |
| — | Ungated ⋯ tools | Done — Mask / Clear masks / QR / Access / Speech map / logging / touch need grown-up gate (or live parent session) |
| — | QR chunk byte budget | Done — budget on **encoded** `JSON.stringify(chunk)` ≤900; body shrink loop; audio off by default; QR render 420px |
| — | Gestalt save EN-only | Done — uses `resolveAacLabel` |
| — | Repair label EN-only | Done — `Reparar` in ES |
| — | Fatigue auto-decay | Done — successful taps reduce miss burst / clear auto fatigue |
| — | Prior P0/P1 | Peer packs, Admin gate, AAC-only routes, age-band TTS, voice-bank, PIN editor, etc. (earlier commits) |

Explorer internals: `internal/aac-talk-board-audit.md`, `internal/aac-admin-sharing-audit.md`.

---

## Remaining / deferred (not blocking pilot)

| Priority | Item | Notes |
|----------|------|-------|
| Medium | Reaction SFX quality | Still Web Audio stubs — fine offline |
| Medium | Partner mic / ASR | Often online; **lang now tracks board EN/ES** (Context + Speech map) |
| Medium | VSD sample art | Emoji/gradient samples; custom photos are real |
| Low | Math unlock difficulty | Tune easy/medium/hard if bright kids bypass |
| Low | Android `allowBackup` | Still true — document / harden later |
| Low | Word-forms ES tables | **ES morphology tables added** for common core ids |
| Low | Mulberry first-run warm | Runtime cache; not fully precached (intentional) |
| Doc | OS voice / phonics letter-name limits | Unchanged — Soft Steps cannot ship aging voices |

---

## Ship readiness

| Gate | Status |
|------|--------|
| Build / `tsc` | Pass |
| Decluttered one-screen Talk | Pass |
| Core slots fixed | Pass |
| AAC-only routes | Pass |
| Offline / PWA | Pass (precache ~2.8 MB; main chunk leaner) |
| Capacitor id | `com.softsteps.aac` — run `cap sync` on a Mac/CI before store build |
| Verdict | **Closed pilot / PR review OK** |

---

## Voice / hardware limits (pilots)

- Age-band + Spanish voices depend on installed OS/browser packs.
- Phonics uses letter **names** + visual highlight (not IPA).
- Reaction SFX are local synthesis.
- No eye-gaze hardware; Access panel says so.
- QR camera needs Chromium `BarcodeDetector` or paste JSON.
