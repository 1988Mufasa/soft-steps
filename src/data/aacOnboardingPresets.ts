/**
 * Guided onboarding presets — Kid / Adult Literate / Adult Symbol.
 * Applies profile, level, layout, theme, and Talk surface defaults.
 * Existing users (setupComplete) migrate unchanged; presets are opt-in at setup
 * or later behind the caregiver gate. Core 4×4 slots never rearrange.
 *
 * Tension: Adult Literate opens to a keyboard surface. Fixed 4×4 core remains
 * the guarantee for all symbol-grid modes; keyboard is an added Talk surface.
 */

import { applyUserAgeSettingToLibrary } from './aacLevels'
import {
  interactionDefaultsForProfile,
  sensoryDefaultsForProfile,
  type UserProfileKind,
} from './aacProfileChrome'
import type { AacCommLevel } from './aacCommunicationLevels'
import type { AacLibrary, AacPrefs, AacSensoryTheme } from './aacPresets'
import type { AgeSetting } from './ageBands'
import type { SensoryPrefs } from '../types'

/** Guided starting profiles offered during AAC setup. */
export const AAC_ONBOARDING_PRESET_IDS = [
  'kid-early',
  'adult-literate',
  'adult-symbol',
] as const

export type AacOnboardingPresetId = (typeof AAC_ONBOARDING_PRESET_IDS)[number]

/** Talk input surface — keyboard is additive; symbol grids keep fixed 4×4. */
export type AacTalkSurface = 'symbols' | 'keyboard' | 'mixed'

export type AacOnboardingPreset = {
  id: AacOnboardingPresetId
  label: string
  blurb: string
  /** Short chip label on the setup picker. */
  chipLabel: string
  profileKind: UserProfileKind
  ageSetting: AgeSetting
  /** Adult communication level (ignored for child). */
  communicationLevel: AacCommLevel | null
  talkSurface: AacTalkSurface
  sensoryTheme: AacSensoryTheme
  /** Prefer showing symbols on strip chips (literacy can turn per-button off). */
  stripShowSymbols: boolean
  prefs: Partial<AacPrefs>
  sensory: Partial<SensoryPrefs>
}

export const AAC_ONBOARDING_PRESETS: AacOnboardingPreset[] = [
  {
    id: 'kid-early',
    label: 'Kid / Early Communicator',
    chipLabel: 'Kid',
    blurb:
      'High-contrast Fitzgerald color grids, larger targets, fun sound options, and child-friendly core (play, toys, school, family).',
    profileKind: 'child',
    ageSetting: '5-6',
    communicationLevel: null,
    talkSurface: 'symbols',
    sensoryTheme: 'playful-bright',
    stripShowSymbols: true,
    prefs: {
      largeButtons: true,
      highContrast: true,
      colorCoding: true,
      buttonAnimations: true,
      tapSounds: true,
      reactionsStripEnabled: true,
      phonicsEnabled: false,
      symbolTextBalance: 0.15,
      voiceAgeBand: 'young',
      speechPitch: 1.28,
      speechRate: 0.92,
      showFolders: true,
      peerPacksEnabled: false,
      displayMode: 'mulberry',
      symbolDisplay: 'cartoon',
      talkSurface: 'symbols',
      stripShowSymbols: true,
      quickPhraseBanksEnabled: false,
    },
    sensory: {
      muteCelebrations: false,
      voiceStyle: 'child',
      largeTapTargets: true,
      highContrast: true,
      mutedPalette: false,
      disableSuddenAnimations: false,
    },
  },
  {
    id: 'adult-literate',
    label: 'Adult / Literate',
    chipLabel: 'Adult keyboard',
    blurb:
      'Opens to a modern keyboard with offline predictive text and quick-phrase banks (medical, workplace, social, small talk). Clean typography — no childish icons.',
    profileKind: 'adult',
    ageSetting: 'adult',
    communicationLevel: 'established',
    talkSurface: 'keyboard',
    sensoryTheme: 'minimalist-dark',
    stripShowSymbols: false,
    prefs: {
      largeButtons: false,
      highContrast: false,
      colorCoding: false,
      buttonAnimations: false,
      tapSounds: false,
      reactionsStripEnabled: false,
      phonicsEnabled: false,
      babbleMode: false,
      symbolTextBalance: 0.85,
      voiceAgeBand: 'adult',
      speechPitch: 1.0,
      speechRate: 1.0,
      showFolders: true,
      peerPacksEnabled: true,
      displayMode: 'emoji',
      symbolDisplay: 'text',
      talkSurface: 'keyboard',
      stripShowSymbols: false,
      quickPhraseBanksEnabled: true,
      stimDampening: 'off',
    },
    sensory: {
      muteCelebrations: true,
      voiceStyle: 'clear',
      largeTapTargets: false,
      highContrast: false,
      mutedPalette: true,
      disableSuddenAnimations: true,
    },
  },
  {
    id: 'adult-symbol',
    label: 'Adult Symbol / Aphasia',
    chipLabel: 'Adult symbols',
    blurb:
      'Adult-appropriate symbols with larger text. Realistic / clean icons — no toy-like look. Core 4×4 stays fixed for motor planning.',
    profileKind: 'adult',
    ageSetting: 'adult',
    communicationLevel: 'early',
    talkSurface: 'symbols',
    sensoryTheme: 'soft-palette',
    stripShowSymbols: true,
    prefs: {
      largeButtons: true,
      highContrast: false,
      colorCoding: true,
      buttonAnimations: false,
      tapSounds: false,
      reactionsStripEnabled: false,
      phonicsEnabled: false,
      babbleMode: false,
      symbolTextBalance: 0.42,
      voiceAgeBand: 'adult',
      speechPitch: 1.0,
      speechRate: 0.96,
      showFolders: true,
      peerPacksEnabled: false,
      displayMode: 'mulberry',
      symbolDisplay: 'photos',
      talkSurface: 'symbols',
      stripShowSymbols: true,
      quickPhraseBanksEnabled: true,
      audioLabels: true,
      stimDampening: 'off',
    },
    sensory: {
      muteCelebrations: true,
      voiceStyle: 'clear',
      largeTapTargets: true,
      largeText: true,
      highContrast: false,
      mutedPalette: true,
      disableSuddenAnimations: true,
    },
  },
]

