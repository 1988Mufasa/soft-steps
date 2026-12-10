import { afterEach, describe, expect, it } from 'vitest'
import {
  clearParentSession,
  isFullParentSessionValid,
  isParentSessionValid,
  openParentSession,
  openTalkCaregiverSession,
} from './parentSession'

afterEach(() => {
  clearParentSession()
})

describe('parent session levels', () => {
  it('math (talk) session unlocks Talk tools but not the dashboard', () => {
    openTalkCaregiverSession()
    expect(isParentSessionValid()).toBe(true)
    expect(isFullParentSessionValid()).toBe(false)
  })

  it('PIN (full) session unlocks both Talk tools and the dashboard', () => {
    openParentSession()
    expect(isParentSessionValid()).toBe(true)
    expect(isFullParentSessionValid()).toBe(true)
  })

  it('legacy sessions without level do not count as full (dashboard-safe)', () => {
    sessionStorage.setItem(
      'soft-steps-parent-session',
      JSON.stringify({
        token: 'abc',
        createdAt: Date.now(),
        lastActiveAt: Date.now(),
      }),
    )
    expect(isParentSessionValid()).toBe(true)
    expect(isFullParentSessionValid()).toBe(false)
  })
})
