import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createParentalChallenge,
  createSimpleMathChallenge,
  spellNumber,
} from './parentalGateChallenge'

afterEach(() => {
  vi.restoreAllMocks()
  delete window.__SOFT_STEPS_E2E__
})

describe('spellNumber', () => {
  it('spells 0–99 for adult word challenges', () => {
    expect(spellNumber(0)).toBe('Zero')
    expect(spellNumber(7)).toBe('Seven')
    expect(spellNumber(14)).toBe('Fourteen')
    expect(spellNumber(20)).toBe('Twenty')
    expect(spellNumber(42)).toBe('Forty-Two')
    expect(spellNumber(99)).toBe('Ninety-Nine')
  })
})

describe('createSimpleMathChallenge', () => {
  it('returns add/subtract only with a numeric answer', () => {
    for (let i = 0; i < 40; i += 1) {
      const c = createSimpleMathChallenge('medium')
      expect(c.kind).toBe('math')
      expect(c.prompt).toMatch(/^\d+ [+−] \d+ = \?$/)
      expect(c.answer).toMatch(/^\d+$/)
      const m = c.prompt.match(/^(\d+) ([+−]) (\d+) = \?$/)
      expect(m).toBeTruthy()
      const a = Number(m![1])
      const op = m![2]
      const b = Number(m![3])
      expect(Number(c.answer)).toBe(op === '+' ? a + b : a - b)
    }
  })

  it('honors the e2e challenge override hook', () => {
    window.__SOFT_STEPS_E2E__ = {
      parentalChallenge: { kind: 'math', prompt: '9 + 1 = ?', answer: '10' },
    }
    expect(createSimpleMathChallenge('hard')).toEqual({
      kind: 'math',
      prompt: '9 + 1 = ?',
      answer: '10',
    })
  })
})

describe('createParentalChallenge', () => {
  it('can emit a words challenge when random prefers words', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1)
    const c = createParentalChallenge('easy')
    expect(c.kind).toBe('words')
    expect(c.prompt.startsWith('Enter the numbers:')).toBe(true)
    expect(c.answer).toMatch(/^\d+$/)
  })

  it('can emit math when random prefers math', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    const c = createParentalChallenge('easy')
    expect(c.kind).toBe('math')
    expect(c.prompt).toContain('= ?')
    expect(c.answer).toMatch(/^\d+$/)
  })
})
