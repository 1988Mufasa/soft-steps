/**
 * Soft Steps AAC — age-adaptive board with fixed motor-planning slots.
 * Words never move when a child grows from starter → developing → expanded.
 * Soft Steps never rearranges by tap frequency.
 */

import {
  mulberryUrl,
  resolveMulberryFileSync,
} from './mulberrySymbols'
import mulberryLookup from './mulberry-lookup.json'
import { migrateFavoritePlacesOffSettings } from './aacFavoritePlaceCoords'
import {
  sanitizeAudioMediaUrl,
  sanitizeImageMediaUrl,
  sanitizeMulberryFile,
} from '../utils/aacMediaAllowlist'

/** Fitzgerald Key–style part of speech for color coding */
export type AacPartOfSpeech =
  | 'pronoun' // yellow
  | 'verb' // green
  | 'noun' // orange
  | 'adjective' // orange — descriptors / feelings
  | 'social' // white — quick responses
  | 'misc' // white
  | 'folder' // pink — opens a word list / page

export type AacCategoryId =
  | 'core'
  | 'morecore'
  | 'feelings'
  | 'needs'
  | 'people'
  | 'food'
  | 'actions'
  | 'places'
  | 'signs'
  | 'family'

export type AacDisplayMode = 'photo' | 'sign' | 'emoji' | 'mulberry' | 'auto'

/** Grid density options offered at setup */
export type AacGridLayout = '2x2' | '2x3' | '3x3' | '3x4' | '4x4'

export type AacTouchTrigger = 'press' | 'release'

/**
 * Home vs School board context. Core words stay in the exact same slots;
 * fringe / family words can be context-specific.
 */
export type AacBoardContextId = 'home' | 'school'

/** Prefs a mood board may change — restored when returning to Everyday. */
export type AacMoodBoardPrefsSnapshot = {
  sensoryTheme: AacSensoryTheme
  highContrast: boolean
  activeBoardContext: AacBoardContextId
  showFolders: boolean
}

/** Growth stages — unlock more cells without moving existing words */
export type AacStage = 'starter' | 'developing' | 'expanded'

/** Age ranges shown during parent / SLP / educator setup (fine bands 3–18 + adult 18+) */
export type AacAgeRange = '3-4' | '5-6' | '7-8' | '9-10' | '11-18' | 'adult'

/** Core page is a fixed 4 x 4 map; stages reveal more of the same slots */
export const AAC_MASTER_COLS = 4
export const AAC_MASTER_ROWS = 4

/**
 * Where a core tile navigates on the Talk board.
 * `lists` = All Word Lists page; `folder:<categoryId>` = a word folder.
 */
export type AacBoardTarget = 'lists' | `folder:${string}`

export type AacButton = {
  id: string
  label: string
  speak?: string
  emoji: string
  categoryId: AacCategoryId | string
  partOfSpeech: AacPartOfSpeech
  photoDataUrl?: string
  signPhotoDataUrl?: string
  audioDataUrl?: string
  /** Mulberry Symbols SVG filename under /symbols/mulberry/ */
  mulberryFile?: string
  /**
   * Fully removed from lists (rare). Prefer `masked` so slots stay put.
   */
  hidden?: boolean
  /**
   * Progressive vocabulary: button stays in its permanent slot but is blank /
   * non-interactive until an SLP unmasks it. Does not shift the grid.
   */
  masked?: boolean
  /**
   * Legacy sort key within fringe folders.
   * Core words use row/col instead.
   */
  order: number
  source: 'preset' | 'custom'
  /** Permanent motor-planning cell (core board only) */
  row?: number
  col?: number
  /** Earliest stage that shows this word */
  minStage?: AacStage
  /** Optional custom grammar forms (overrides built-in word-forms table) */
  forms?: string[]
  /**
   * Board context. Core is always `both`. Fringe may be home-only or school-only
   * so parents can switch boards without moving motor-planning slots.
   */
  boardContext?: AacBoardContextId | 'both'
  /**
   * Who this fringe word is for. Core is always shared (same slots).
   * Default / omitted = both. Adult boards hide `child`; child boards hide `adult`.
   */
  audience?: 'child' | 'adult' | 'both'
  /** Small arrow badge: tapping also (or only) opens another board page */
  opens?: AacBoardTarget
  /** Pink folder-style tile: navigates only, never speaks or joins the sentence strip */
  folderTile?: boolean
}

export type AacCategory = {
  id: AacCategoryId | string
  title: string
  emoji: string
  order: number
  hidden?: boolean
  source: 'preset' | 'custom'
  /** Folders appear at this stage (core is always main) */
  minStage?: AacStage
}

/**
 * Board lighting / visual themes.
 * Playful Bright + Minimalist Dark are first-class; high-contrast / large-text
 * a11y prefs still stack on top of any theme.
 */
export type AacSensoryTheme =
  | 'calm-light'
  | 'sensory-dark'
  | 'high-contrast'
  | 'soft-palette'
  | 'playful-bright'
  | 'minimalist-dark'

/**
 * Per-user symbol display preference on Talk tiles.
 * Photos use the user's own photoDataUrl when present; otherwise text-only fallback
 * (no stock photo pack — Mulberry remains the cartoon/offline symbol set, CC BY-SA).
 */
export type AacSymbolDisplay = 'cartoon' | 'photos' | 'text'

/** Single-word builders vs GLP gestalt scripts — dual path without cluttering first viewport */
export type AacTalkPathMode = 'builders' | 'gestalt' | 'both'

/** Anti-stim dampening while locked / exploratory tapping */
export type AacStimDampening = 'off' | 'gentle' | 'strong'

/** Prefer a regional Web Speech pack when available (OS-limited) */
export type AacVoiceRegion = 'auto' | 'en-US' | 'en-GB' | 'en-AU' | 'es'

