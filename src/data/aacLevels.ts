/**
 * Age-band levels for Soft Steps AAC.
 * Never rearrange core motor-planning slots — only mask, symbol size, folders, voice, peer packs.
 */

import { applyMaskPreset, type AacMaskPresetId } from './aacMaskPresets'
import type { AacAgeRange, AacLibrary, AacPrefs, AacStage } from './aacPresets'
import { applyStageToLibrary } from './aacPresets'
import type { AgeBand } from './ageBands'
import { AGE_BAND_META, normalizeAgeBand } from './ageBands'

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
    id: '11-13',
    label: 'Ages 11–13',
    blurb: 'Full board, peer packs, teen-leaning voice.',
    stage: 'expanded',
    ageRange: '11-13',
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
]

export function getAacLevel(id: string | undefined | null): AacLevelConfig {
  const band = normalizeAgeBand(id)
  return AAC_LEVELS.find((l) => l.id === band) ?? AAC_LEVELS[1]
}

export function prefsForAgeLevel(levelId: AgeBand): Partial<AacPrefs> {
  const level = getAacLevel(levelId)
  return {
    stage: level.stage,
    ageRange: level.ageRange,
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
  }
}

/**
 * Apply age level: stage unlock + masking/symbol/voice prefs.
 * Core row/col slots are never rewritten.
 */
export function applyAgeLevelToLibrary(library: AacLibrary, levelId: AgeBand): AacLibrary {
  const level = getAacLevel(levelId)
  const staged = applyStageToLibrary(library, level.stage, '4x4')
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

export function ageBandLabel(id: AgeBand): string {
  return AGE_BAND_META.find((b) => b.id === id)?.label ?? id
}
