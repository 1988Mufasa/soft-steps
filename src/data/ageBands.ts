/**
 * Soft Steps age settings: child bands (3–21) and adult.
 * Used for AAC levels, voice, Grown-ups override, and profile chrome.
 * Legacy '3-6' / '7-12' / '11-13' / '11-19' migrate on load — learning helpers map through toLegacyAgeBand.
 */

export const KID_AGE_BANDS = ['3-4', '5-6', '7-8', '9-10', '11-17', '18-21'] as const

export type AgeBand = (typeof KID_AGE_BANDS)[number]

/** Caregiver-selected age of the person using the device. */
export type AgeSetting = AgeBand | 'adult'

/** Pre-AAC-cut coarse bands still present in some learning data tables. */
export type LegacyAgeBand = '3-6' | '7-12'

export const AGE_BAND_META: {
  id: AgeBand
  label: string
  blurb: string
}[] = [
  { id: '3-4', label: 'Ages 3–4', blurb: 'Few tiles, big symbols, starter masks' },
  { id: '5-6', label: 'Ages 5–6', blurb: 'More core words, still large symbols' },
  { id: '7-8', label: 'Ages 7–8', blurb: 'Fuller vocab, folders open up' },
  { id: '9-10', label: 'Ages 9–10', blurb: 'Peer packs + more text' },
  { id: '11-17', label: 'Ages 11–17', blurb: 'Full board, peer packs, teen voice' },
  { id: '18-21', label: 'Ages 18–21', blurb: 'Full board, peer packs — still a child profile, not Adult' },
]

export const ADULT_AGE_META = {
  id: 'adult' as const,
  label: 'Adult',
  blurb: 'Adult vocabulary and device look — caregiver picks a starting communication level',
}

/** Normalize to a child age band only (legacy / learning helpers). Unknown → 5-6. */
export function normalizeAgeBand(raw: string | undefined | null): AgeBand {
  switch (raw) {
    case '3-4':
    case '5-6':
    case '7-8':
    case '9-10':
    case '11-17':
    case '18-21':
      return raw
    case '11-13':
    case '11-19':
      // Prior top teen bands → 11–17; auto-age can later advance to 18–21 from DOB.
      return '11-17'
    case '3-6':
      return '5-6'
    case '7-12':
      return '9-10'
    default:
      return '5-6'
  }
}

/** Normalize caregiver age setting (child bands or adult). Existing child users unchanged. */
export function normalizeAgeSetting(raw: string | undefined | null): AgeSetting {
  if (raw === 'adult') return 'adult'
  return normalizeAgeBand(raw)
}

export function isAdultAgeSetting(raw: string | undefined | null): raw is 'adult' {
  return normalizeAgeSetting(raw) === 'adult'
}

export function isChildAgeSetting(raw: string | undefined | null): raw is AgeBand {
  return !isAdultAgeSetting(raw)
}

/** Map any age setting to a child band for legacy learning helpers (adult → 5-6). */
export function asChildAgeBand(raw: string | undefined | null): AgeBand {
  const setting = normalizeAgeSetting(raw)
  if (isAdultAgeSetting(setting)) return '5-6'
  return setting
}

export function toLegacyAgeBand(band: AgeBand): LegacyAgeBand {
  return band === '3-4' || band === '5-6' ? '3-6' : '7-12'
}

export function isYoungerAgeBand(band: AgeBand | AgeSetting): boolean {
  if (isAdultAgeSetting(band)) return false
  return toLegacyAgeBand(band) === '3-6'
}

export function ageSettingLabel(setting: AgeSetting): string {
  if (setting === 'adult') return ADULT_AGE_META.label
  return AGE_BAND_META.find((b) => b.id === setting)?.label ?? setting
}
