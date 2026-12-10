/**
 * Child vs adult device chrome — visual, interaction defaults, and shared copy.
 * Accessibility options stay available to both profiles.
 * Fixed 4×4 core, AAC-only, offline, no accounts.
 */

import type { AacPrefs } from './aacPresets'
import type { AgeSetting } from './ageBands'
import { isAdultAgeSetting } from './ageBands'
import type { SensoryPrefs } from '../types'

export type UserProfileKind = 'child' | 'adult'

export function profileKindFromAge(age: AgeSetting | string | null | undefined): UserProfileKind {
  return isAdultAgeSetting(age) ? 'adult' : 'child'
}

/** Interaction + board defaults when switching to a profile (caregiver can still change a11y). */
export function interactionDefaultsForProfile(kind: UserProfileKind): Partial<AacPrefs> {
  if (kind === 'adult') {
    return {
      userProfile: 'adult',
      largeButtons: false,
      highContrast: false,
      buttonAnimations: false,
      tapSounds: false,
      reactionsStripEnabled: false,
      phonicsEnabled: false,
      babbleMode: false,
      audioLabels: false,
      strongTapHighlight: false,
      stimDampening: 'off',
      voiceAgeBand: 'adult',
      speechPitch: 1.0,
      speechRate: 1.0,
      symbolTextBalance: 0.55,
      messageBar: true,
      autoReturnFromFolder: true,
      scanningSpeedMs: 1200,
      dwellMs: 0,
      touchTrigger: 'press',
      repeatCooldownMs: 0,
    }
  }
  return {
    userProfile: 'child',
    buttonAnimations: true,
    tapSounds: true,
    strongTapHighlight: true,
    stimDampening: 'gentle',
    voiceAgeBand: 'child',
    speechPitch: 1.26,
    speechRate: 0.94,
    symbolTextBalance: 0.35,
    messageBar: true,
    autoReturnFromFolder: true,
  }
}

/** Soft sensory defaults when switching profiles — never removes a11y toggles. */
export function sensoryDefaultsForProfile(kind: UserProfileKind): Partial<SensoryPrefs> {
  if (kind === 'adult') {
    return {
      muteCelebrations: true,
      voiceStyle: 'clear',
      disableSuddenAnimations: true,
      mutedPalette: true,
    }
  }
  return {
    muteCelebrations: true,
    voiceStyle: 'child',
    disableSuddenAnimations: false,
    mutedPalette: false,
  }
}

export type ProfileCopy = {
  profileNoun: string
  profilesHeading: string
  ageLevelHeading: string
  setupTitle: string
  setupBlurb: string
  progressTitle: string
  progressCheerFallback: string
  sessionTrackerHeading: string
  sentencesLabel: string
  opensLabel: string
  grownUpsHint: string
}

export function copyForProfile(kind: UserProfileKind): ProfileCopy {
  if (kind === 'adult') {
    return {
      profileNoun: 'person',
      profilesHeading: 'User profiles',
      ageLevelHeading: 'Age & starting level',
      setupTitle: 'Set up Talk AAC',
      setupBlurb:
        'Choose Adult, then pick a communication starting level (Emerging → Established). Adult vocabulary and a calmer board look apply. The fixed 4×4 core never rearranges.',
      progressTitle: 'Communication progress',
      progressCheerFallback: 'Keep going — every spoken message counts.',
      sessionTrackerHeading: 'Daily use',
      sentencesLabel: 'Messages spoken',
      opensLabel: 'Sessions',
      grownUpsHint: 'Caregiver settings',
    }
  }
  return {
    profileNoun: 'child',
    profilesHeading: 'Kid profiles',
    ageLevelHeading: 'Age level (3–13)',
    setupTitle: 'Set up Talk AAC',
    setupBlurb:
      'Parents, speech therapists, and educators: pick the age band that fits your learner. Younger levels hide some tiles (they stay in place) and use larger symbols. The fixed 4×4 core never rearranges.',
    progressTitle: 'My stars',
    progressCheerFallback: 'Tap words on Talk — Soft Steps cheers you on as you practice.',
    sessionTrackerHeading: 'Daily use',
    sentencesLabel: 'Sentences spoken',
    opensLabel: 'Sessions',
    grownUpsHint: 'Grown-ups',
  }
}
