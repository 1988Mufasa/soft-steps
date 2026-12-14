/**
 * Apply an auto-age band advance without silently rewriting caregiver customizations.
 * Age-default prefs that still match the old band are updated; customized prefs stay.
 * Core 4×4 slots are never rearranged.
 */

import { applyMaskPreset } from './aacMaskPresets'
import { getAacLevel, prefsForAgeLevel, type AacLevelId } from './aacLevels'
import type { AgeBand } from './ageBands'
import { applyStageToLibrary, type AacLibrary, type AacPrefs } from './aacPresets'
import type { KidProfile, ParentSettings } from '../types'
import { loadAacProgress, saveAacProgress, setAacProgressLevel } from './aacProgress'
import { loadProfileBirthDate } from './profileBirthDate'
import { resolveAutoAgeBand } from './autoAge'

/** Pref keys that age levels own — only rewrite when still at the old default. */
const AGE_PREF_KEYS = [
  'stage',
  'ageRange',
  'symbolTextBalance',
  'largeButtons',
  'highContrast',
  'showFolders',
  'peerPacksEnabled',
  'voiceAgeBand',
  'speechPitch',
  'speechRate',
  'audioLabels',
] as const satisfies ReadonlyArray<keyof AacPrefs>

export type AgeAdvanceNotice = {
  fromBand: AgeBand
  toBand: AgeBand
  years: number
  noticedAt: string
}

function prefsEqual(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) < 0.001
  }
  return a === b
}

/**
 * Merge destination age defaults only onto prefs that still match the previous band.
 * Always updates ageRange / stage metadata so the band stays consistent; stage unlock
 * reveals more vocabulary but does not move core slots.
 */
export function mergeAgePrefsPreservingCustom(
  current: AacPrefs,
  fromBand: AgeBand,
  toBand: AgeBand,
): AacPrefs {
  const fromDefaults = prefsForAgeLevel(fromBand)
  const toDefaults = prefsForAgeLevel(toBand)
  const next: AacPrefs = { ...current }

  for (const key of AGE_PREF_KEYS) {
    const cur = current[key]
    const fromVal = fromDefaults[key]
    const toVal = toDefaults[key]
    // Always keep ageRange in sync with the new band (label / progress, not layout chrome).
    if (key === 'ageRange') {
      next.ageRange = toDefaults.ageRange ?? next.ageRange
      continue
    }
    if (prefsEqual(cur, fromVal)) {
      ;(next as Record<string, unknown>)[key] = toVal
    }
  }

  // Stage unlocks vocab; advancing stage is intentional for birthday catch-up.
  next.stage = toDefaults.stage ?? next.stage
  next.userProfile = 'child'
  next.communicationLevel = null
  next.gridLayout = '4x4'
  next.corePinned = true
  return next
}

/**
 * Re-apply destination mask only when current core masking still matches the old age preset.
 * Custom caregiver masks are left alone.
 */
export function applyAgeMaskIfUncustomized(
  library: AacLibrary,
  fromBand: AgeBand,
  toBand: AgeBand,
): AacLibrary {
  const fromLevel = getAacLevel(fromBand)
  const toLevel = getAacLevel(toBand)
  const expectedFrom = applyMaskPreset(library, fromLevel.maskPreset)
  const coreButtons = library.buttons.filter((b) => b.categoryId === 'core')
  const sameMask = coreButtons.every((btn) => {
    const expected = expectedFrom.find((x) => x.id === btn.id)
    return Boolean(btn.masked) === Boolean(expected?.masked)
  })
  const withPrefs: AacLibrary = {
    ...library,
    prefs: mergeAgePrefsPreservingCustom(library.prefs, fromBand, toBand),
  }
  if (!sameMask) return withPrefs
  return {
    ...withPrefs,
    buttons: applyMaskPreset(withPrefs, toLevel.maskPreset),
  }
}