export type AacPrefs = {
  gridLayout: AacGridLayout
  displayMode: AacDisplayMode
  /**
   * User-facing symbol style (cartoon Mulberry/emoji, own photos, or text-only).
   * Drives tile visuals without rearranging core slots.
   */
  symbolDisplay: AacSymbolDisplay
  showLabels: boolean
  speakOnTap: boolean
  messageBar: boolean
  largeButtons: boolean
  corePinned: boolean
  colorCoding: boolean
  touchDelayMs: 0 | 200 | 400 | 600
  touchTrigger: AacTouchTrigger
  /**
   * Anti-stimming: ignore repeat taps on the *same* tile within this window.
   * Different tiles stay instant. 0 = Off.
   */
  repeatCooldownMs: 0 | 1000 | 1500 | 2000 | 3000
  buttonAnimations: boolean
  tapSounds: boolean
  speechPitch: number
  speechRate: number
  /**
   * Grown-up default Speak volume (0.35–1). Per-kid overrides live on KidProfile.aacVoice.
   */
  speechVolume: number
  /**
   * When true, Talk opens already board-locked (lock-to-Talk launch).
   * Grown-ups unlock with the math gate. Pair with OS Guided Access / pin.
   */
  lockToTalkOnLaunch: boolean
  /**
   * Soft in-app kiosk: while boardLocked, trap casual history Back (not MDM).
   */
  softKioskEnabled: boolean
  /**
   * Strict lock mode (caregiver PIN + confirmation). Hardens in-app exits;
   * pairs with OS Guided Access / pinning. Not an unbypassable kiosk.
   * Authoritative on/off also lives in soft-steps-strict-lock-v1.
   */
  strictLockMode: boolean
  aboutMeEnabled: boolean
  aboutMeText: string
  /** Show Classroom Quick-Talk strip when a temporary lesson strip is loaded */
  quickTalkEnabled: boolean
  /**
   * Show collapsible First–Then schedule bar on Talk (inside AAC UI, not a separate app).
   */
  firstThenBarEnabled: boolean
  /** Louder classroom TTS / clips (overrides soft-audio quieting for AAC) */
  classroomVolumeBoost: boolean
  /** Strong, longer highlight so teachers can see the active word across the table */
  strongTapHighlight: boolean
  /** Growth stage — unlocks words/folders without moving slots */
  stage: AacStage
  /** Age range chosen at setup (drives recommendations) */
  ageRange: AacAgeRange
  /** Setup wizard completed by parent / SLP / educator */
  setupComplete: boolean
  /** High-contrast icons for starter boards */
  highContrast: boolean
  /** Speak the word label when a button activates (audio labels) */
  audioLabels: boolean
  /** Show fringe category folders (Feelings, Food, …) */
  showFolders: boolean
  /**
   * Lock to AAC board — hides Home / Edit so the child stays on Talk.
   * Grown-ups unlock with a simple math check (add/subtract).
   */
  boardLocked: boolean
  /**
   * SLP modeling: adult taps glow + speak without adding to the sentence strip.
   */
  modelMode: boolean
  /** Press-and-hold pops verb tenses / plurals */
  wordFormsEnabled: boolean
  /** Show empty reserved cells for masked core words (muscle-memory slots) */
  showMaskedSlots: boolean
  /** Active Home / School board (core slots unchanged) */
  activeBoardContext: AacBoardContextId
  /** Always-visible “Excuse me / Look!” attention button */
  attentionEnabled: boolean
  attentionPhrase: string
  /** One-tap Pain & Body Check overlay on Talk */
  bodyCheckEnabled: boolean
  /**
   * Sensory theme for the Talk board, sentence strip, and First–Then bar.
   * Persisted with AAC prefs in local storage.
   */
  sensoryTheme: AacSensoryTheme
  /**
   * Always-visible thin self-advocacy strip on Talk (boundary phrases).
   * Does not move the fixed 4×4 core; works while board-locked.
   */
  advocacyStripEnabled: boolean
  /**
   * Layout path: core single-word builders, GLP gestalt scripts, or both.
   * Gestalt chrome stays collapsed unless path is gestalt/both.
   */
  talkPathMode: AacTalkPathMode
  /**
   * Soft anti-stim: escalate cooldown + soft babble volume while exploratory tapping.
   */
  stimDampening: AacStimDampening
  /** Prefer regional OS voice packs when present (Web Speech only). */
  voiceRegion: AacVoiceRegion
  /**
   * After tapping a word inside a category folder, return to the core board.
   * Helps kids build multi-word sentences (I + want + [folder word]).
   */
  autoReturnFromFolder: boolean
  /** Show recent + saved phrases strip under the sentence bar */
  phrasesBarEnabled: boolean
  /** Show Scripts folder alongside category folders */
  scriptsFolderEnabled: boolean
  /** Highlight a partner-chosen modeling path on core tiles */
  partnerModelEnabled: boolean
  /** Dwell/hover activation (0 = off). Helps with tremor. */
  dwellMs: 0 | 500 | 800 | 1200
  /** 1-switch row/column scanning for motor access */
  scanningEnabled: boolean
  scanningSpeedMs: 800 | 1200 | 1800
  /** Linear auto-scan vs row→column two-step (still one switch) */
  scanningMode: 'linear' | 'rowcol'
  /** Caregiver battery + offline status chip */
  showDeviceStatus: boolean
  /** Context bar with place/time fringe suggestions (never moves core slots) */
  contextBarEnabled: boolean
  /** Active place chip for context suggestions */
  activePlaceId: import('./aacTherapist').AacPlaceId | null
  /** GLP prosody mood for TTS */
  prosodyMood: import('./aacTherapist').AacProsodyMood
  /** Show gestalt chunk bar */
  gestaltBarEnabled: boolean
  /** Low-stim regulation board overlay */
  regulationMode: boolean
  /** Partner coaching routine preset */
  partnerRoutineId: import('./aacTherapist').AacPartnerRoutineId
  /** Opt-in GPS place detection (off by default; on-device only, never uploaded) */
  gpsContextEnabled: boolean
  /** When true, manual place chip wins over GPS auto-suggest until cleared */
  placeManualLock: boolean
  /** Edge/palm dead zone in CSS px (keyguard-like gutters) */
  edgeDeadZonePx: 0 | 12 | 24 | 40
  /** 0 = big symbol / small text … 1 = small symbol / big text. Positions unchanged. */
  symbolTextBalance: number
  /** Swipe-to-mask mode for progressive vocabulary */
  maskPaintMode: boolean
  /** Show peer-social Topics packs (playground / gaming / reactions) */
  peerPacksEnabled: boolean
  /** Ghost outline vs blank cell for masked core tiles */
  maskedSlotStyle: 'ghost' | 'blank'
  /** Pause affirming usage logging on Talk */
  pauseDataLogging: boolean
  /**
   * Legacy hold duration (unused — unlock is math-only). Kept for stored prefs migration.
   * @deprecated
   */
  unlockHoldMs: 3000 | 5000 | 8000
  /**
   * Legacy corner-hold flag (unused — unlock is math-only). Kept for stored prefs migration.
   * @deprecated
   */
  unlockRequireCorners: boolean
  /**
   * Legacy optional-challenge flag (unused — math is always required). Kept for migration.
   * @deprecated
   */
  unlockRequireChallenge: boolean
  /** Add/subtract difficulty for Adult Communication Lock unlock */
  unlockChallengeDifficulty: 'easy' | 'medium' | 'hard'
  /** Include short audio clips in QR when payload still fits */
  includeAudioInQr: boolean
  /** Active SLP weekly coaching prompt id */
  coachingPromptId: string | null
  /** When coaching highlight started (epoch ms) */
  coachingStartedAt: number | null
  /** Board UI + TTS language (EN↔ES code-switch; slots unchanged) */
  boardLang: import('./aacI18n').AacBoardLang
  /** Soft exploratory taps (Speak button still full volume) */
  babbleMode: boolean
  /** Auto motor soften when rapid miss/short-tap heuristic fires */
  fatigueAssistAuto: boolean
  /** Grown-up locked fatigue assist on/off (overrides auto) */
  fatigueAssistManual: boolean | null
  /** Age-band voice preference (best-effort Web Speech) */
  voiceAgeBand: 'young' | 'child' | 'teen' | 'adult'
  /** Sound-out letters while speaking (literacy bridge) */
  phonicsEnabled: boolean
  /** Show compact reactions/SFX strip */
  reactionsStripEnabled: boolean
  /** Show floor-hold + repair row (default on — ultra-fast social) */
  floorHoldEnabled: boolean
  /** Child vs adult device chrome (derived from caregiver age setting). */
  userProfile: 'child' | 'adult'
  /**
   * Adult communication starting level. Null/ignored for child age bands
   * (children keep age-based progression).
   */
  communicationLevel: 'emerging' | 'early' | 'developing' | 'established' | null
  /**
   * Guided onboarding preset last applied (null = legacy / custom setup).
   * Existing users migrate with null — unchanged boards.
   */
  onboardingPresetId: 'kid-early' | 'adult-literate' | 'adult-symbol' | null
  /**
   * Talk input surface. `keyboard` / `mixed` are additive modes;
   * symbol-grid modes keep the fixed 4×4 core guarantee.
   */
  talkSurface: 'symbols' | 'keyboard' | 'mixed'
  /** When true, sentence-strip chips show symbols (unless the button is text-only). */
  stripShowSymbols: boolean
  /**
   * Button ids that render text-only on the strip / tiles as literacy grows.
   * Does not move slots — only hides the symbol art for those ids.
   */
  textOnlyButtonIds: string[]
  /** Show adult quick-phrase banks under the keyboard / dual-mode strip. */
  quickPhraseBanksEnabled: boolean
  /** Active quick-phrase bank id when banks are enabled. */
  activeQuickPhraseBankId: 'medical' | 'workplace' | 'social' | 'small-talk'
  /**
   * User-reachable environment / mood board (School·Work, Tired, Medical).
   * Null = everyday board. Never rearranges core slots.
   */
  activeMoodBoardId: 'school-work' | 'tired-sensory' | 'medical-emergency' | null
  /**
   * Masked-flag snapshot taken when a mood was applied — restore on clear.
   * Keys are button ids; true = was masked.
   */
  moodMaskSnapshot: Record<string, boolean> | null
  /**
   * Prefs moods mutate (theme / contrast / context / folders) — restore on Everyday.
   * Null for legacy saves that only stored mask flags.
   */
  moodBoardPrefsSnapshot: AacMoodBoardPrefsSnapshot | null
  /**
   * Lifetime Speak presses with content on this library (local only).
   * Gates contextual prompts after the first few sentences.
   */
  spokenSentenceCount: number
  /** Dismissible one-shot contextual prompts (not onboarding). */
  contextualPrompts: {
    guidedAccessDismissed: boolean
    personalizationDismissed: boolean
    tuningAccessDismissed: boolean
    guidedAccessShown: boolean
  }
  /** Bumped when the default Talk page layout changes (one-time prefs migration). */
  layoutVersion: number
}

export const AAC_TALK_PATH_MODES: {
  id: AacTalkPathMode
  label: string
  blurb: string
}[] = [
  {
    id: 'builders',
    label: 'Word builders',
    blurb: 'Core 4×4 first — build sentences one word at a time.',
  },
  {
    id: 'gestalt',
    label: 'Gestalt scripts',
    blurb: 'Show tone / chunks bar for GLP whole phrases (core stays fixed).',
  },
  {
    id: 'both',
    label: 'Builders + scripts',
    blurb: 'Core builders with gestalt scripts available under Tone / chunks.',
  },
]

export const AAC_STIM_DAMPENING: {
  id: AacStimDampening
  label: string
  blurb: string
}[] = [
  { id: 'off', label: 'Off', blurb: 'No extra anti-stim (Speak still full volume).' },
  {
    id: 'gentle',
    label: 'Gentle',
    blurb: 'Soft tap volume + short same-tile cooldown while locked.',
  },
  {
    id: 'strong',
    label: 'Strong',
    blurb: 'Softer babble + longer same-tile lockout to cut endless stim-taps.',
  },
]

export const AAC_VOICE_REGIONS: {
  id: AacVoiceRegion
  label: string
  langPrefix: string
}[] = [
  { id: 'auto', label: 'Auto (device)', langPrefix: '' },
  { id: 'en-US', label: 'US English', langPrefix: 'en-US' },
  { id: 'en-GB', label: 'UK English', langPrefix: 'en-GB' },
  { id: 'en-AU', label: 'Australian', langPrefix: 'en-AU' },
  { id: 'es', label: 'Spanish', langPrefix: 'es' },
]

export const AAC_BOARD_CONTEXTS: {
  id: AacBoardContextId
  label: string
  emoji: string
  blurb: string
}[] = [
  {
    id: 'home',
    label: 'Home board',
    emoji: '🏠',
    blurb: 'Favorite snacks, pets, family — core words stay put.',
  },
  {
    id: 'school',
    label: 'School board',
    emoji: '🏫',
    blurb: 'Teacher, recess, bus, classroom — same core slots.',
  },
]

export const DEFAULT_ATTENTION_PHRASE = 'Excuse me! Look!'

/** Temporary classroom fringe — never merges into permanent buttons. */
export type AacQuickTalkWord = {
  id: string
  label: string
  emoji: string
  speak?: string
}

export type AacQuickTalkStrip = {
  title: string
  words: AacQuickTalkWord[]
}

/** One slot on the AAC First–Then schedule bar (offline, board-local). */
export type AacFirstThenSlot = {
  label: string
  emoji: string
  photoDataUrl?: string
  /** Optional link to an AAC button id */
  buttonId?: string
}

export type AacFirstThenBoard = {
  first: AacFirstThenSlot | null
  then: AacFirstThenSlot | null
  /** Child/adult marked FIRST complete — card turns green with check */
  firstComplete: boolean
}

export const DEFAULT_FIRST_THEN: AacFirstThenBoard = {
  first: { label: 'Clean Up', emoji: '🧹' },
  then: { label: 'Snack', emoji: '🍎' },
  firstComplete: false,
}

