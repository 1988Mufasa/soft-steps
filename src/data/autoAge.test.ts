import { afterEach, describe, expect, it } from 'vitest'
import {
  ageYearsToBand,
  birthdayInYear,
  chronologicalAgeYears,
  formatBirthIsoDate,
  isLeapYear,
  localYmdFromDate,
  parseBirthIsoDate,
  autoAgeMissingLocalBirthDate,
  resolveAutoAgeBand,
  targetAgeBandFromBirth,
} from './autoAge'
import {
  applyAgeAdvancePreservingCustom,
  mergeAgePrefsPreservingCustom,
  runAutoAgePass,
} from './autoAgeApply'
import { createDefaultAacLibrary } from './aacPresets'
import { applyAgeLevelToLibrary, prefsForAgeLevel } from './aacLevels'
import {
  isValidBirthIsoDate,
  loadProfileBirthDate,
  removeProfileBirthDate,
  resetProfileBirthDatesForTests,
  saveProfileBirthDate,
  stripBirthDateFieldsFromProfile,
} from './profileBirthDate'
import { DEFAULT_SETTINGS } from '../types'

afterEach(() => {
  resetProfileBirthDatesForTests()
  localStorage.clear()
})

describe('birth date validation', () => {
  it('accepts real calendar days and rejects impossible ones', () => {
    expect(isValidBirthIsoDate('2016-02-29')).toBe(true)
    expect(isValidBirthIsoDate('2023-02-29')).toBe(false)
    expect(isValidBirthIsoDate('2021-04-31')).toBe(false)
    expect(isValidBirthIsoDate('2015-13-01')).toBe(false)
    expect(isValidBirthIsoDate('2015-01-01T00:00:00Z')).toBe(false)
  })

  it('stores and strips DOB fields without logging shapes into profiles', () => {
    expect(saveProfileBirthDate('kid-1', '2018-06-15')).toBe(true)
    expect(loadProfileBirthDate('kid-1')?.isoDate).toBe('2018-06-15')
    removeProfileBirthDate('kid-1')
    expect(loadProfileBirthDate('kid-1')).toBeNull()

    const cleaned = stripBirthDateFieldsFromProfile({
      id: 'kid-1',
      birthDate: '2018-06-15',
      dateOfBirth: 'secret',
      dob: 'x',
      birthIsoDate: '2018-06-15',
      autoAgeEnabled: true,
    })
    expect(cleaned).toEqual({ id: 'kid-1', autoAgeEnabled: true })
    expect(JSON.stringify(cleaned)).not.toContain('2018-06-15')
  })
})

describe('age math', () => {
  it('computes chronological age on birthdays and month ends', () => {
    const birth = '2018-03-31'
    expect(chronologicalAgeYears(birth, new Date(2024, 2, 30))).toBe(5) // day before
    expect(chronologicalAgeYears(birth, new Date(2024, 2, 31))).toBe(6) // birthday
    expect(chronologicalAgeYears(birth, new Date(2024, 3, 1))).toBe(6)
  })

  it('handles Feb 29 birthdays on Feb 28 in non-leap years', () => {
    expect(isLeapYear(2016)).toBe(true)
    expect(isLeapYear(2023)).toBe(false)
    expect(birthdayInYear({ year: 2016, month: 2, day: 29 }, 2023)).toEqual({
      year: 2023,
      month: 2,
      day: 28,
    })
    expect(birthdayInYear({ year: 2016, month: 2, day: 29 }, 2024)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    })
    // Ages on observed Feb 28 in 2023
    expect(chronologicalAgeYears('2016-02-29', new Date(2023, 1, 27))).toBe(6)
    expect(chronologicalAgeYears('2016-02-29', new Date(2023, 1, 28))).toBe(7)
    expect(chronologicalAgeYears('2016-02-29', new Date(2024, 1, 29))).toBe(8)
  })

  it('uses local calendar parts (timezone-safe birthday)', () => {
    const ymd = localYmdFromDate(new Date(2024, 5, 15, 23, 30))
    expect(ymd).toEqual({ year: 2024, month: 6, day: 15 })
    expect(formatBirthIsoDate(ymd)).toBe('2024-06-15')
    expect(parseBirthIsoDate('2020-01-02')).toEqual({ year: 2020, month: 1, day: 2 })
  })

  it('maps years to Soft Steps bands and clamps edges', () => {
    expect(ageYearsToBand(2)).toBe('3-4')
    expect(ageYearsToBand(4)).toBe('3-4')
    expect(ageYearsToBand(5)).toBe('5-6')
    expect(ageYearsToBand(8)).toBe('7-8')
    expect(ageYearsToBand(10)).toBe('9-10')
    expect(ageYearsToBand(11)).toBe('11-18')
    expect(ageYearsToBand(18)).toBe('11-18')
    expect(ageYearsToBand(25)).toBe('11-18') // still child band — never auto Adult
    expect(targetAgeBandFromBirth('2019-01-01', new Date(2025, 0, 1))).toBe('5-6')
  })

  it('never demotes when the clock goes backward', () => {
    const resolved = resolveAutoAgeBand({
      birthIso: '2018-06-01',
      currentBand: '9-10',
      autoAgeEnabled: true,
      now: new Date(2020, 0, 1), // birth date says ~1–2 years → 3-4
    })
    expect(resolved).toEqual({ nextBand: '9-10', years: 1, advanced: false })
  })

  it('catches up after a long gap across multiple bands', () => {
    const resolved = resolveAutoAgeBand({
      birthIso: '2014-05-01',
      currentBand: '3-4',
      autoAgeEnabled: true,
      now: new Date(2025, 5, 1), // 11 years old → 11-18
    })
    expect(resolved?.advanced).toBe(true)
    expect(resolved?.nextBand).toBe('11-18')
    expect(resolved?.years).toBe(11)
  })

  it('stays on 11-18 at 18+ and never auto-jumps to Adult', () => {
    const at18 = resolveAutoAgeBand({
      birthIso: '2007-05-01',
      currentBand: '11-18',
      autoAgeEnabled: true,
      now: new Date(2025, 5, 1), // 18
    })
    expect(at18).toEqual({ nextBand: '11-18', years: 18, advanced: false })
    expect(targetAgeBandFromBirth('2007-05-01', new Date(2025, 5, 1))).toBe('11-18')
  })

  it('does not auto-age when opt-in is on but no birthday is stored', () => {
    expect(
      resolveAutoAgeBand({
        birthIso: null,
        currentBand: '5-6',
        autoAgeEnabled: true,
        now: new Date(2025, 0, 1),
      }),
    ).toBeNull()
    expect(
      autoAgeMissingLocalBirthDate({
        autoAgeEnabled: true,
        birthIso: null,
        ageBand: '5-6',
      }),
    ).toBe(true)
    expect(
      autoAgeMissingLocalBirthDate({
        autoAgeEnabled: true,
        birthIso: '2018-06-15',
        ageBand: '5-6',
      }),
    ).toBe(false)
  })

  it('skips adults and disabled opt-in', () => {
    expect(
      resolveAutoAgeBand({
        birthIso: '2015-01-01',
        currentBand: 'adult',
        autoAgeEnabled: true,
        now: new Date(2025, 0, 1),
      }),
    ).toBeNull()
    expect(
      resolveAutoAgeBand({
        birthIso: '2015-01-01',
        currentBand: '5-6',
        autoAgeEnabled: false,
        now: new Date(2025, 0, 1),
      }),
    ).toBeNull()
  })
})

