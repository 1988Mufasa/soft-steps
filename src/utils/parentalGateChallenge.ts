/**
 * Randomized adult challenges for Kids Category / Families parental gates.
 * Fresh challenge each open; wrong answers request a new one.
 * Difficulty adjustable so bright kids cannot casually bypass.
 */

export type ParentalChallenge = {
  /** Spoken / displayed prompt */
  prompt: string
  /** Digits the adult must enter (no separators) */
  answer: string
  kind: 'words' | 'math'
}

export type ParentalChallengeDifficulty = 'easy' | 'medium' | 'hard'

/** Optional Playwright / Vitest hook — ignored unless DEV, test, or VITE_SOFT_STEPS_CI=1. */
export type SoftStepsE2EHooks = {
  /** When set, challenge factories return this instead of a random problem. */
  parentalChallenge?: ParentalChallenge
}

declare global {
  interface Window {
    __SOFT_STEPS_E2E__?: SoftStepsE2EHooks
  }
}

function allowE2EChallengeOverride(): boolean {
  return Boolean(
    import.meta.env.DEV ||
      import.meta.env.MODE === 'test' ||
      import.meta.env.VITE_SOFT_STEPS_CI === '1',
  )
}

function e2eChallengeOverride(): ParentalChallenge | null {
  if (typeof window === 'undefined') return null
  if (!allowE2EChallengeOverride()) return null
  return window.__SOFT_STEPS_E2E__?.parentalChallenge ?? null
}

const ONES = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
]
const TEENS = [
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
]
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

/** Spell 0–99 for adult number challenges. */
export function spellNumber(n: number): string {
  const v = Math.max(0, Math.min(99, Math.floor(n)))
  if (v < 10) return ONES[v]
  if (v < 20) return TEENS[v - 10]
  const ten = Math.floor(v / 10)
  const one = v % 10
  return one === 0 ? TENS[ten] : `${TENS[ten]}-${ONES[one]}`
}

function makeWordsChallenge(difficulty: ParentalChallengeDifficulty): ParentalChallenge {
  if (difficulty === 'easy') {
    const a = randInt(2, 9)
    const b = randInt(10, 19)
    const nums = [a, b]
    return {
      kind: 'words',
      prompt: `Enter the numbers: ${nums.map(spellNumber).join(', ')}`,
      answer: nums.map(String).join(''),
    }
  }
  if (difficulty === 'hard') {
    const a = randInt(20, 59)
    const b = randInt(20, 59)
    const c = randInt(10, 39)
    const d = randInt(3, 9)
    const nums = [a, b, c, d]
    return {
      kind: 'words',
      prompt: `Enter the numbers: ${nums.map(spellNumber).join(', ')}`,
      answer: nums.map(String).join(''),
    }
  }
  const a = randInt(10, 29)
  const b = randInt(10, 39)
  const c = randInt(2, 9)
  const nums = [a, b, c]
  return {
    kind: 'words',
    prompt: `Enter the numbers: ${nums.map(spellNumber).join(', ')}`,
    answer: nums.map(String).join(''),
  }
}

function makeMathChallenge(difficulty: ParentalChallengeDifficulty): ParentalChallenge {
  if (difficulty === 'easy') {
    const a = randInt(3, 12)
    const b = randInt(2, 9)
    return { kind: 'math', prompt: `${a} + ${b} = ?`, answer: String(a + b) }
  }
  if (difficulty === 'hard') {
    if (Math.random() < 0.5) {
      const a = randInt(14, 39)
      const b = randInt(11, 28)
      const c = randInt(2, 9)
      return {
        kind: 'math',
        prompt: `${a} + ${b} − ${c} = ?`,
        answer: String(a + b - c),
      }
    }
    const a = randInt(7, 14)
    const b = randInt(6, 12)
    return { kind: 'math', prompt: `${a} × ${b} = ?`, answer: String(a * b) }
  }
  if (Math.random() < 0.55) {
    const a = randInt(11, 24)
    const b = randInt(4, 15)
    return { kind: 'math', prompt: `${a} + ${b} = ?`, answer: String(a + b) }
  }
  const a = randInt(3, 9)
  const b = randInt(3, 9)
  return { kind: 'math', prompt: `${a} × ${b} = ?`, answer: String(a * b) }
}

/** New randomized challenge — call on every open and every failed attempt. */
export function createParentalChallenge(
  difficulty: ParentalChallengeDifficulty = 'medium',
): ParentalChallenge {
  const override = e2eChallengeOverride()
  if (override) return override
  return Math.random() < 0.5 ? makeWordsChallenge(difficulty) : makeMathChallenge(difficulty)
}

/**
 * Simple add/subtract only — grown-ups unlock path (no spelled numbers, no multiply).
 * Fresh problem each call; keep operands out of surrounding UI copy.
 */
export function createSimpleMathChallenge(
  difficulty: ParentalChallengeDifficulty = 'easy',
): ParentalChallenge {
  const override = e2eChallengeOverride()
  if (override) return override
  const subtract = Math.random() < 0.45
  if (difficulty === 'easy') {
    if (subtract) {
      const a = randInt(5, 12)
      const b = randInt(1, 4)
      return { kind: 'math', prompt: `${a} − ${b} = ?`, answer: String(a - b) }
    }
    const a = randInt(2, 9)
    const b = randInt(2, 9)
    return { kind: 'math', prompt: `${a} + ${b} = ?`, answer: String(a + b) }
  }
  if (difficulty === 'hard') {
    if (subtract) {
      const a = randInt(20, 48)
      const b = randInt(7, 19)
      return { kind: 'math', prompt: `${a} − ${b} = ?`, answer: String(a - b) }
    }
    const a = randInt(12, 35)
    const b = randInt(8, 27)
    return { kind: 'math', prompt: `${a} + ${b} = ?`, answer: String(a + b) }
  }
  if (subtract) {
    const a = randInt(10, 24)
    const b = randInt(3, 9)
    return { kind: 'math', prompt: `${a} − ${b} = ?`, answer: String(a - b) }
  }
  const a = randInt(6, 18)
  const b = randInt(4, 14)
  return { kind: 'math', prompt: `${a} + ${b} = ?`, answer: String(a + b) }
}