export function normalizeOnboardingPresetId(
  raw: string | null | undefined,
): AacOnboardingPresetId | null {
  if (raw && (AAC_ONBOARDING_PRESET_IDS as readonly string[]).includes(raw)) {
    return raw as AacOnboardingPresetId
  }
  return null
}

export function normalizeTalkSurface(raw: string | null | undefined): AacTalkSurface {
  if (raw === 'keyboard' || raw === 'mixed' || raw === 'symbols') return raw
  return 'symbols'
}

export function getOnboardingPreset(id: AacOnboardingPresetId): AacOnboardingPreset {
  return AAC_ONBOARDING_PRESETS.find((p) => p.id === id) ?? AAC_ONBOARDING_PRESETS[0]
}

/**
 * Apply a guided preset to the AAC library + sensory prefs.
 * Core row/col slots are never rewritten (delegates to age/comm level apply).
 */
export function applyOnboardingPresetToLibrary(
  library: AacLibrary,
  presetId: AacOnboardingPresetId,
): { library: AacLibrary; sensoryPatch: Partial<SensoryPrefs> } {
  const preset = getOnboardingPreset(presetId)
  const leveled = applyUserAgeSettingToLibrary(
    library,
    preset.ageSetting,
    preset.communicationLevel ?? undefined,
  )
  const profileDefaults = interactionDefaultsForProfile(preset.profileKind)
  const next: AacLibrary = {
    ...leveled,
    prefs: {
      ...leveled.prefs,
      ...profileDefaults,
      ...preset.prefs,
      sensoryTheme: preset.sensoryTheme,
      talkSurface: preset.talkSurface,
      stripShowSymbols: preset.stripShowSymbols,
      onboardingPresetId: preset.id,
      setupComplete: true,
      gridLayout: '4x4',
      corePinned: true,
      messageBar: true,
    },
  }
  return {
    library: next,
    sensoryPatch: {
      ...sensoryDefaultsForProfile(preset.profileKind),
      ...preset.sensory,
    },
  }
}

export function talkSurfaceLabel(surface: AacTalkSurface): string {
  if (surface === 'keyboard') return 'Keyboard'
  if (surface === 'mixed') return 'Mix'
  return 'Symbols'
}
