/**
 * Environment / mood quick-switch boards for shared devices.
 * User-reachable (no caregiver gate). Core 4×4 slots never rearrange —
 * moods only change fringe context, masking, and optional emergency card.
 */

import { applyMaskPreset, type AacMaskPresetId } from './aacMaskPresets'
import type {
  AacBoardContextId,
  AacLibrary,
  AacMoodBoardPrefsSnapshot,
  AacPrefs,
  AacSensoryTheme,
} from './aacPresets'

export const AAC_MOOD_BOARD_IDS = [
  'school-work',
  'tired-sensory',
  'medical-emergency',
] as const

export type AacMoodBoardId = (typeof AAC_MOOD_BOARD_IDS)[number]

export type AacMoodBoard = {
  id: AacMoodBoardId
  label: string
  shortLabel: string
  blurb: string
  /** Dense school/work vs simplified vs medical card */
  kind: 'dense' | 'simplified' | 'emergency'
  boardContext: AacBoardContextId
  maskPreset: AacMaskPresetId
  sensoryTheme?: AacSensoryTheme
  /** Show medical/emergency card overlay (core paused underneath, not moved). */
  showEmergencyCard: boolean
}

export const AAC_MOOD_BOARDS: AacMoodBoard[] = [
  {
    id: 'school-work',
    label: 'School / Work',
    shortLabel: 'School',
    blurb: 'Denser fringe for class or workplace — same core slots.',
    kind: 'dense',
    boardContext: 'school',
    maskPreset: 'clear',
    sensoryTheme: 'calm-light',
    showEmergencyCard: false,
  },
  {
    id: 'tired-sensory',
    label: 'Tired / Sensory / Pain',
    shortLabel: 'Tired',
    blurb: 'Simplified essentials for overload, fatigue, or pain days.',
    kind: 'simplified',
    boardContext: 'home',
    maskPreset: 'fatigue-simplify',
    sensoryTheme: 'soft-palette',
    showEmergencyCard: false,
  },
  {
    id: 'medical-emergency',
    label: 'Medical / Emergency',
    shortLabel: 'Medical',
    blurb: 'High-contrast emergency card — help, pain, allergy, call for help.',
    kind: 'emergency',
    boardContext: 'home',
    maskPreset: 'essential-needs',
    sensoryTheme: 'high-contrast',
    showEmergencyCard: true,
  },
]

export type AacEmergencyPhrase = {
  id: string
  label: string
  speak: string
  emoji: string
}

/** Offline emergency phrases — spoken immediately; no accounts. */
export const AAC_EMERGENCY_PHRASES: AacEmergencyPhrase[] = [
  { id: 'em-help', label: 'I need help', speak: 'I need help.', emoji: '🆘' },
  { id: 'em-pain', label: 'I am in pain', speak: 'I am in pain.', emoji: '💢' },
  { id: 'em-allergy', label: 'Allergy emergency', speak: 'This is an allergy emergency.', emoji: '⚠️' },
  { id: 'em-breath', label: 'Hard to breathe', speak: 'I am having trouble breathing.', emoji: '😮‍💨' },
  { id: 'em-call', label: 'Call for help', speak: 'Please call for help now.', emoji: '📞' },
  { id: 'em-stop', label: 'Stop', speak: 'Stop.', emoji: '🛑' },
  { id: 'em-meds', label: 'I need medicine', speak: 'I need my medicine.', emoji: '💊' },
  { id: 'em-wait', label: 'Please wait', speak: 'Please wait with me.', emoji: '⏳' },
]

export function normalizeMoodBoardId(
  raw: string | null | undefined,
): AacMoodBoardId | null {
  if (raw && (AAC_MOOD_BOARD_IDS as readonly string[]).includes(raw)) {
    return raw as AacMoodBoardId
  }
  return null
}

export function getMoodBoard(id: AacMoodBoardId): AacMoodBoard {
  return AAC_MOOD_BOARDS.find((b) => b.id === id) ?? AAC_MOOD_BOARDS[0]
}

export type MoodApplyResult = {
  library: AacLibrary
  /** Snapshot of prior masked flags so clearing a mood can restore. */
  maskSnapshot: Record<string, boolean>
  /** Snapshot of prefs moods mutate so Everyday can restore theme/context. */
  prefsSnapshot: AacMoodBoardPrefsSnapshot
}

export function captureMoodBoardPrefsSnapshot(prefs: AacPrefs): AacMoodBoardPrefsSnapshot {
  return {
    sensoryTheme: prefs.sensoryTheme,
    highContrast: Boolean(prefs.highContrast),
    activeBoardContext: prefs.activeBoardContext === 'school' ? 'school' : 'home',
    showFolders: Boolean(prefs.showFolders),
  }
}

/**
 * Apply a mood board: fringe context + mask preset (+ theme hints).
 * Never rewrites core row/col. Snapshot prior masks + mutable prefs for restore.
 */
export function applyMoodBoardToLibrary(
  library: AacLibrary,
  moodId: AacMoodBoardId,
): MoodApplyResult {
  const mood = getMoodBoard(moodId)
  const maskSnapshot: Record<string, boolean> = {}
  for (const b of library.buttons) {
    if (b.masked) maskSnapshot[b.id] = true
  }
  const prefsSnapshot = captureMoodBoardPrefsSnapshot(library.prefs)
  const maskedButtons = applyMaskPreset(library, mood.maskPreset)
  const prefs: AacPrefs = {
    ...library.prefs,
    activeBoardContext: mood.boardContext,
    activeMoodBoardId: mood.id,
    sensoryTheme: mood.sensoryTheme ?? library.prefs.sensoryTheme,
    highContrast: mood.sensoryTheme === 'high-contrast' ? true : library.prefs.highContrast,
    showFolders: mood.kind === 'dense' ? true : library.prefs.showFolders,
  }
  return {
    library: {
      ...library,
      buttons: maskedButtons,
      prefs,
    },
    maskSnapshot,
    prefsSnapshot,
  }
}

/** Restore masks + mood-mutated prefs from snapshots and clear active mood. */
export function clearMoodBoard(
  library: AacLibrary,
  maskSnapshot: Record<string, boolean> | null | undefined,
  prefsSnapshot?: AacMoodBoardPrefsSnapshot | null,
): AacLibrary {
  const buttons = library.buttons.map((b) => ({
    ...b,
    masked: Boolean(maskSnapshot?.[b.id]),
  }))
  const restoredPrefs: AacPrefs = {
    ...library.prefs,
    activeMoodBoardId: null,
    moodMaskSnapshot: null,
    moodBoardPrefsSnapshot: null,
  }
  if (prefsSnapshot) {
    restoredPrefs.sensoryTheme = prefsSnapshot.sensoryTheme
    restoredPrefs.highContrast = prefsSnapshot.highContrast
    restoredPrefs.activeBoardContext = prefsSnapshot.activeBoardContext
    restoredPrefs.showFolders = prefsSnapshot.showFolders
  }
  return {
    ...library,
    buttons,
    prefs: restoredPrefs,
  }
}
