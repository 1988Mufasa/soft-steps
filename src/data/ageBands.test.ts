import { describe, expect, it } from 'vitest'
import { normalizeAgeBand, ageSettingLabel, ADULT_AGE_META } from './ageBands'

describe('ageBands', () => {
  it('migrates legacy teen bands to 11-18; Adult is 18+', () => {
    expect(normalizeAgeBand('11-13')).toBe('11-18')
    expect(normalizeAgeBand('11-17')).toBe('11-18')
    expect(normalizeAgeBand('11-19')).toBe('11-18')
    expect(normalizeAgeBand('18-21')).toBe('11-18')
    expect(normalizeAgeBand('11-18')).toBe('11-18')
    expect(ageSettingLabel('11-18')).toBe('Ages 11–18')
    expect(ADULT_AGE_META.label).toBe('Adult (18+)')
  })
})