export type AacLibrary = {
  categories: AacCategory[]
  buttons: AacButton[]
  prefs: AacPrefs
  /** Today’s lesson strip — clear anytime without touching home vocabulary */
  quickTalk: AacQuickTalkStrip | null
  /** Dedicated First–Then slots for Talk (independent of routines) */
  firstThen: AacFirstThenBoard
  /** Grown-up saved phrases for one-tap re-speak */
  savedPhrases: import('./aacExtras').AacSavedPhrase[]
  /** Recent spoken sentences (local only, newest first) */
  recentPhrases: import('./aacExtras').AacSavedPhrase[]
  /** Custom social scripts (plus built-in presets in UI) */
  customScripts: import('./aacExtras').AacScript[]
  /** SLP session notes — on-device only */
  sessionNotes: import('./aacExtras').AacSessionNote[]
  /** Ordered core/fringe button ids for partner modeling path */
  partnerModelPath: string[]
  /** Voice-bank recordings keyed by button id (data URLs) */
  voiceBank: Record<string, string>
  /** Gestalt Language Processor whole-phrase chunks */
  gestalts: import('./aacTherapist').AacGestalt[]
  /** Dysarthric / approximation → clear phrase map (on-device) */
  speechMap: import('./aacTherapist').AacSpeechMapEntry[]
  /** Optional last partner utterance for context (local only) */
  lastPartnerUtterance: string
  /** Grown-up saved place labels/ids (precise coords stay device-local, not in settings) */
  favoritePlaces: import('./aacTherapist').AacFavoritePlace[]
  /** Affirming local usage log (pause anytime) */
  usageLog: import('./aacUsage').AacUsageEvent[]
  /** Custom / sample visual scene displays */
  vsdScenes: import('./aacVsd').AacVsdScene[]
}

/** Fitzgerald Key fills — yellow pronouns, green verbs, orange nouns/descriptors, white social, pink lists. */
export const FITZGERALD_COLORS: Record<
  AacPartOfSpeech,
  { bg: string; border: string; label: string }
> = {
  pronoun: { bg: '#FFEB9C', border: '#D9B93A', label: 'Pronouns (yellow)' },
  verb: { bg: '#74DE8C', border: '#33A855', label: 'Verbs / actions (green)' },
  noun: { bg: '#FFB26B', border: '#E08B33', label: 'Nouns (orange)' },
  adjective: { bg: '#FFB26B', border: '#E08B33', label: 'Descriptors / feelings (orange)' },
  social: { bg: '#FFFFFF', border: '#BFC8D2', label: 'Social / quick responses (white)' },
  misc: { bg: '#FFFFFF', border: '#BFC8D2', label: 'Other (white)' },
  folder: { bg: '#F4A9C6', border: '#D1709A', label: 'Folders / word lists (pink)' },
}

/** Vibrant Fitzgerald borders on dark slate fills for Sensory Dark Mode */
export const FITZGERALD_DARK: Record<AacPartOfSpeech, { bg: string; border: string }> = {
  pronoun: { bg: '#242730', border: '#FFD54F' },
  verb: { bg: '#242730', border: '#66BB6A' },
  noun: { bg: '#242730', border: '#FFA726' },
  adjective: { bg: '#242730', border: '#FFA726' },
  social: { bg: '#242730', border: '#ECEFF1' },
  misc: { bg: '#242730', border: '#B0BEC5' },
  folder: { bg: '#242730', border: '#F48FB1' },
}

/** Softer desaturated Fitzgerald fills — still calm Soft Steps, less punchy */
export const FITZGERALD_SOFT: Record<AacPartOfSpeech, { bg: string; border: string }> = {
  pronoun: { bg: '#F3EBD0', border: '#C9B86A' },
  verb: { bg: '#C5E6CE', border: '#6AAB7E' },
  noun: { bg: '#F0D2B5', border: '#C99468' },
  adjective: { bg: '#F0D2B5', border: '#C99468' },
  social: { bg: '#F7F5F2', border: '#C5CBD3' },
  misc: { bg: '#F7F5F2', border: '#C5CBD3' },
  folder: { bg: '#EBCFDB', border: '#C48BA8' },
}

/** High-contrast Fitzgerald — near-black ink on bright fills */
export const FITZGERALD_HC: Record<AacPartOfSpeech, { bg: string; border: string; color: string }> = {
  pronoun: { bg: '#FFE566', border: '#000000', color: '#000000' },
  verb: { bg: '#3DDB6A', border: '#000000', color: '#000000' },
  noun: { bg: '#FF9A3D', border: '#000000', color: '#000000' },
  adjective: { bg: '#FF9A3D', border: '#000000', color: '#000000' },
  social: { bg: '#FFFFFF', border: '#000000', color: '#000000' },
  misc: { bg: '#FFFFFF', border: '#000000', color: '#000000' },
  folder: { bg: '#FF8FC4', border: '#000000', color: '#000000' },
}

/** Inline Fitzgerald styles for tiles / sentence chips by sensory theme */
export function fitzgeraldTileStyle(
  partOfSpeech: AacPartOfSpeech,
  theme: AacSensoryTheme = 'calm-light',
): { background: string; borderColor: string; color?: string } {
  if (theme === 'sensory-dark') {
    const d = FITZGERALD_DARK[partOfSpeech]
    return { background: d.bg, borderColor: d.border, color: '#FFFFFF' }
  }
  if (theme === 'high-contrast') {
    const h = FITZGERALD_HC[partOfSpeech]
    return { background: h.bg, borderColor: h.border, color: h.color }
  }
  if (theme === 'soft-palette') {
    const s = FITZGERALD_SOFT[partOfSpeech]
    return { background: s.bg, borderColor: s.border, color: '#161616' }
  }
  const c = FITZGERALD_COLORS[partOfSpeech]
  return { background: c.bg, borderColor: c.border, color: '#161616' }
}

export const AAC_SENSORY_THEMES: {
  id: AacSensoryTheme
  label: string
  blurb: string
}[] = [
  {
    id: 'playful-bright',
    label: 'Playful Bright',
    blurb: 'Sunny, colorful board for early communicators — pairs with Fitzgerald colors.',
  },
  {
    id: 'calm-light',
    label: 'Calm Light',
    blurb: 'Soft warm off-white board with crisp Fitzgerald Key tiles.',
  },
  {
    id: 'soft-palette',
    label: 'Softer palette',
    blurb: 'Quieter, desaturated tiles — still calm Soft Steps, less visual punch.',
  },
  {
    id: 'high-contrast',
    label: 'High contrast',
    blurb: 'Bright Fitzgerald fills with black borders for clearer edges (a11y).',
  },
  {
    id: 'sensory-dark',
    label: 'Sensory Dark',
    blurb: 'Deep charcoal board, slate tiles, bright text — easier on light-sensitive eyes.',
  },
  {
    id: 'minimalist-dark',
    label: 'Minimalist Dark',
    blurb: 'Mature dark board with quiet chrome — good for Adult Literate / text-forward use.',
  },
]

export const AAC_SYMBOL_DISPLAYS: {
  id: AacSymbolDisplay
  label: string
  blurb: string
}[] = [
  {
    id: 'cartoon',
    label: 'Cartoon symbols',
    blurb: 'Mulberry Symbols (CC BY-SA) offline, then emoji. No stock photo pack shipped.',
  },
  {
    id: 'photos',
    label: 'Real photos',
    blurb: 'Uses your own photos on tiles when present; otherwise shows text only (no stock fallback).',
  },
  {
    id: 'text',
    label: 'Text only',
    blurb: 'Labels without symbol art — literacy / Adult Literate friendly.',
  },
]

/** Cycle order for one-tap grown-up theme switch on Talk */
export const AAC_SENSORY_THEME_CYCLE: AacSensoryTheme[] = [
  'playful-bright',
  'calm-light',
  'soft-palette',
  'high-contrast',
  'sensory-dark',
  'minimalist-dark',
]

export function nextSensoryTheme(current: AacSensoryTheme): AacSensoryTheme {
  const i = AAC_SENSORY_THEME_CYCLE.indexOf(current)
  return AAC_SENSORY_THEME_CYCLE[(i < 0 ? 0 : i + 1) % AAC_SENSORY_THEME_CYCLE.length]
}

export const GRID_LAYOUTS: {
  id: AacGridLayout
  label: string
  columns: number
  rows: number
  hint: string
}[] = [
  { id: '2x2', label: '2×2', columns: 2, rows: 2, hint: 'Biggest buttons · ages 3–4' },
  { id: '2x3', label: '2×3', columns: 2, rows: 3, hint: 'Large starter · ages 3–4' },
  { id: '3x3', label: '3×3', columns: 3, rows: 3, hint: 'In between' },
  { id: '3x4', label: '3×4', columns: 3, rows: 4, hint: 'Developing · ages 5–7' },
  { id: '4x4', label: '4×4', columns: 4, rows: 4, hint: 'Full Core Words page' },
]

export const AAC_STAGES: {
  id: AacStage
  ageRange: AacAgeRange
  title: string
  agesLabel: string
  recommendedLayouts: AacGridLayout[]
  defaultLayout: AacGridLayout
  blurb: string
  focusWords: string[]
}[] = [
  {
    id: 'starter',
    ageRange: '3-4',
    title: 'Starter grid',
    agesLabel: 'Ages 3–6',
    recommendedLayouts: ['4x4'],
    defaultLayout: '4x4',
    blurb:
      'Large buttons, high-contrast icons, and audio labels. Focus on immediate needs — More, All Done, Help, Yes, No, Want. Positions stay put as your child grows. Use Grown-ups age bands for finer 3–4 vs 5–6 masking.',
    focusWords: ['Want', 'Help', 'More', 'All Done', 'Yes', 'No'],
  },
  {
    id: 'developing',
    ageRange: '7-8',
    title: 'Developing grid',
    agesLabel: 'Ages 7–8',
    recommendedLayouts: ['4x4'],
    defaultLayout: '4x4',
    blurb:
      'Adds pronouns and basic actions so kids can build 2–3 word sentences in the message bar (I, You, Go, Stop, Eat, Drink, Play, Bathroom). Earlier words keep their exact spots.',
    focusWords: ['I', 'You', 'Go', 'Stop', 'Eat', 'Drink', 'Play', 'Bathroom'],
  },
  {
    id: 'expanded',
    ageRange: '9-10',
    title: 'Expanded grid',
    agesLabel: 'Ages 9–13',
    recommendedLayouts: ['4x4'],
    defaultLayout: '4x4',
    blurb:
      'Full Core Words page plus every word list (Feelings, Food, People, Places, ASL Signs) and peer packs. Core words stay in the same slots — no re-learning.',
    focusWords: ['Full core board', 'Folders', 'ASL Signs', 'Peer packs'],
  },
]

export const DEFAULT_ABOUT_ME =
  'Hi. I am autistic and non-verbal. I use this device to talk. Please be patient and call my parent.'

