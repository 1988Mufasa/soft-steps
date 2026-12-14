import { describe, expect, it } from 'vitest'
import { normalizeAgeBand, ageSettingLabel } from './ageBands'

describe('ageBands', () => {
  it('migrates legacy 11-13 to 11-19', () => {
    expect(normalizeAgeBand('11-13')).toBe('11-19')
    expect(normalizeAgeBand('11-19')).toBe('11-19')
    expect(ageSettingLabel('11-19')).toBe('Ages 11–19')
  })
})
