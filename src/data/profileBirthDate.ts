/**
 * Exact birth dates stay in a device-local store (like favorite-place coords /
 * strict-lock recovery hash). Settings / backups / Admin JSON keep only the
 * opt-in flag on the profile — never YYYY-MM-DD.
 */
import { secureStorage } from '../security/secureStorage'

export type ProfileBirthDate = {
  /** Local calendar birth date as YYYY-MM-DD (no time zone offset stored). */
  isoDate: string
}

const STORAGE_KEY = 'soft-steps-profile-birthdates-v1'

type BirthDateMap = Record<string, ProfileBirthDate>

/** YYYY-MM-DD only — rejects times and odd separators. */
export function isValidBirthIsoDate(raw: string | undefined | null): raw is string {
  if (!raw || typeof raw !== 'string') return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false
  const [y, m, d] = raw.split('-').map(Number)
  if (!y || !m || !d) return false
  if (m < 1 || m > 12 || d < 1 || d > 31) return false
  // Reject impossible calendar days (e.g. 2023-02-29, 2021-04-31).
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

function readMap(): BirthDateMap {
  try {
    const raw = secureStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const out: BirthDateMap = {}
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue
      const isoDate = (value as { isoDate?: unknown }).isoDate
      if (typeof isoDate === 'string' && isValidBirthIsoDate(isoDate)) {
        out[id] = { isoDate }
      }
    }
    return out
  } catch {
    return {}
  }
}

function writeMap(map: BirthDateMap) {
  try {
    secureStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota / private mode */
  }
}

export function loadProfileBirthDate(profileId: string): ProfileBirthDate | null {
  if (!profileId) return null
  return readMap()[profileId] ?? null
}

export function saveProfileBirthDate(profileId: string, isoDate: string): boolean {
  if (!profileId || !isValidBirthIsoDate(isoDate)) return false
  const map = readMap()
  map[profileId] = { isoDate }
  writeMap(map)
  return true
}

export function removeProfileBirthDate(profileId: string) {
  if (!profileId) return
  const map = readMap()
  if (!(profileId in map)) return
  delete map[profileId]
  writeMap(map)
}

/** Test helper — clears the device-local birth-date store. */
export function resetProfileBirthDatesForTests() {
  try {
    secureStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

/**
 * Strip any accidental birth-date fields from a profile-shaped object
 * before it leaves the device (backup / Admin JSON).
 */
export function stripBirthDateFieldsFromProfile<T extends Record<string, unknown>>(
  profile: T,
): T {
  const {
    birthDate: _bd,
    birthIsoDate: _bi,
    dateOfBirth: _dob,
    dob: _dob2,
    ...rest
  } = profile as T & {
    birthDate?: unknown
    birthIsoDate?: unknown
    dateOfBirth?: unknown
    dob?: unknown
  }
  return rest as T
}

export const PROFILE_BIRTHDATE_STORAGE_KEY = STORAGE_KEY