export const DEFAULT_AAC_PREFS: AacPrefs = {
  gridLayout: '4x4',
  displayMode: 'auto',
  symbolDisplay: 'cartoon',
  showLabels: true,
  speakOnTap: true,
  messageBar: true,
  largeButtons: false,
  corePinned: true,
  colorCoding: true,
  touchDelayMs: 0,
  touchTrigger: 'press',
  repeatCooldownMs: 0,
  buttonAnimations: true,
  tapSounds: false,
  speechPitch: 1.2,
  speechRate: 0.92,
  speechVolume: 1,
  lockToTalkOnLaunch: false,
  softKioskEnabled: true,
  strictLockMode: false,
  aboutMeEnabled: true,
  aboutMeText: DEFAULT_ABOUT_ME,
  quickTalkEnabled: true,
  firstThenBarEnabled: false,
  classroomVolumeBoost: false,
  strongTapHighlight: true,
  stage: 'expanded',
  ageRange: '9-10',
  setupComplete: false,
  highContrast: false,
  audioLabels: true,
  showFolders: true,
  boardLocked: false,
  modelMode: false,
  wordFormsEnabled: true,
  showMaskedSlots: true,
  activeBoardContext: 'home',
  attentionEnabled: true,
  attentionPhrase: DEFAULT_ATTENTION_PHRASE,
  bodyCheckEnabled: true,
  sensoryTheme: 'calm-light',
  advocacyStripEnabled: true,
  talkPathMode: 'builders',
  stimDampening: 'gentle',
  voiceRegion: 'auto',
  autoReturnFromFolder: true,
  phrasesBarEnabled: true,
  scriptsFolderEnabled: true,
  partnerModelEnabled: false,
  dwellMs: 0,
  scanningEnabled: false,
  scanningSpeedMs: 1200,
  scanningMode: 'linear',
  showDeviceStatus: false,
  contextBarEnabled: false,
  activePlaceId: null,
  prosodyMood: 'neutral',
  gestaltBarEnabled: false,
  regulationMode: false,
  partnerRoutineId: 'custom',
  gpsContextEnabled: false,
  placeManualLock: false,
  edgeDeadZonePx: 0,
  symbolTextBalance: 0.35,
  maskPaintMode: false,
  peerPacksEnabled: true,
  maskedSlotStyle: 'ghost',
  pauseDataLogging: false,
  unlockHoldMs: 5000,
  unlockRequireCorners: true,
  unlockRequireChallenge: true,
  unlockChallengeDifficulty: 'medium',
  includeAudioInQr: false,
  coachingPromptId: null,
  coachingStartedAt: null,
  boardLang: 'en',
  babbleMode: false,
  fatigueAssistAuto: true,
  fatigueAssistManual: null,
  voiceAgeBand: 'child',
  phonicsEnabled: false,
  reactionsStripEnabled: false,
  floorHoldEnabled: true,
  userProfile: 'child',
  communicationLevel: null,
  onboardingPresetId: null,
  talkSurface: 'symbols',
  stripShowSymbols: true,
  textOnlyButtonIds: [],
  quickPhraseBanksEnabled: false,
  activeQuickPhraseBankId: 'social',
  activeMoodBoardId: null,
  moodMaskSnapshot: null,
  moodBoardPrefsSnapshot: null,
  spokenSentenceCount: 0,
  contextualPrompts: {
    guidedAccessDismissed: false,
    personalizationDismissed: false,
    tuningAccessDismissed: false,
    guidedAccessShown: false,
  },
  layoutVersion: 7,
}

export const REPEAT_COOLDOWN_OPTIONS: { ms: AacPrefs['repeatCooldownMs']; label: string }[] = [
  { ms: 0, label: 'Off' },
  { ms: 1000, label: '1 second' },
  { ms: 1500, label: '1.5 seconds' },
  { ms: 2000, label: '2 seconds' },
  { ms: 3000, label: '3 seconds' },
]

export const PRESET_CATEGORIES: AacCategory[] = [
  { id: 'core', title: 'Core', emoji: '⭐', order: 0, source: 'preset' },
  { id: 'morecore', title: 'More Core', emoji: '🌟', order: 1, source: 'preset', minStage: 'starter' },
  { id: 'food', title: 'Food & Drink', emoji: '🍎', order: 2, source: 'preset', minStage: 'developing' },
  { id: 'family', title: 'Toys & Play', emoji: '🧸', order: 3, source: 'preset', minStage: 'developing' },
  { id: 'places', title: 'Places', emoji: '🏠', order: 4, source: 'preset', minStage: 'expanded' },
  { id: 'needs', title: 'Body & Pain', emoji: '🩹', order: 5, source: 'preset', minStage: 'developing' },
  { id: 'feelings', title: 'Feelings', emoji: '💛', order: 6, source: 'preset', minStage: 'expanded' },
  { id: 'people', title: 'People', emoji: '👥', order: 7, source: 'preset', minStage: 'expanded' },
  { id: 'actions', title: 'Actions', emoji: '🏃', order: 8, source: 'preset', minStage: 'expanded' },
  { id: 'signs', title: 'ASL Signs', emoji: '✋', order: 9, source: 'preset', minStage: 'expanded' },
]

const STAGE_RANK: Record<AacStage, number> = {
  starter: 0,
  developing: 1,
  expanded: 2,
}

export function stageAtLeast(current: AacStage, needed: AacStage) {
  return STAGE_RANK[current] >= STAGE_RANK[needed]
}

function core(
  id: string,
  label: string,
  emoji: string,
  row: number,
  col: number,
  partOfSpeech: AacPartOfSpeech,
  minStage: AacStage,
  speak?: string,
  extra?: Partial<AacButton>,
): AacButton {
  return {
    id,
    label,
    emoji,
    categoryId: 'core',
    order: row * AAC_MASTER_COLS + col,
    row,
    col,
    partOfSpeech,
    minStage,
    source: 'preset',
    speak,
    ...extra,
  }
}

function fringe(
  id: string,
  label: string,
  emoji: string,
  categoryId: AacCategoryId,
  order: number,
  partOfSpeech: AacPartOfSpeech,
  minStage: AacStage,
  speak?: string,
  boardContext: AacBoardContextId | 'both' = 'both',
): AacButton {
  return {
    id,
    label,
    emoji,
    categoryId,
    order,
    partOfSpeech,
    minStage,
    source: 'preset',
    speak,
    boardContext,
  }
}

function matchesBoardContext(
  btn: AacButton,
  active: AacBoardContextId,
): boolean {
  // Core motor-planning board is always shared
  if (btn.categoryId === 'core') return true
  const ctx = btn.boardContext ?? 'both'
  return ctx === 'both' || ctx === active
}

/**
 * Core Words page — permanent (row, col) on a fixed 4 x 4 map.
 * Growing the stage only unlocks more cells; coordinates never change.
 *
 *   I (yellow)    want (green)  all done (orange)  All Word Lists (pink)
 *   help (white)  open (green)  more (orange)      Personal (pink)
 *   potty (green) go (green)    eat (green, >)     no (white)
 *   Stop (green)  play (green)  Actions (pink folder) chewy (white)
 */
