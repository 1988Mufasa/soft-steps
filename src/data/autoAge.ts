/**
 * On-device auto-age: birth date → chronological years → Soft Steps age band.
 * Calendar-local (device timezone). Never demotes a caregiver-chosen older band.
 * Feb 29 birthdays observe on Feb 28 in non-leap years.
 */

import type { AgeBand } from './ageBands'
import { KID_AGE_BANDS, isAdultAgeSetting, normalizeAgeBand } from './ageBands'
import { isValidBirthIsoDate } from './profileBirthDate'

export type LocalYmd = { year: number; month: number; day: number }

/** Device-local calendar parts (avoids UTC birthday shifts across timezones). */
export function localYmdFromDate(date: Date): LocalYmd {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  }
}

export function parseBirthIsoDate(iso: string): LocalYmd | null {
  if (!isValidBirthIsoDate(iso)) return null
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month, day }
}

export function formatBirthIsoDate(ymd: LocalYmd): string {
  const mm = String(ymd.month).padStart(2, '0')
  const dd = String(ymd.day).padStart(2, '0')
  return `${ymd.year}-${mm}-${dd}`
}

/** True when y is a Gregorian leap year. */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/**
 * Birthday anniversary in `year` for a birth date.
 * Feb 29 → Feb 28 in non-leap years (age advances on the 28th).
 */
export function birthdayInYear(birth: LocalYmd, year: number): LocalYmd {
  if (birth.month === 2 && birth.day === 29 && !isLeapYear(year)) {
    return { year, month: 2, day: 28 }
  }
  return { year, month: birth.month, day: birth.day }
}

function ymdCompare(a: LocalYmd, b: LocalYmd): number {
  if (a.year !== b.year) return a.year - b.year
  if (a.month !== b.month) return a.month - b.month
  return a.day - b.day
}

/**
 * Whole years completed as of `now` (local calendar).
 * Returns null for invalid / future birth dates.
 */
export function chronologicalAgeYears(
  birthIso: string,
  now: Date = new Date(),
): number | null {
  const birth = parseBirthIsoDate(birthIso)
  if (!birth) return null
  const today = localYmdFromDate(now)
  if (ymdCompare(today, birth) < 0) return null

  let years = today.year - birth.year
  const anniversary = birthdayInYear(birth, today.year)
  if (ymdCompare(today, anniversary) < 0) {
    years -= 1
  }
  return Math.max(0, years)
}

/**
 * Map chronological age to Soft Steps child bands (ages 3–18).
 * Clamps under-3 → 3-4; ages 11+ → 11-18. Never returns adult
 * (Adult 18+ is a caregiver-selected profile, not an auto-age step).
 */
export function ageYearsToBand(years: number): AgeBand {
  if (years <= 4) return '3-4'
  if (years <= 6) return '5-6'
  if (years <= 8) return '7-8'
  if (years <= 10) return '9-10'
  return '11-18'
}

export function bandRank(band: AgeBand): number {
  return KID_AGE_BANDS.indexOf(band)
}

/**
 * Target band from birth date. Never returns adult.
 * Returns null when birth date missing/invalid.
 */
export function targetAgeBandFromBirth(
  birthIso: string,
  now: Date = new Date(),
): AgeBand | null {
  const years = chronologicalAgeYears(birthIso, now)
  if (years === null) return null
  return ageYearsToBand(years)
}

/** True when opt-in is on but this device has no usable YYYY-MM-DD birthday. */
export function autoAgeMissingLocalBirthDate(opts: {
  autoAgeEnabled: boolean
  birthIso: string | null | undefined
  ageBand?: string | null
}): boolean {
  if (!opts.autoAgeEnabled) return false
  if (isAdultAgeSetting(opts.ageBand)) return false
  return !opts.birthIso || !isValidBirthIsoDate(opts.birthIso)
}

/**
 * Decide whether auto-age should advance the stored band.
 * - Only advances (never demotes caregiver-set older bands).
 * - Adult profiles are skipped.
 * - Clock going backward cannot lower the band.
 */
export function resolveAutoAgeBand(opts: {
  birthIso: string | null | undefined
  currentBand: string | null | undefined
  autoAgeEnabled: boolean
  now?: Date
}): { nextBand: AgeBand; years: number; advanced: boolean } | null {
  if (!opts.autoAgeEnabled) return null
  if (isAdultAgeSetting(opts.currentBand)) return null
  // Restore can leave the opt-in on with no device-local birthday — never auto-age without a date.
  if (!opts.birthIso || !isValidBirthIsoDate(opts.birthIso)) return null

  const years = chronologicalAgeYears(opts.birthIso, opts.now ?? new Date())
  if (years === null) return null

  const fromBirth = ageYearsToBand(years)
  const current = normalizeAgeBand(opts.currentBand)
  if (bandRank(fromBirth) <= bandRank(current)) {
    return { nextBand: current, years, advanced: false }
  }
  return { nextBand: fromBirth, years, advanced: true }
}