/**
 * Soft apply: stage unlock + selective prefs + optional mask.
 * Prefer this over full applyAgeLevelToLibrary when auto-aging.
 * Core 4×4 slots never move.
 */
export function applyAgeAdvancePreservingCustom(
  library: AacLibrary,
  fromBand: AgeBand,
  toBand: AgeBand,
): AacLibrary {
  if (fromBand === toBand) return library
  const toLevel = getAacLevel(toBand)
  const staged = applyStageToLibrary(library, toLevel.stage, '4x4')
  const mergedPrefs = mergeAgePrefsPreservingCustom(library.prefs, fromBand, toBand)
  const withPrefs: AacLibrary = {
    ...staged,
    prefs: {
      ...mergedPrefs,
      // Keep caregiver dual-mode / chrome choices
      talkSurface: library.prefs.talkSurface,
      stripShowSymbols: library.prefs.stripShowSymbols,
      quickPhraseBanksEnabled: library.prefs.quickPhraseBanksEnabled,
      textOnlyButtonIds: library.prefs.textOnlyButtonIds,
      onboardingPresetId: library.prefs.onboardingPresetId,
      setupComplete: library.prefs.setupComplete,
      sensoryTheme: library.prefs.sensoryTheme,
      symbolDisplay: library.prefs.symbolDisplay,
    },
  }
  return applyAgeMaskIfUncustomized(withPrefs, fromBand, toBand)
}

export type AutoAgePassResult = {
  settings: ParentSettings
  advancedProfiles: Array<{
    profileId: string
    fromBand: AgeBand
    toBand: AgeBand
    years: number
  }>
  changed: boolean
}

/**
 * Scan all child profiles with auto-age on, catch up bands from device-local birth dates.
 * Active profile library is updated when the active child ages.
 */
export function runAutoAgePass(
  settings: ParentSettings,
  now: Date = new Date(),
): AutoAgePassResult {
  const advancedProfiles: AutoAgePassResult['advancedProfiles'] = []
  let profiles = settings.profiles.map((p) => ({ ...p }))
  let library = settings.aacLibrary
  let ageBand = settings.ageBand
  let changed = false

  for (let i = 0; i < profiles.length; i++) {
    const profile = profiles[i]!
    if (!profile.autoAgeEnabled) continue
    if (profile.ageBand === 'adult') continue

    const birth = loadProfileBirthDate(profile.id)
    const resolved = resolveAutoAgeBand({
      birthIso: birth?.isoDate,
      currentBand: profile.ageBand,
      autoAgeEnabled: true,
      now,
    })
    if (!resolved?.advanced) continue

    const fromBand = profile.ageBand as AgeBand
    const toBand = resolved.nextBand
    const notice: AgeAdvanceNotice = {
      fromBand,
      toBand,
      years: resolved.years,
      noticedAt: now.toISOString(),
    }
    profiles[i] = {
      ...profile,
      ageBand: toBand,
      ageAdvanceNotice: notice,
      communicationLevel: undefined,
    }
    advancedProfiles.push({
      profileId: profile.id,
      fromBand,
      toBand,
      years: resolved.years,
    })
    changed = true

    // Progress level follows the new band for this profile.
    const prog = setAacProgressLevel(
      loadAacProgress(profile.id, toBand as AacLevelId),
      toBand as AacLevelId,
    )
    saveAacProgress(prog)

    if (profile.id === settings.activeProfileId) {
      library = applyAgeAdvancePreservingCustom(library, fromBand, toBand)
      ageBand = toBand
    }
  }

  if (!changed) {
    return { settings, advancedProfiles, changed: false }
  }

  return {
    settings: {
      ...settings,
      profiles,
      aacLibrary: library,
      ageBand,
    },
    advancedProfiles,
    changed: true,
  }
}

export function dismissAgeAdvanceNotice(
  profiles: KidProfile[],
  profileId: string,
): KidProfile[] {
  return profiles.map((p) =>
    p.id === profileId ? { ...p, ageAdvanceNotice: undefined } : p,
  )
}