export const PRESET_BUTTONS: AacButton[] = [
  // —— Core Words page (fixed slots) ——
  // Row 0
  core('i', 'I', '👆', 0, 0, 'pronoun', 'developing'),
  core('want', 'Want', '🤲', 0, 1, 'verb', 'starter'),
  core('alldone', 'All Done', '✅', 0, 2, 'adjective', 'starter', 'all done'),
  core('lists-folder', 'All Word Lists', '📓', 0, 3, 'folder', 'expanded', undefined, {
    folderTile: true,
    opens: 'lists',
    mulberryFile: 'notebook.svg',
  }),
  // Row 1
  core('help', 'Help', '🤝', 1, 0, 'social', 'starter'),
  core('open', 'Open', '📂', 1, 1, 'verb', 'developing', undefined, {
    mulberryFile: 'open_,_to.svg',
  }),
  core('more', 'More', '➕', 1, 2, 'adjective', 'starter'),
  core('personal-folder', 'Personal', '🧑', 1, 3, 'folder', 'expanded', undefined, {
    folderTile: true,
    opens: 'folder:people',
    mulberryFile: 'man_-_face.svg',
  }),
  // Row 2
  core('potty', 'Potty', '🚽', 2, 0, 'verb', 'starter', undefined, {
    mulberryFile: 'potty_chair.svg',
  }),
  core('go', 'Go', '➡️', 2, 1, 'verb', 'developing'),
  core('eat', 'Eat', '🍽️', 2, 2, 'verb', 'developing', undefined, { opens: 'folder:food' }),
  core('no', 'No', '👎', 2, 3, 'social', 'starter'),
  // Row 3
  core('stop', 'Stop', '🛑', 3, 0, 'verb', 'starter', undefined, {
    mulberryFile: 'traffic_lights.svg',
  }),
  core('play', 'Play', '🧩', 3, 1, 'verb', 'developing', undefined, { opens: 'folder:family' }),
  core('actions-folder', 'Actions', '➕', 3, 2, 'folder', 'expanded', undefined, {
    folderTile: true,
    opens: 'folder:actions',
    mulberryFile: 'add.svg',
  }),
  core('chewy', 'Chewy', '🦷', 3, 3, 'misc', 'developing', undefined, {
    mulberryFile: 'chewy_tube.svg',
  }),

  // —— More Core page (reached from All Word Lists) ——
  fringe('yes', 'Yes', '👍', 'morecore', 0, 'social', 'starter'),
  fringe('you', 'You', '👉', 'morecore', 1, 'pronoun', 'starter'),
  fringe('me', 'Me', '🧒', 'morecore', 2, 'pronoun', 'starter'),
  fringe('my', 'My', '📎', 'morecore', 3, 'pronoun', 'starter'),
  fringe('need', 'Need', '🆘', 'morecore', 4, 'verb', 'starter'),
  fringe('look', 'Look', '👀', 'morecore', 5, 'verb', 'starter'),
  fringe('like', 'Like', '💛', 'morecore', 6, 'verb', 'starter'),
  fringe('drink', 'Drink', '🥛', 'morecore', 7, 'verb', 'starter'),
  fringe('bathroom', 'Bathroom', '🚽', 'morecore', 8, 'noun', 'starter'),
  fringe('wait', 'Wait', '⏳', 'morecore', 9, 'social', 'starter'),
  fringe('please', 'Please', '🙏', 'morecore', 10, 'social', 'starter'),
  fringe('thankyou', 'Thank You', '💜', 'morecore', 11, 'social', 'starter', 'thank you'),
  fringe('happy', 'Happy', '😊', 'morecore', 12, 'adjective', 'starter'),
  fringe('sad', 'Sad', '😢', 'morecore', 13, 'adjective', 'starter'),

  // —— Fringe folders (extra descriptors + vocabulary) ——
  fringe('mad', 'Mad', '😠', 'feelings', 0, 'adjective', 'expanded'),
  fringe('scared', 'Scared', '😨', 'feelings', 1, 'adjective', 'expanded'),
  fringe('tired', 'Tired', '😴', 'feelings', 2, 'adjective', 'expanded'),
  fringe('hurt', 'Hurt', '🤕', 'feelings', 3, 'adjective', 'expanded'),
  fringe('good', 'Good', '👍', 'feelings', 4, 'adjective', 'expanded'),
  fringe('bad', 'Bad', '👎', 'feelings', 5, 'adjective', 'expanded'),
  fringe('excited', 'Excited', '🤩', 'feelings', 6, 'adjective', 'expanded'),
  fringe('calm', 'Calm', '😌', 'feelings', 7, 'adjective', 'expanded'),

  fringe('water', 'Water', '💧', 'food', 0, 'noun', 'developing'),
  fringe('snack', 'Snack', '🍎', 'food', 1, 'noun', 'developing'),
  fringe('hungry', 'Hungry', '😋', 'food', 2, 'adjective', 'expanded'),
  fringe('thirsty', 'Thirsty', '🥤', 'food', 3, 'adjective', 'expanded'),
  fringe('juice', 'Juice', '🧃', 'food', 5, 'noun', 'developing'),
  fringe('milk', 'Milk', '🥛', 'food', 6, 'noun', 'developing'),
  fringe('apple', 'Apple', '🍎', 'food', 7, 'noun', 'developing'),

  fringe('mom', 'Mom', '👩', 'people', 0, 'pronoun', 'expanded', undefined, 'home'),
  fringe('dad', 'Dad', '👨', 'people', 1, 'pronoun', 'expanded', undefined, 'home'),
  fringe('grandma', 'Grandma', '👵', 'people', 4, 'pronoun', 'expanded', undefined, 'home'),
  fringe('grandpa', 'Grandpa', '👴', 'people', 5, 'pronoun', 'expanded', undefined, 'home'),
  fringe('pet', 'Pet', '🐶', 'people', 6, 'noun', 'developing', undefined, 'home'),
  fringe('teacher', 'Teacher', '👩‍🏫', 'people', 2, 'pronoun', 'expanded', undefined, 'school'),
  fringe('friend', 'Friend', '🤝', 'people', 3, 'pronoun', 'expanded'),
  fringe('aide', 'Aide', '🧑‍🏫', 'people', 7, 'pronoun', 'expanded', undefined, 'school'),

  fringe('school', 'School', '🏫', 'places', 0, 'noun', 'expanded', undefined, 'school'),
  fringe('park', 'Park', '🌳', 'places', 1, 'noun', 'expanded', undefined, 'home'),
  fringe('outside', 'Outside', '☀️', 'places', 2, 'noun', 'expanded'),
  fringe('car', 'Car', '🚗', 'places', 3, 'noun', 'expanded', undefined, 'home'),
  fringe('bed', 'Bed', '🛏️', 'places', 4, 'noun', 'expanded', undefined, 'home'),
  fringe('class', 'Classroom', '📚', 'places', 5, 'noun', 'expanded', undefined, 'school'),
  fringe('home-place', 'Home', '🏠', 'places', 6, 'noun', 'developing', 'home', 'home'),
  fringe('recess', 'Recess', '⚽', 'places', 7, 'noun', 'expanded', undefined, 'school'),
  fringe('bus', 'Bus', '🚌', 'places', 8, 'noun', 'expanded', undefined, 'school'),

  // Home family words (photo placeholders parents customize)
  fringe('sippy', 'Sippy cup', '🍼', 'family', 0, 'noun', 'developing', 'sippy cup', 'home'),
  fringe('favorite-toy', 'My toy', '🧸', 'family', 1, 'noun', 'developing', 'my toy', 'home'),
  fringe('tablet', 'Tablet', '📱', 'family', 2, 'noun', 'expanded', undefined, 'home'),
  fringe('ball', 'Ball', '⚽', 'family', 5, 'noun', 'developing'),
  fringe('blocks', 'Blocks', '🧱', 'family', 6, 'noun', 'developing'),
  fringe('book-play', 'Book', '📚', 'family', 7, 'noun', 'developing', 'book'),

  // School supplies / routines
  fringe('backpack', 'Backpack', '🎒', 'family', 3, 'noun', 'expanded', undefined, 'school'),
  fringe('pencil', 'Pencil', '✏️', 'family', 4, 'noun', 'expanded', undefined, 'school'),
  fringe('lunch', 'Lunch', '🍱', 'food', 4, 'noun', 'expanded', undefined, 'school'),
  fringe('recess-play', 'Play outside', '🛝', 'actions', 6, 'verb', 'expanded', 'play outside', 'school'),

  fringe('sign-more', 'More (sign)', '✋', 'signs', 0, 'misc', 'expanded', 'more'),
  fringe('sign-help', 'Help (sign)', '🤝', 'signs', 1, 'misc', 'expanded', 'help'),
  fringe('sign-alldone', 'All done (sign)', '✅', 'signs', 2, 'misc', 'expanded', 'all done'),
  fringe('sign-want', 'Want (sign)', '🤲', 'signs', 3, 'misc', 'expanded', 'want'),

  fringe('break', 'Break', '⏸️', 'needs', 0, 'noun', 'developing'),
  fringe('quiet', 'Quiet', '🤫', 'needs', 1, 'adjective', 'developing'),
  fringe('sick', 'Sick', '🤒', 'needs', 2, 'adjective', 'expanded'),
  fringe('space', 'Space', '🫧', 'needs', 3, 'noun', 'expanded', 'I need space'),
  fringe('hug', 'Hug', '🤗', 'needs', 4, 'verb', 'expanded'),
  fringe('ouch', 'Ouch', '😣', 'needs', 5, 'adjective', 'developing', 'ouch it hurts'),
  fringe('tummy', 'Tummy', '🤢', 'needs', 6, 'noun', 'developing', 'my tummy'),
  fringe('head', 'Head', '🤕', 'needs', 7, 'noun', 'developing', 'my head'),

  fringe('listen', 'Listen', '👂', 'actions', 0, 'verb', 'expanded'),
  fringe('come', 'Come', '🤙', 'actions', 1, 'verb', 'expanded'),
  fringe('sit', 'Sit', '🪑', 'actions', 2, 'verb', 'expanded'),
  fringe('walk', 'Walk', '🚶', 'actions', 3, 'verb', 'expanded'),
  fringe('read', 'Read', '📖', 'actions', 4, 'verb', 'expanded'),
  fringe('music', 'Music', '🎵', 'actions', 5, 'noun', 'expanded'),
]

export function createDefaultAacLibrary(): AacLibrary {
  return {
    categories: PRESET_CATEGORIES.map((c) => ({ ...c })),
    buttons: withMulberryDefaults(PRESET_BUTTONS.map((btn) => ({ ...btn }))),
    prefs: { ...DEFAULT_AAC_PREFS },
    quickTalk: null,
    firstThen: {
      ...DEFAULT_FIRST_THEN,
      first: { ...DEFAULT_FIRST_THEN.first! },
      then: { ...DEFAULT_FIRST_THEN.then! },
    },
    savedPhrases: [],
    recentPhrases: [],
    customScripts: [],
    sessionNotes: [],
    partnerModelPath: ['i', 'want'],
    voiceBank: {},
    gestalts: [],
    speechMap: [],
    lastPartnerUtterance: '',
    favoritePlaces: [],
    usageLog: [],
    vsdScenes: [],
  }
}

function normalizeFirstThenSlot(raw: unknown): AacFirstThenSlot | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<AacFirstThenSlot>
  if (typeof s.label !== 'string' || !s.label.trim()) return null
  return {
    label: s.label.trim().slice(0, 40),
    emoji: (typeof s.emoji === 'string' && s.emoji ? s.emoji : '💬').slice(0, 8),
    photoDataUrl: sanitizeImageMediaUrl(s.photoDataUrl),
    buttonId: typeof s.buttonId === 'string' ? s.buttonId : undefined,
  }
}

function normalizeFirstThen(saved?: Partial<AacFirstThenBoard> | null): AacFirstThenBoard {
  if (!saved) {
    return {
      first: DEFAULT_FIRST_THEN.first ? { ...DEFAULT_FIRST_THEN.first } : null,
      then: DEFAULT_FIRST_THEN.then ? { ...DEFAULT_FIRST_THEN.then } : null,
      firstComplete: false,
    }
  }
  return {
    first: normalizeFirstThenSlot(saved.first),
    then: normalizeFirstThenSlot(saved.then),
    firstComplete: Boolean(saved.firstComplete),
  }
}

function normalizeQuickTalk(saved?: AacQuickTalkStrip | null): AacQuickTalkStrip | null {
  if (!saved || !Array.isArray(saved.words) || !saved.words.length) return null
  const words = saved.words
    .filter((w) => w && typeof w.label === 'string' && w.label.trim())
    .slice(0, 12)
    .map((w, i) => ({
      id: typeof w.id === 'string' && w.id ? w.id : `qt-${i}-${w.label}`,
      label: w.label.trim().slice(0, 32),
      emoji: (w.emoji || '💬').slice(0, 8),
      speak: typeof w.speak === 'string' ? w.speak : undefined,
    }))
  if (!words.length) return null
  return {
    title: (saved.title || 'Today’s words').trim().slice(0, 48),
    words,
  }
}

/** Apply an age-stage recommendation — unlocks growth without moving slots. */
export function prefsForStage(stage: AacStage, layout?: AacGridLayout): Partial<AacPrefs> {
  const meta = AAC_STAGES.find((s) => s.id === stage) ?? AAC_STAGES[0]
  const gridLayout =
    layout && meta.recommendedLayouts.includes(layout) ? layout : meta.defaultLayout
  return {
    stage,
    ageRange: meta.ageRange,
    gridLayout,
    largeButtons: stage !== 'expanded',
    highContrast: stage === 'starter',
    audioLabels: stage !== 'expanded',
    showFolders: stage !== 'starter',
    messageBar: true,
    colorCoding: true,
    corePinned: true,
    setupComplete: true,
  }
}

