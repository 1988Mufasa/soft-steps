import { describe, expect, it } from 'vitest'
import { genderHintFromName } from './voices'

describe('voice identity heuristics', () => {
  it('labels common feminine / masculine OS voice names', () => {
    expect(genderHintFromName('Samantha')).toBe('feminine')
    expect(genderHintFromName('Microsoft Aria Online')).toBe('feminine')
    expect(genderHintFromName('Daniel')).toBe('masculine')
    expect(genderHintFromName('Google US English')).toBe('neutral')
  })
})
