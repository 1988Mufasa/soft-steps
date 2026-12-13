import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PIN_GUARD,
  clearPinFailures,
  getPinLockRemainingMs,
  isPinLocked,
  recordPinFailure,
} from './pinGuard'

beforeEach(() => {
  localStorage.clear()
  vi.useRealTimers()
})

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
})

describe('pinGuard', () => {
  it('counts failures below the lockout threshold without locking', () => {
    for (let i = 0; i < PIN_GUARD.MAX_ATTEMPTS - 1; i += 1) {
      const r = recordPinFailure()
      expect(r.locked).toBe(false)
      expect(r.remainingMs).toBe(0)
    }
    expect(isPinLocked()).toBe(false)
  })

  it('locks after MAX_ATTEMPTS and persists across reload', () => {
    for (let i = 0; i < PIN_GUARD.MAX_ATTEMPTS - 1; i += 1) {
      recordPinFailure()
    }
    const locked = recordPinFailure()
    expect(locked.locked).toBe(true)
    expect(locked.remainingMs).toBe(PIN_GUARD.LOCK_MS)
    expect(isPinLocked()).toBe(true)
    expect(getPinLockRemainingMs()).toBeGreaterThan(0)

    // Simulate reload — localStorage must keep the throttle.
    expect(isPinLocked()).toBe(true)
    const again = recordPinFailure()
    expect(again.locked).toBe(true)
    expect(again.remainingMs).toBeGreaterThan(0)
  })

  it('escalates lockout duration on repeated lockouts the same day', () => {
    vi.useFakeTimers()
    const now = new Date('2026-06-15T12:00:00Z')
    vi.setSystemTime(now)

    const lockOnce = () => {
      for (let i = 0; i < PIN_GUARD.MAX_ATTEMPTS; i += 1) recordPinFailure()
    }

    lockOnce()
    expect(getPinLockRemainingMs()).toBe(PIN_GUARD.LOCK_STEPS_MS[0])

    vi.setSystemTime(now.getTime() + PIN_GUARD.LOCK_STEPS_MS[0]! + 1)
    expect(isPinLocked()).toBe(false)

    lockOnce()
    expect(getPinLockRemainingMs()).toBe(PIN_GUARD.LOCK_STEPS_MS[1])

    vi.setSystemTime(Date.now() + PIN_GUARD.LOCK_STEPS_MS[1]! + 1)
    lockOnce()
    expect(getPinLockRemainingMs()).toBe(PIN_GUARD.LOCK_STEPS_MS[2])
  })

  it('clearPinFailures resets fails and lock without wiping lockoutsToday', () => {
    for (let i = 0; i < PIN_GUARD.MAX_ATTEMPTS; i += 1) recordPinFailure()
    expect(isPinLocked()).toBe(true)
    clearPinFailures()
    expect(isPinLocked()).toBe(false)
    expect(getPinLockRemainingMs()).toBe(0)

    // Next lockout should still escalate (lockoutsToday preserved).
    for (let i = 0; i < PIN_GUARD.MAX_ATTEMPTS; i += 1) recordPinFailure()
    expect(getPinLockRemainingMs()).toBe(PIN_GUARD.LOCK_STEPS_MS[1])
  })

  it('survives corrupt localStorage JSON', () => {
    localStorage.setItem('soft-steps-pin-guard', '{not-json')
    expect(isPinLocked()).toBe(false)
    const r = recordPinFailure()
    expect(r.locked).toBe(false)
  })
})