export function applyStageToLibrary(library: AacLibrary, stage: AacStage, layout?: AacGridLayout): AacLibrary {
  return {
    ...library,
    prefs: { ...library.prefs, ...prefsForStage(stage, layout) },
  }
}

function normalizePrefs(saved?: Partial<AacPrefs> | null): AacPrefs {
  const merged = { ...DEFAULT_AAC_PREFS, ...(saved || {}) }
  const legacy = saved as Partial<AacPrefs> & { columns?: 2 | 3 | 4 }
  if (!saved?.gridLayout && legacy?.columns) {
    merged.gridLayout = legacy.columns === 2 ? '2x3' : legacy.columns === 4 ? '4x4' : '3x4'
  }
  if (!GRID_LAYOUTS.some((g) => g.id === merged.gridLayout)) {
    merged.gridLayout = DEFAULT_AAC_PREFS.gridLayout
  }
  if (!['starter', 'developing', 'expanded'].includes(merged.stage)) {
    merged.stage = DEFAULT_AAC_PREFS.stage
  }
  // Migrate legacy coarse AAC age ranges → fine 3–18 bands (+ adult 18+)
  const legacyAge = merged.ageRange as string
  if (legacyAge === '5-7') merged.ageRange = '7-8'
  else if (legacyAge === '8-12') merged.ageRange = '9-10'
  else if (
    legacyAge === '11-13' ||
    legacyAge === '11-17' ||
    legacyAge === '11-19' ||
    legacyAge === '18-21'
  ) {
    merged.ageRange = '11-18'
  }
  if (!['3-4', '5-6', '7-8', '9-10', '11-18', 'adult'].includes(merged.ageRange)) {
    const fromStage = AAC_STAGES.find((s) => s.id === merged.stage)
    merged.ageRange = fromStage?.ageRange ?? '5-6'
  }
  // Age band is source of truth — never keep adult chrome on a child ageRange.
  if (merged.ageRange === 'adult') merged.userProfile = 'adult'
  else merged.userProfile = 'child'
  merged.speechPitch = clamp(merged.speechPitch, 0.7, 1.6)
  merged.speechRate = clamp(merged.speechRate, 0.6, 1.2)
  merged.speechVolume = clamp(
    typeof merged.speechVolume === 'number' ? merged.speechVolume : 1,
    0.35,
    1,
  )
  if (typeof merged.lockToTalkOnLaunch !== 'boolean') merged.lockToTalkOnLaunch = false
  if (typeof merged.softKioskEnabled !== 'boolean') merged.softKioskEnabled = true
  if (typeof merged.strictLockMode !== 'boolean') merged.strictLockMode = false
  if (![0, 200, 400, 600].includes(merged.touchDelayMs)) merged.touchDelayMs = 0
  if (![0, 1000, 1500, 2000, 3000].includes(merged.repeatCooldownMs)) {
    merged.repeatCooldownMs = 0
  }
  if (merged.touchTrigger !== 'release') merged.touchTrigger = 'press'
  if (typeof merged.aboutMeText !== 'string' || !merged.aboutMeText.trim()) {
    merged.aboutMeText = DEFAULT_ABOUT_ME
  }
  if (merged.activeBoardContext !== 'school') merged.activeBoardContext = 'home'
  if (typeof merged.attentionPhrase !== 'string' || !merged.attentionPhrase.trim()) {
    merged.attentionPhrase = DEFAULT_ATTENTION_PHRASE
  }
  if (typeof merged.attentionEnabled !== 'boolean') merged.attentionEnabled = true
  if (typeof merged.bodyCheckEnabled !== 'boolean') merged.bodyCheckEnabled = true
  if (typeof merged.quickTalkEnabled !== 'boolean') merged.quickTalkEnabled = true
  if (typeof merged.firstThenBarEnabled !== 'boolean') merged.firstThenBarEnabled = false
  if (typeof merged.classroomVolumeBoost !== 'boolean') merged.classroomVolumeBoost = false
  if (typeof merged.strongTapHighlight !== 'boolean') merged.strongTapHighlight = true
  if (
    ![
      'calm-light',
      'sensory-dark',
      'high-contrast',
      'soft-palette',
      'playful-bright',
      'minimalist-dark',
    ].includes(merged.sensoryTheme)
  ) {
    merged.sensoryTheme = 'calm-light'
  }
  if (!['cartoon', 'photos', 'text'].includes(merged.symbolDisplay as string)) {
    merged.symbolDisplay = 'cartoon'
  }
  if (typeof merged.advocacyStripEnabled !== 'boolean') merged.advocacyStripEnabled = true
  if (!['builders', 'gestalt', 'both'].includes(merged.talkPathMode as string)) {
    merged.talkPathMode = 'builders'
  }
  if (!['off', 'gentle', 'strong'].includes(merged.stimDampening as string)) {
    merged.stimDampening = 'gentle'
  }
  if (!['auto', 'en-US', 'en-GB', 'en-AU', 'es'].includes(merged.voiceRegion as string)) {
    merged.voiceRegion = 'auto'
  }
  if (typeof merged.autoReturnFromFolder !== 'boolean') merged.autoReturnFromFolder = true
  if (typeof merged.phrasesBarEnabled !== 'boolean') merged.phrasesBarEnabled = true
  if (typeof merged.scriptsFolderEnabled !== 'boolean') merged.scriptsFolderEnabled = true
  if (typeof merged.partnerModelEnabled !== 'boolean') merged.partnerModelEnabled = false
  if (![0, 500, 800, 1200].includes(merged.dwellMs)) merged.dwellMs = 0
  if (typeof merged.scanningEnabled !== 'boolean') merged.scanningEnabled = false
  if (![800, 1200, 1800].includes(merged.scanningSpeedMs)) merged.scanningSpeedMs = 1200
  if (merged.scanningMode !== 'rowcol') merged.scanningMode = 'linear'
  if (typeof merged.showDeviceStatus !== 'boolean') merged.showDeviceStatus = false
  if (typeof merged.contextBarEnabled !== 'boolean') merged.contextBarEnabled = false
  if (merged.activePlaceId != null) {
    const places = ['home','school','park','zoo','meal','play','bedtime','community']
    if (!places.includes(merged.activePlaceId)) merged.activePlaceId = null
  } else {
    merged.activePlaceId = null
  }
  const moods = ['neutral','excited','calm','frustrated','mad','whisper','question']
  if (!moods.includes(merged.prosodyMood)) merged.prosodyMood = 'neutral'
  if (typeof merged.gestaltBarEnabled !== 'boolean') merged.gestaltBarEnabled = false
  if (typeof merged.regulationMode !== 'boolean') merged.regulationMode = false
  const routines = ['dinner','playtime','bedtime','custom']
  if (!routines.includes(merged.partnerRoutineId)) merged.partnerRoutineId = 'custom'
  if (typeof merged.gpsContextEnabled !== 'boolean') merged.gpsContextEnabled = false
  if (typeof merged.placeManualLock !== 'boolean') merged.placeManualLock = false
  if (![0, 12, 24, 40].includes(merged.edgeDeadZonePx as number)) merged.edgeDeadZonePx = 0
  if (typeof merged.symbolTextBalance !== 'number' || Number.isNaN(merged.symbolTextBalance)) {
    merged.symbolTextBalance = 0.35
  } else {
    merged.symbolTextBalance = Math.min(1, Math.max(0, merged.symbolTextBalance))
  }
  if (typeof merged.maskPaintMode !== 'boolean') merged.maskPaintMode = false
  if (typeof merged.peerPacksEnabled !== 'boolean') merged.peerPacksEnabled = true
  if (merged.maskedSlotStyle !== 'blank') merged.maskedSlotStyle = 'ghost'
  if (typeof merged.pauseDataLogging !== 'boolean') merged.pauseDataLogging = false
  if (![3000, 5000, 8000].includes(merged.unlockHoldMs as number)) merged.unlockHoldMs = 5000
  if (typeof merged.unlockRequireCorners !== 'boolean') merged.unlockRequireCorners = true
  if (typeof merged.unlockRequireChallenge !== 'boolean') merged.unlockRequireChallenge = true
  if (!['easy', 'medium', 'hard'].includes(merged.unlockChallengeDifficulty as string)) {
    merged.unlockChallengeDifficulty = 'hard'
  }
  if (typeof merged.includeAudioInQr !== 'boolean') merged.includeAudioInQr = false
  if (merged.coachingPromptId != null && typeof merged.coachingPromptId !== 'string') {
    merged.coachingPromptId = null
  }
  if (merged.coachingStartedAt != null && typeof merged.coachingStartedAt !== 'number') {
    merged.coachingStartedAt = null
  }
  if (merged.boardLang !== 'es') merged.boardLang = 'en'
  if (typeof merged.babbleMode !== 'boolean') merged.babbleMode = false
  if (typeof merged.fatigueAssistAuto !== 'boolean') merged.fatigueAssistAuto = true
  if (merged.fatigueAssistManual != null && typeof merged.fatigueAssistManual !== 'boolean') {
    merged.fatigueAssistManual = null
  }
  if (!['young', 'child', 'teen', 'adult'].includes(merged.voiceAgeBand as string)) {
    merged.voiceAgeBand = 'child'
  }
  if (typeof merged.phonicsEnabled !== 'boolean') merged.phonicsEnabled = false
  if (typeof merged.reactionsStripEnabled !== 'boolean') merged.reactionsStripEnabled = false
  if (typeof merged.floorHoldEnabled !== 'boolean') merged.floorHoldEnabled = true
  if (merged.userProfile !== 'adult') merged.userProfile = 'child'
  const commLevels = ['emerging', 'early', 'developing', 'established']
  if (merged.communicationLevel != null && !commLevels.includes(merged.communicationLevel)) {
    merged.communicationLevel = null
  }
  if (merged.userProfile === 'child') merged.communicationLevel = null
  const onboardIds = ['kid-early', 'adult-literate', 'adult-symbol']
  if (merged.onboardingPresetId != null && !onboardIds.includes(merged.onboardingPresetId)) {
    merged.onboardingPresetId = null
  }
  if (!['symbols', 'keyboard', 'mixed'].includes(merged.talkSurface as string)) {
    merged.talkSurface = 'symbols'
  }
  if (typeof merged.stripShowSymbols !== 'boolean') merged.stripShowSymbols = true
  if (!Array.isArray(merged.textOnlyButtonIds)) merged.textOnlyButtonIds = []
  else {
    merged.textOnlyButtonIds = merged.textOnlyButtonIds.filter(
      (id): id is string => typeof id === 'string' && id.length > 0,
    )
  }
  if (typeof merged.quickPhraseBanksEnabled !== 'boolean') {
    merged.quickPhraseBanksEnabled = false
  }
  const banks = ['medical', 'workplace', 'social', 'small-talk']
  if (!banks.includes(merged.activeQuickPhraseBankId as string)) {
    merged.activeQuickPhraseBankId = 'social'
  }
  const moodBoardIds = ['school-work', 'tired-sensory', 'medical-emergency']
  if (merged.activeMoodBoardId != null && !moodBoardIds.includes(merged.activeMoodBoardId)) {
    merged.activeMoodBoardId = null
  }
  if (
    merged.moodMaskSnapshot != null &&
    (typeof merged.moodMaskSnapshot !== 'object' || Array.isArray(merged.moodMaskSnapshot))
  ) {
    merged.moodMaskSnapshot = null
  }
  merged.moodBoardPrefsSnapshot = normalizeMoodBoardPrefsSnapshot(merged.moodBoardPrefsSnapshot)
  if (merged.layoutVersion !== DEFAULT_AAC_PREFS.layoutVersion) {
    // One-time migrations — never rearrange core motor-planning slots.
    const neverConfigured = !saved?.setupComplete
    const from = typeof merged.layoutVersion === 'number' ? merged.layoutVersion : 0
    merged.gridLayout = '4x4'
    merged.showFolders = neverConfigured ? true : merged.showFolders
    if (neverConfigured) {
      merged.stage = 'expanded'
      merged.ageRange = '9-10'
      merged.largeButtons = false
      merged.highContrast = false
    }
    // v3: calm Talk first viewport — hide adult chrome by default (features stay in ⋯ / Quick-Edit).
    if (from < 3) {
      merged.firstThenBarEnabled = false
      merged.gestaltBarEnabled = false
      merged.contextBarEnabled = false
      merged.showDeviceStatus = false
      merged.maskPaintMode = false
      // Clear transient coaching chrome on migrate
      merged.coachingPromptId = null
      merged.coachingStartedAt = null
    }
    // v4: parent/SLP wave — advocacy strip on; builders path; gentle stim dampening.
    if (from < 4) {
      if (typeof saved?.advocacyStripEnabled !== 'boolean') merged.advocacyStripEnabled = true
      if (!saved?.talkPathMode) merged.talkPathMode = 'builders'
      if (!saved?.stimDampening) merged.stimDampening = 'gentle'
      if (!saved?.voiceRegion) merged.voiceRegion = 'auto'
      // Keep gestalt chrome collapsed unless grown-up already enabled it or chose gestalt path
      if (merged.talkPathMode === 'builders') merged.gestaltBarEnabled = false
      if (merged.talkPathMode === 'gestalt' || merged.talkPathMode === 'both') {
        merged.gestaltBarEnabled = true
      }
    }
    // v5: dual-mode strip + guided presets — existing users keep symbols surface.
    if (from < 5) {
      if (!saved?.talkSurface) merged.talkSurface = 'symbols'
      if (typeof saved?.stripShowSymbols !== 'boolean') merged.stripShowSymbols = true
      if (!Array.isArray(saved?.textOnlyButtonIds)) merged.textOnlyButtonIds = []
      if (typeof saved?.quickPhraseBanksEnabled !== 'boolean') {
        merged.quickPhraseBanksEnabled = false
      }
      if (merged.onboardingPresetId === undefined) merged.onboardingPresetId = null
    }
    // v6: mood / environment quick-switch — default everyday (null).
    if (from < 6) {
      if (merged.activeMoodBoardId === undefined) merged.activeMoodBoardId = null
      if (merged.moodMaskSnapshot === undefined) merged.moodMaskSnapshot = null
      if (merged.moodBoardPrefsSnapshot === undefined) merged.moodBoardPrefsSnapshot = null
    }
    // v7: playful/minimalist themes + symbol display + contextual prompts.
    if (from < 7) {
      if (!saved?.symbolDisplay) merged.symbolDisplay = 'cartoon'
      if (typeof saved?.spokenSentenceCount !== 'number') merged.spokenSentenceCount = 0
      if (!saved?.contextualPrompts) {
        merged.contextualPrompts = { ...DEFAULT_AAC_PREFS.contextualPrompts }
      }
      // Legacy mood saves only stored mask flags — Everyday still restores masks.
      if (merged.moodBoardPrefsSnapshot === undefined) merged.moodBoardPrefsSnapshot = null
    }
    merged.layoutVersion = DEFAULT_AAC_PREFS.layoutVersion
  }
  if (typeof merged.spokenSentenceCount !== 'number' || Number.isNaN(merged.spokenSentenceCount)) {
    merged.spokenSentenceCount = 0
  } else {
    merged.spokenSentenceCount = Math.max(0, Math.floor(merged.spokenSentenceCount))
  }
  const cp = merged.contextualPrompts
  merged.contextualPrompts = {
    guidedAccessDismissed: Boolean(cp?.guidedAccessDismissed),
    personalizationDismissed: Boolean(cp?.personalizationDismissed),
    tuningAccessDismissed: Boolean(cp?.tuningAccessDismissed),
    guidedAccessShown: Boolean(cp?.guidedAccessShown),
  }
  return merged
}

