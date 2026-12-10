/**
 * Adult communication starting levels — separate from child age progression.
 * Caregiver picks a level; Soft Steps starts there with adult content.
 * Core 4×4 motor-planning slots never rearrange.
 */

import { applyMaskPreset, type AacMaskPresetId } from './aacMaskPresets'
import type { AacLibrary, AacPrefs, AacStage } from './aacPresets'
import { applyStageToLibrary } from './aacPresets'

export const AAC_COMM_LEVELS_IDS = [
  'emerging',
  'early',
  'developing',
  'established',
] as const

export type AacCommLevel = (typeof AAC_COMM_LEVELS_IDS)[number]

export type AacCommLevelConfig = {
  id: AacCommLevel
  label: string
  blurb: string
  /** Maps onto existing unlock stage (slots never move). */
  stage: AacStage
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

/**
 * Sensible adult starting points:
 * - Emerging — few visible tiles, large symbols (like early AAC)
 * - Early — more core visible, still symbol-forward
 * - Developing — folders + balanced symbol/text
 * - Established — full board, text-leaning, adult voice
 */
export const AAC_COMM_LEVELS: AacCommLevelConfig[] = [
  {
    id: 'emerging',
    label: 'Emerging',
    blurb: 'Few visible tiles, large symbols — early intentional communication.',
    stage: 'starter',
    maskPreset: 'ages-3-4',
    symbolTextBalance: 0.2,
    largeButtons: true,
    highContrast: true,
    showFolders: false,
    peerPacksEnabled: false,
    voiceAgeBand: 'adult',
    speechPitch: 1.0,
    speechRate: 0.95,
    audioLabels: true,
  },
  {
    id: 'early',
    label: 'Early',
    blurb: 'More core words visible; still symbol-forward with folders opening.',
    stage: 'starter',
    maskPreset: 'ages-5-6',
    symbolTextBalance: 0.3,
    largeButtons: true,
    highContrast: false,
    showFolders: true,
    peerPacksEnabled: false,
    voiceAgeBand: 'adult',
    speechPitch: 1.0,
    speechRate: 0.96,
    audioLabels: true,
  },
  {
    id: 'developing',
    label: 'Developing',
    blurb: 'Folders open; balanced symbols and text for building sentences.',
    stage: 'developing',
    maskPreset: 'ages-7-8',
    symbolTextBalance: 0.45,
    largeButtons: false,
    highContrast: false,
    showFolders: true,
    peerPacksEnabled: false,
    voiceAgeBand: 'adult',
    speechPitch: 1.0,
    speechRate: 0.98,
    audioLabels: false,
  },
  {
    id: 'established',
    label: 'Established',
    blurb: 'Full board, adult fringe packs, text-leaning — independent daily use.',
    stage: 'expanded',
    maskPreset: 'clear',
    symbolTextBalance: 0.62,
    largeButtons: false,
    highContrast: false,
    showFolders: true,
    peerPacksEnabled: true,
    voiceAgeBand: 'adult',
    speechPitch: 1.0,
    speechRate: 1.0,
    audioLabels: false,
  },
]

export const DEFAULT_AAC_COMM_LEVEL: AacCommLevel = 'early'

export function normalizeCommLevel(raw: string | undefined | null): AacCommLevel {
  if (raw && (AAC_COMM_LEVELS_IDS as readonly string[]).includes(raw)) {
    return raw as AacCommLevel
  }
  return DEFAULT_AAC_COMM_LEVEL
}

export function getCommLevel(id: string | undefined | null): AacCommLevelConfig {
  const level = normalizeCommLevel(id)
  return AAC_COMM_LEVELS.find((l) => l.id === level) ?? AAC_COMM_LEVELS[1]
}

export function prefsForCommLevel(levelId: AacCommLevel): Partial<AacPrefs> {
  const level = getCommLevel(levelId)
  return {
    stage: level.stage,
    ageRange: 'adult',
    userProfile: 'adult',
    communicationLevel: level.id,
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
 * Apply adult communication level: stage unlock + masking/symbol/voice prefs.
 * Core row/col slots are never rewritten.
 */
export function applyCommLevelToLibrary(
  library: AacLibrary,
  levelId: AacCommLevel,
): AacLibrary {
  const level = getCommLevel(levelId)
  const staged = applyStageToLibrary(library, level.stage, '4x4')
  const withPrefs: AacLibrary = {
    ...staged,
    prefs: {
      ...staged.prefs,
      ...prefsForCommLevel(level.id),
    },
  }
  return {
    ...withPrefs,
    buttons: applyMaskPreset(withPrefs, level.maskPreset),
  }
}

export function commLevelLabel(id: AacCommLevel): string {
  return getCommLevel(id).label
}