describe('non-disruptive age advance', () => {
  it('only rewrites prefs that still match the old age defaults', () => {
    const from = prefsForAgeLevel('5-6')
    const custom = {
      ...from,
      largeButtons: false, // caregiver changed
      speechRate: 1.05,
    } as ReturnType<typeof prefsForAgeLevel> & { largeButtons: boolean; speechRate: number }
    // Build a full prefs object via a real library
    const lib = applyAgeLevelToLibrary(createDefaultAacLibrary(), '5-6')
    lib.prefs.largeButtons = false
    lib.prefs.speechRate = 1.05
    const merged = mergeAgePrefsPreservingCustom(lib.prefs, '5-6', '7-8')
    const to = prefsForAgeLevel('7-8')
    expect(merged.largeButtons).toBe(false) // preserved
    expect(merged.speechRate).toBe(1.05) // preserved
    expect(merged.voiceAgeBand).toBe(to.voiceAgeBand) // was at old default → updated
    expect(merged.ageRange).toBe('7-8')
    expect(custom.largeButtons).toBe(false)
  })

  it('preserves customized prefs through applyAgeAdvancePreservingCustom', () => {
    let lib = applyAgeLevelToLibrary(createDefaultAacLibrary(), '5-6')
    lib = {
      ...lib,
      prefs: { ...lib.prefs, highContrast: false, symbolTextBalance: 0.9 },
    }
    const next = applyAgeAdvancePreservingCustom(lib, '5-6', '9-10')
    expect(next.prefs.highContrast).toBe(false)
    expect(next.prefs.symbolTextBalance).toBe(0.9)
    expect(next.prefs.ageRange).toBe('9-10')
    expect(next.prefs.peerPacksEnabled).toBe(true) // default for 9-10; was false at 5-6
    // Core slots unchanged
    const core = next.buttons.filter((b) => b.categoryId === 'core')
    for (const b of core) {
      expect(typeof b.row).toBe('number')
      expect(typeof b.col).toBe('number')
    }
  })
})

describe('runAutoAgePass multi-profile', () => {
  it('advances only opted-in profiles and sets a caregiver notice', () => {
    saveProfileBirthDate('kid-a', '2016-01-01')
    saveProfileBirthDate('kid-b', '2018-01-01')
    const settings = {
      ...DEFAULT_SETTINGS,
      activeProfileId: 'kid-a',
      ageBand: '3-4' as const,
      profiles: [
        {
          ...DEFAULT_SETTINGS.profiles[0]!,
          id: 'kid-a',
          name: 'A',
          ageBand: '3-4' as const,
          autoAgeEnabled: true,
        },
        {
          ...DEFAULT_SETTINGS.profiles[0]!,
          id: 'kid-b',
          name: 'B',
          ageBand: '5-6' as const,
          autoAgeEnabled: false,
        },
      ],
      aacLibrary: applyAgeLevelToLibrary(createDefaultAacLibrary(), '3-4'),
    }
    const result = runAutoAgePass(settings, new Date(2025, 0, 2))
    expect(result.changed).toBe(true)
    const a = result.settings.profiles.find((p) => p.id === 'kid-a')!
    const b = result.settings.profiles.find((p) => p.id === 'kid-b')!
    expect(a.ageBand).toBe('9-10') // ~9 years
    expect(a.ageAdvanceNotice?.fromBand).toBe('3-4')
    expect(a.ageAdvanceNotice?.toBand).toBe('9-10')
    expect(b.ageBand).toBe('5-6') // opted out
    expect(result.settings.ageBand).toBe('9-10')
  })

  it('does nothing when birth date is missing even if opted in', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      profiles: [
        {
          ...DEFAULT_SETTINGS.profiles[0]!,
          autoAgeEnabled: true,
          ageBand: '5-6' as const,
        },
      ],
    }
    const result = runAutoAgePass(settings, new Date(2025, 0, 1))
    expect(result.changed).toBe(false)
  })
})