function clamp(n: number, min: number, max: number) {
  if (typeof n !== 'number' || Number.isNaN(n)) return min
  return Math.min(max, Math.max(min, n))
}

function normalizeMoodBoardPrefsSnapshot(
  raw: unknown,
): AacMoodBoardPrefsSnapshot | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const s = raw as Partial<AacMoodBoardPrefsSnapshot>
  const themes = [
    'calm-light',
    'sensory-dark',
    'high-contrast',
    'soft-palette',
    'playful-bright',
    'minimalist-dark',
  ]
  if (!themes.includes(s.sensoryTheme as string)) return null
  if (typeof s.highContrast !== 'boolean') return null
  if (s.activeBoardContext !== 'home' && s.activeBoardContext !== 'school') return null
  if (typeof s.showFolders !== 'boolean') return null
  return {
    sensoryTheme: s.sensoryTheme as AacSensoryTheme,
    highContrast: s.highContrast,
    activeBoardContext: s.activeBoardContext,
    showFolders: s.showFolders,
  }
}

function inferPartOfSpeech(btn: Partial<AacButton>): AacPartOfSpeech {
  if (btn.partOfSpeech) return btn.partOfSpeech
  const cat = btn.categoryId
  if (cat === 'people' || cat === 'core') {
    const id = (btn.id || '').toLowerCase()
    if (['i', 'you', 'me', 'my', 'mom', 'dad', 'teacher', 'friend'].includes(id)) return 'pronoun'
  }
  if (cat === 'feelings') return 'adjective'
  if (cat === 'actions') return 'verb'
  if (cat === 'food' || cat === 'places' || cat === 'needs' || cat === 'family') return 'noun'
  if (['yes', 'no', 'help', 'please', 'thankyou', 'wait'].includes((btn.id || '').toLowerCase())) {
    return 'social'
  }
  return 'misc'
}

