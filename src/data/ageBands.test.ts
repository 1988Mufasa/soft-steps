import { describe, expect, it } from 'vitest'
import { normalizeAgeBand, ageSettingLabel } from './ageBands'

describe('ageBands', () => {
  it('migrates legacy teen bands to 11-17 and keeps 18-21', () => {
    expect(normalizeAgeBand('11-13')).toBe('11-17')
    expect(normalizeAgeBand('11-19')).toBe('11-17')
    expect(normalizeAgeBand('11-17')).toBe('11-17')
    expect(normalizeAgeBand('18-21')).toBe('18-21')
    expect(ageSettingLabel('11-17')).toBe('Ages 11–17')
    expect(ageSettingLabel('18-21')).toBe('Ages 18–21')
  })
})
