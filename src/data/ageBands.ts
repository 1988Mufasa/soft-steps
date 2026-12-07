/**
 * Soft Steps kid age bands (3–13). Used for AAC levels, voice, and Grown-ups override.
 * Legacy '3-6' / '7-12' migrate on load — learning helpers map through toLegacyAgeBand.
 */

export const KID_AGE_BANDS = ['3-4', '5-6', '7-8', '9-10', '11-13'] as const

export type AgeBand = (typeof KID_AGE_BANDS)[number]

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
  { id: '11-13', label: 'Ages 11–13', blurb: 'Full board, peer packs, teen voice' },
]

export function normalizeAgeBand(raw: string | undefined | null): AgeBand {
  switch (raw) {
    case '3-4':
    case '5-6':
    case '7-8':
    case '9-10':
    case '11-13':
      return raw
    case '3-6':
      return '5-6'
    case '7-12':
      return '9-10'
    default:
      return '5-6'
  }
}

export function toLegacyAgeBand(band: AgeBand): LegacyAgeBand {
  return band === '3-4' || band === '5-6' ? '3-6' : '7-12'
}

export function isYoungerAgeBand(band: AgeBand): boolean {
  return toLegacyAgeBand(band) === '3-6'
}