/** Merge saved library with new presets (adds missing preset buttons/categories). */
export function mergeAacLibrary(saved?: Partial<AacLibrary> | null): AacLibrary {
  const base = createDefaultAacLibrary()
  if (!saved) return base

  const catById = new Map(base.categories.map((c) => [c.id, c]))
  for (const c of saved.categories ?? []) {
    if (!c?.id) continue
    const prev = catById.get(c.id)
    if (!prev) {
      catById.set(c.id, { ...c, source: c.source ?? 'custom' })
      continue
    }
    // Refresh preset folder titles/emoji; keep custom hide flags from save
    catById.set(c.id, {
      ...prev,
      ...c,
      ...(prev.source === 'preset'
        ? {
            title: prev.title,
            emoji: prev.emoji,
            order: prev.order,
            minStage: prev.minStage,
            source: 'preset' as const,
          }
        : {}),
      hidden: c.hidden ?? prev.hidden,
    })
  }

  const btnById = new Map(base.buttons.map((b) => [b.id, b]))
  for (const btn of saved.buttons ?? []) {
    if (!btn?.id || !btn.label) continue
    const prev = btnById.get(btn.id)
    const partOfSpeech = inferPartOfSpeech(btn)
    btnById.set(
      btn.id,
      prev
        ? {
            ...prev,
            ...btn,
            // Preset motor-planning slots + category win so growth never relocates words
            ...(prev.source === 'preset'
              ? {
                  categoryId: prev.categoryId,
                  row: prev.row,
                  col: prev.col,
                  order: prev.order,
                  minStage: prev.minStage,
                  partOfSpeech: prev.partOfSpeech,
                }
              : {
                  row: btn.row ?? prev.row,
                  col: btn.col ?? prev.col,
                  minStage: btn.minStage ?? prev.minStage,
                  partOfSpeech: btn.partOfSpeech ?? prev.partOfSpeech ?? partOfSpeech,
                }),
            // Keep family media / labels / mask from save
            label: btn.label || prev.label,
            speak: btn.speak ?? prev.speak,
            emoji: btn.emoji || prev.emoji,
            hidden: btn.hidden ?? prev.hidden,
            masked: btn.masked ?? prev.masked,
            forms: btn.forms ?? prev.forms,
            boardContext:
              prev.source === 'preset'
                ? (prev.boardContext ?? btn.boardContext ?? 'both')
                : (btn.boardContext ?? prev.boardContext ?? 'both'),
            photoDataUrl: sanitizeImageMediaUrl(btn.photoDataUrl ?? prev.photoDataUrl),
            signPhotoDataUrl: sanitizeImageMediaUrl(btn.signPhotoDataUrl ?? prev.signPhotoDataUrl),
            audioDataUrl: sanitizeAudioMediaUrl(btn.audioDataUrl ?? prev.audioDataUrl),
            mulberryFile: sanitizeMulberryFile(btn.mulberryFile ?? prev.mulberryFile),
          }
        : {
            ...btn,
            emoji: btn.emoji || '💬',
            categoryId: btn.categoryId || 'family',
            order: typeof btn.order === 'number' ? btn.order : 999,
            source: btn.source ?? 'custom',
            partOfSpeech,
            minStage: btn.minStage ?? 'developing',
            boardContext: btn.boardContext ?? 'both',
            photoDataUrl: sanitizeImageMediaUrl(btn.photoDataUrl),
            signPhotoDataUrl: sanitizeImageMediaUrl(btn.signPhotoDataUrl),
            audioDataUrl: sanitizeAudioMediaUrl(btn.audioDataUrl),
            mulberryFile: sanitizeMulberryFile(btn.mulberryFile),
          },
    )
  }

  const baseExtras = createDefaultAacLibrary()
  return {
    categories: [...catById.values()].sort((a, b) => a.order - b.order),
    buttons: withMulberryDefaults(
      [...btnById.values()].sort(
        (a, b) => a.categoryId.localeCompare(b.categoryId) || a.order - b.order,
      ),
    ),
    prefs: normalizePrefs(saved.prefs),
    quickTalk: normalizeQuickTalk(saved.quickTalk),
    firstThen: normalizeFirstThen(saved.firstThen),
    savedPhrases: Array.isArray(saved.savedPhrases) ? saved.savedPhrases : baseExtras.savedPhrases,
    recentPhrases: Array.isArray(saved.recentPhrases) ? saved.recentPhrases : baseExtras.recentPhrases,
    customScripts: Array.isArray(saved.customScripts) ? saved.customScripts : baseExtras.customScripts,
    sessionNotes: Array.isArray(saved.sessionNotes) ? saved.sessionNotes : baseExtras.sessionNotes,
    usageLog: Array.isArray((saved as AacLibrary).usageLog)
      ? ((saved as AacLibrary).usageLog as import('./aacUsage').AacUsageEvent[])
      : baseExtras.usageLog,
    vsdScenes: Array.isArray((saved as { vsdScenes?: unknown }).vsdScenes)
      ? ((saved as AacLibrary).vsdScenes as import('./aacVsd').AacVsdScene[]).map((scene) => ({
          ...scene,
          photoDataUrl: sanitizeImageMediaUrl(scene.photoDataUrl),
          sampleSrc: sanitizeImageMediaUrl(scene.sampleSrc),
        }))
      : baseExtras.vsdScenes,
    partnerModelPath: Array.isArray(saved.partnerModelPath)
      ? saved.partnerModelPath.filter((x): x is string => typeof x === 'string')
      : baseExtras.partnerModelPath,
    gestalts: Array.isArray(saved.gestalts)
      ? saved.gestalts.map((g) => ({
          ...g,
          audioDataUrl: sanitizeAudioMediaUrl(g.audioDataUrl),
        }))
      : baseExtras.gestalts,
    speechMap: Array.isArray(saved.speechMap) ? saved.speechMap : baseExtras.speechMap,
    lastPartnerUtterance:
      typeof saved.lastPartnerUtterance === 'string' ? saved.lastPartnerUtterance : '',
    favoritePlaces: Array.isArray(saved.favoritePlaces)
      ? migrateFavoritePlacesOffSettings(
          saved.favoritePlaces as import('./aacTherapist').AacFavoritePlace[],
        )
      : [],
    voiceBank: (() => {
      if (!saved.voiceBank || typeof saved.voiceBank !== 'object') return {}
      const out: Record<string, string> = {}
      for (const [id, url] of Object.entries(saved.voiceBank)) {
        const safe = sanitizeAudioMediaUrl(url)
        if (safe) out[id] = safe
      }
      return out
    })(),
  }
}

export function layoutMeta(layout: AacGridLayout) {
  return GRID_LAYOUTS.find((g) => g.id === layout) ?? GRID_LAYOUTS[1]
}

export function gridColumns(layout: AacGridLayout): number {
  return layoutMeta(layout).columns
}

export function gridRows(layout: AacGridLayout): number {
  return layoutMeta(layout).rows
}

/**
 * Core words unlocked for the current stage, still at permanent coordinates.
 * Masked words are included so their slots stay reserved (progressive vocab).
 */
export function coreButtonsForStage(library: AacLibrary) {
  const stage = library.prefs.stage
  return library.buttons
    .filter(
      (b) =>
        !b.hidden &&
        b.categoryId === 'core' &&
        typeof b.row === 'number' &&
        typeof b.col === 'number' &&
        stageAtLeast(stage, b.minStage ?? 'starter'),
    )
    .sort((a, b) => (a.row! - b.row!) * AAC_MASTER_COLS + (a.col! - b.col!))
}

/** Interactive (unmasked) core buttons in the viewport. */
export function activeCoreButtonsInViewport(library: AacLibrary) {
  return coreButtonsInViewport(library).filter((b) => !b.masked)
}

/**
 * Core cells on the fixed Fitzgerald 4×4 map (absolute positions).
 * Talk always shows the full master grid — legacy `gridLayout` prefs must not hide slots.
 */
export function coreButtonsInViewport(library: AacLibrary) {
  return coreButtonsForStage(library).filter(
    (b) => b.row! < AAC_MASTER_ROWS && b.col! < AAC_MASTER_COLS,
  )
}

export function visibleCategories(library: AacLibrary) {
  const stage = library.prefs.stage
  return library.categories
    .filter((c) => {
      if (c.hidden) return false
      if (c.id === 'core') return true
      if (!library.prefs.showFolders) return false
      return stageAtLeast(stage, c.minStage ?? 'expanded')
    })
    .sort((a, b) => a.order - b.order)
}

export function fringeCategories(library: AacLibrary) {
  return visibleCategories(library).filter((c) => c.id !== 'core')
}

function matchesAudience(btn: AacButton, profile: AacPrefs['userProfile']): boolean {
  const audience = btn.audience ?? 'both'
  if (audience === 'both') return true
  return audience === profile
}

export function buttonsForCategory(library: AacLibrary, categoryId: string) {
  const stage = library.prefs.stage
  const ctx = library.prefs.activeBoardContext
  const profile = library.prefs.userProfile === 'adult' ? 'adult' : 'child'
  return library.buttons
    .filter(
      (b) =>
        !b.hidden &&
        !b.masked &&
        b.categoryId === categoryId &&
        stageAtLeast(stage, b.minStage ?? 'starter') &&
        matchesBoardContext(b, ctx) &&
        matchesAudience(b, profile),
    )
    .sort((a, b) => a.order - b.order)
}

/** Editor list: includes masked words so SLPs can unmask without shifting slots. */
export function buttonsForCategoryEditor(library: AacLibrary, categoryId: string) {
  const stage = library.prefs.stage
  const ctx = library.prefs.activeBoardContext
  return library.buttons
    .filter(
      (b) =>
        !b.hidden &&
        b.categoryId === categoryId &&
        stageAtLeast(stage, b.minStage ?? 'starter') &&
        // Editor shows active context + both; core always
        matchesBoardContext(b, ctx),
    )
    .sort((a, b) => a.order - b.order)
}

function mulberrySrcFor(button: AacButton): string | undefined {
  const file =
    button.mulberryFile ||
    resolveMulberryFileSync(button.label, mulberryLookup.byKey) ||
    resolveMulberryFileSync(button.speak || '', mulberryLookup.byKey)
  return file ? mulberryUrl(file) : undefined
}

export function resolveAacVisual(
  button: AacButton,
  mode: AacDisplayMode,
  symbolDisplay: AacSymbolDisplay = 'cartoon',
): { kind: 'photo' | 'sign' | 'emoji' | 'mulberry' | 'text'; src?: string; emoji: string } {
  // User symbol preference wins over legacy displayMode for Talk tiles.
  if (symbolDisplay === 'text') {
    return { kind: 'text', emoji: '' }
  }
  if (symbolDisplay === 'photos') {
    if (button.photoDataUrl) return { kind: 'photo', src: button.photoDataUrl, emoji: button.emoji }
    // Graceful fallback: text only — Soft Steps does not ship stock photos.
    return { kind: 'text', emoji: '' }
  }
  // cartoon — Mulberry (CC BY-SA) then emoji; photos still win in auto legacy mode below
  if (symbolDisplay === 'cartoon') {
    if (mode === 'photo' && button.photoDataUrl) {
      return { kind: 'photo', src: button.photoDataUrl, emoji: button.emoji }
    }
    const mulberry = mulberrySrcFor(button)
    if (mulberry) return { kind: 'mulberry', src: mulberry, emoji: button.emoji }
    return { kind: 'emoji', emoji: button.emoji }
  }
  if (mode === 'photo' && button.photoDataUrl) return { kind: 'photo', src: button.photoDataUrl, emoji: button.emoji }
  if (mode === 'sign' && button.signPhotoDataUrl)
    return { kind: 'sign', src: button.signPhotoDataUrl, emoji: button.emoji }
  if (mode === 'mulberry') {
    const src = mulberrySrcFor(button)
    if (src) return { kind: 'mulberry', src, emoji: button.emoji }
    return { kind: 'emoji', emoji: button.emoji }
  }
  if (mode === 'emoji') return { kind: 'emoji', emoji: button.emoji }
  // auto: parent photo → Mulberry → sign → emoji
  if (button.photoDataUrl) return { kind: 'photo', src: button.photoDataUrl, emoji: button.emoji }
  const mulberry = mulberrySrcFor(button)
  if (mulberry) return { kind: 'mulberry', src: mulberry, emoji: button.emoji }
  if (button.signPhotoDataUrl) return { kind: 'sign', src: button.signPhotoDataUrl, emoji: button.emoji }
  return { kind: 'emoji', emoji: button.emoji }
}

/** Attach Mulberry filenames onto buttons that still lack an explicit assignment. */
export function withMulberryDefaults(buttons: AacButton[]): AacButton[] {
  return buttons.map((b) => {
    if (b.mulberryFile) return b
    const file =
      resolveMulberryFileSync(b.label, mulberryLookup.byKey) ||
      resolveMulberryFileSync(b.speak || '', mulberryLookup.byKey)
    return file ? { ...b, mulberryFile: file } : b
  })
}
