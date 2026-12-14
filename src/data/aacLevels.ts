/**
 * Age-band levels for Soft Steps AAC (children 3–21).
 * Adults use communication levels in aacCommunicationLevels.ts — not age progression.
 * Never rearrange core motor-planning slots — only mask, symbol size, folders, voice, peer packs.
 */

import { applyMaskPreset, type AacMaskPresetId } from './aacMaskPresets'
import {
  applyAdultVocabulary,
  stripAdultVocabulary,
} from './aacAdultContent'
import {
  applyCommLevelToLibrary,
  DEFAULT_AAC_COMM_LEVEL,
  normalizeCommLevel,
  type AacCommLevel,
} from './aacCommunicationLevels'
import {
  interactionDefaultsForProfile,
  profileKindFromAge,
} from './aacProfileChrome'
import type { AacAgeRange, AacLibrary, AacPrefs, AacStage } from './aacPresets'
import {
  applyStageToLibrary,
  PRESET_BUTTONS,
  PRESET_CATEGORIES,
} from './aacPresets'
import type { AgeBand, AgeSetting } from './ageBands'
import {
  AGE_BAND_META,
  ageSettingLabel,
  isAdultAgeSetting,
  normalizeAgeBand,
  normalizeAgeSetting,
} from './ageBands'

export type AacLevelId = AgeBand

export type AacLevelConfig = {
  id: AacLevelId
  label: string
  blurb: string
  /** Vocabulary unlock stage (slots never move). */
  stage: AacStage
  /** Stored on AacPrefs.ageRange (fine bands). */
  ageRange: AacAgeRange
  maskPreset: AacMaskPresetId
  symbolTextBalance: number
  largeButtons: boolean
  highContrast: boolean
  showFolders: boolean
  peerPacksEnabled: boolean
  voiceAgeBand: AacPrefs['voiceAgeBand']
  speechPitch: number
  speechRate: number
  audioLabels: boolean
}

/** Fine age ranges used by AAC prefs (aligned with kid AgeBand). */
export const AAC_LEVELS: AacLevelConfig[] = [
  {
    id: '3-4',
    label: 'Ages 3–4',
    blurb: 'Starter Core masks, oversized symbols, warm young voice.',
    stage: 'starter',
    ageRange: '3-4',
    maskPreset: 'ages-3-4',
    symbolTextBalance: 0.08,
    largeButtons: true,
    highContrast: true,
    showFolders: false,
    peerPacksEnabled: false,
    voiceAgeBand: 'young',
    speechPitch: 1.32,
    speechRate: 0.9,
    audioLabels: true,
  },
  {
    id: '5-6',
    label: 'Ages 5–6',
    blurb: 'Slightly more visible core, still large symbols.',
    stage: 'starter',
    ageRange: '5-6',
    maskPreset: 'ages-5-6',
    symbolTextBalance: 0.18,
    largeButtons: true,
    highContrast: true,
    showFolders: true,
    peerPacksEnabled: false,
    voiceAgeBand: 'young',
    speechPitch: 1.28,
    speechRate: 0.92,
    audioLabels: true,
  },
  {
    id: '7-8',
    label: 'Ages 7–8',
    blurb: 'Developing vocab + folders; balanced symbol/text.',
    stage: 'developing',
    ageRange: '7-8',
    maskPreset: 'ages-7-8',
    symbolTextBalance: 0.32,
    largeButtons: false,
    highContrast: false,
    showFolders: true,
    peerPacksEnabled: false,
    voiceAgeBand: 'child',
    speechPitch: 1.22,
    speechRate: 0.94,
    audioLabels: true,
  },
  {
    id: '9-10',
    label: 'Ages 9–10',
    blurb: 'Expanded vocab, peer packs on, more text.',
    stage: 'expanded',
    ageRange: '9-10',
    maskPreset: 'ages-9-10',
    symbolTextBalance: 0.45,
    largeButtons: false,
    highContrast: false,
    showFolders: true,
    peerPacksEnabled: true,
    voiceAgeBand: 'child',
    speechPitch: 1.15,
    speechRate: 0.96,
    audioLabels: false,
  },
  {
    id: '11-17',
    label: 'Ages 11–17',
    blurb: 'Full board, peer packs, teen-leaning voice.',
    stage: 'expanded',
    ageRange: '11-17',
    maskPreset: 'clear',
    symbolTextBalance: 0.58,
    largeButtons: false,
    highContrast: false,
    showFolders: true,
    peerPacksEnabled: true,
    voiceAgeBand: 'teen',
    speechPitch: 1.08,
    speechRate: 0.98,
    audioLabels: false,
  },
  {
    id: '18-21',
    label: 'Ages 18–21',
    blurb: 'Full board, peer packs — still a child profile (not Adult vocabulary).',
    stage: 'expanded',
    ageRange: '18-21',
    maskPreset: 'clear',
    symbolTextBalance: 0.62,
    largeButtons: false,
    highContrast: false,
    showFolders: true,
    peerPacksEnabled: true,
    voiceAgeBand: 'teen',
    speechPitch: 1.04,
    speechRate: 1.0,
    audioLabels: false,
  },
]

