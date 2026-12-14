import { describe, expect, it } from 'vitest'
import { applyUserAgeSettingToLibrary } from './aacLevels'
import { ADULT_CORE_OVERLAYS, ADULT_FRINGE_BUTTONS } from './aacAdultContent'
import { AAC_COMM_LEVELS, normalizeCommLevel } from './aacCommunicationLevels'
import {
  interactionDefaultsForProfile,
  profileKindFromAge,
} from './aacProfileChrome'
import {
  AAC_MASTER_COLS,
  buttonsForCategory,
  createDefaultAacLibrary,
  type AacButton,
} from './aacPresets'
import { normalizeAgeSetting, isAdultAgeSetting } from './ageBands'

function coreSlots(buttons: AacButton[]) {
  return buttons
    .filter((b) => b.categoryId === 'core')
    .map((b) => ({ id: b.id, row: b.row, col: b.col }))
    .sort((a, b) => a.row! * AAC_MASTER_COLS + a.col! - (b.row! * AAC_MASTER_COLS + b.col!))
}

describe('adult vs child profiles', () => {
  it('keeps child age bands unchanged and never moves core slots for adults', () => {
    const childLib = applyUserAgeSettingToLibrary(createDefaultAacLibrary(), '5-6')
    expect(childLib.prefs.userProfile).toBe('child')
    expect(childLib.prefs.ageRange).toBe('5-6')
    expect(childLib.prefs.communicationLevel).toBeNull()

    const baseline = coreSlots(createDefaultAacLibrary().buttons)
    for (const level of AAC_COMM_LEVELS) {
      const adult = applyUserAgeSettingToLibrary(createDefaultAacLibrary(), 'adult', level.id)
      expect(coreSlots(adult.buttons)).toEqual(baseline)
      expect(adult.prefs.userProfile).toBe('adult')
      expect(adult.prefs.communicationLevel).toBe(level.id)
      expect(adult.prefs.voiceAgeBand).toBe('adult')
      const potty = adult.buttons.find((b) => b.id === 'potty')
      expect(potty?.label).toBe(ADULT_CORE_OVERLAYS.potty?.label)
      expect(adult.buttons.some((b) => b.id === ADULT_FRINGE_BUTTONS[0].id)).toBe(true)
    }
  })

  it('exposes adult interaction defaults while a11y remains overridable', () => {
    const adult = interactionDefaultsForProfile('adult')
    expect(adult.tapSounds).toBe(false)
    expect(adult.buttonAnimations).toBe(false)
    expect(adult.voiceAgeBand).toBe('adult')
    expect(adult.speechPitch).toBe(1)
    expect(profileKindFromAge('adult')).toBe('adult')
    expect(profileKindFromAge('11-17')).toBe('child')
    expect(profileKindFromAge('18-21')).toBe('child')
    expect(isAdultAgeSetting(normalizeAgeSetting('adult'))).toBe(true)
    expect(normalizeCommLevel('nope')).toBe('early')
  })

  it('hides adult-only fringe on child boards', () => {
    const adultLib = applyUserAgeSettingToLibrary(createDefaultAacLibrary(), 'adult', 'established')
    const workAdult = buttonsForCategory(adultLib, 'work')
    expect(workAdult.length).toBeGreaterThan(0)

    const childLib = applyUserAgeSettingToLibrary(adultLib, '7-8')
    expect(buttonsForCategory(childLib, 'work').length).toBe(0)
    expect(childLib.prefs.userProfile).toBe('child')
    const potty = childLib.buttons.find((b) => b.id === 'potty')
    expect(potty?.label).toBe('Potty')
  })
})