export function getAacLevel(id: string | undefined | null): AacLevelConfig {
  const band = normalizeAgeBand(id === 'adult' ? '5-6' : id)
  return AAC_LEVELS.find((l) => l.id === band) ?? AAC_LEVELS[1]
}

export function prefsForAgeLevel(levelId: AgeBand): Partial<AacPrefs> {
  const level = getAacLevel(levelId)
  return {
    stage: level.stage,
    ageRange: level.ageRange,
    userProfile: 'child',
    communicationLevel: null,
    symbolTextBalance: level.symbolTextBalance,
    largeButtons: level.largeButtons,
    highContrast: level.highContrast,
    showFolders: level.showFolders,
    peerPacksEnabled: level.peerPacksEnabled,
    voiceAgeBand: level.voiceAgeBand,
    speechPitch: level.speechPitch,
    speechRate: level.speechRate,
    audioLabels: level.audioLabels,
    gridLayout: '4x4',
    messageBar: true,
    colorCoding: true,
    corePinned: true,
    setupComplete: true,
    ...interactionDefaultsForProfile('child'),
  }
}

/**
 * Apply age level: stage unlock + masking/symbol/voice prefs.
 * Core row/col slots are never rewritten.
 */
export function applyAgeLevelToLibrary(library: AacLibrary, levelId: AgeBand): AacLibrary {
  const level = getAacLevel(levelId)
  const stripped = stripAdultVocabulary(library, PRESET_BUTTONS, PRESET_CATEGORIES)
  const staged = applyStageToLibrary(stripped, level.stage, '4x4')
  const withPrefs: AacLibrary = {
    ...staged,
    prefs: {
      ...staged.prefs,
      ...prefsForAgeLevel(level.id),
    },
  }
  return {
    ...withPrefs,
    buttons: applyMaskPreset(withPrefs, level.maskPreset),
  }
}

/**
 * Apply caregiver age setting: child bands keep exact age progression;
 * adults use communication starting level + adult vocabulary/chrome.
 */
export function applyUserAgeSettingToLibrary(
  library: AacLibrary,
  ageSetting: AgeSetting,
  commLevel: AacCommLevel = DEFAULT_AAC_COMM_LEVEL,
): AacLibrary {
  const setting = normalizeAgeSetting(ageSetting)
  if (isAdultAgeSetting(setting)) {
    const level = normalizeCommLevel(commLevel)
    let next = applyAdultVocabulary(library)
    next = applyCommLevelToLibrary(next, level)
    next = {
      ...next,
      prefs: {
        ...next.prefs,
        ...interactionDefaultsForProfile('adult'),
        ageRange: 'adult',
        userProfile: 'adult',
        communicationLevel: level,
        setupComplete: true,
      },
    }
    return next
  }
  return applyAgeLevelToLibrary(library, setting as AgeBand)
}

export function ageBandLabel(id: AgeBand | AgeSetting): string {
  return ageSettingLabel(normalizeAgeSetting(id))
}

export function describeActiveLevel(
  ageSetting: AgeSetting,
  commLevel?: AacCommLevel | null,
): string {
  if (isAdultAgeSetting(ageSetting)) {
    const level = normalizeCommLevel(commLevel)
    return `Adult · ${level}`
  }
  return getAacLevel(ageSetting).label
}

export { profileKindFromAge, AGE_BAND_META }
