import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BREAK_GLASS_DELAY_MS,
  enableStrictLockMode,
  exitStrictLockViaBreakGlass,
  exitStrictLockViaPin,
  generateRecoveryCode,
  getStrictExitLockRemainingMs,
  hashRecoveryCode,
  isStrictLockEnabled,
  loadStrictLockState,
  normalizeRecoveryCode,
  recordStrictExitFailure,
  resetStrictLockStateForTests,
  STRICT_LOCK_GUARD,
  verifyRecoveryCode,
} from './strictLockMode'

beforeEach(() => {
  localStorage.clear()
  resetStrictLockStateForTests()
  vi.useRealTimers()
})

afterEach(() => {
  localStorage.clear()
  resetStrictLockStateForTests()
  vi.useRealTimers()
})

describe('strictLockMode', () => {
  it('persists enable across reload and stores only recovery hash', async () => {
    const code = generateRecoveryCode()
    expect(code).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    await enableStrictLockMode(code)
    expect(isStrictLockEnabled()).toBe(true)

    const raw = localStorage.getItem(STRICT_LOCK_GUARD.STATE_KEY)
    expect(raw).toBeTruthy()
    expect(raw!).not.toContain(normalizeRecoveryCode(code))
    expect(raw!).not.toContain(code)

    const state = loadStrictLockState()
    expect(state.secrets?.recoveryHash).toBeTruthy()
    expect(state.secrets?.recoverySalt).toBeTruthy()
    expect(state.enabledCount).toBe(1)
  })

  it('hashes and verifies recovery codes case/format-insensitively', async () => {
    const secrets = await hashRecoveryCode('ab12-cd34')
    expect(await verifyRecoveryCode('AB12CD34', secrets)).toBe(true)
    expect(await verifyRecoveryCode('ab12-cd34', secrets)).toBe(true)
    expect(await verifyRecoveryCode('wrong-code', secrets)).toBe(false)
  })

  it('escalates and persists exit lockout across reload', async () => {
    await enableStrictLockMode(generateRecoveryCode())
    for (let i = 0; i < STRICT_LOCK_GUARD.MAX_EXIT_ATTEMPTS - 1; i += 1) {
      const r = recordStrictExitFailure()
      expect(r.locked).toBe(false)
    }
    const locked = recordStrictExitFailure()
    expect(locked.locked).toBe(true)
    expect(locked.remainingMs).toBeGreaterThan(0)

    // Simulate reload — lockout must survive
    const remaining = getStrictExitLockRemainingMs()
    expect(remaining).toBeGreaterThan(0)
    expect(isStrictLockEnabled()).toBe(true)

    const pinExit = exitStrictLockViaPin()
    expect(pinExit.ok).toBe(false)
    if (!pinExit.ok) expect(pinExit.reason).toBe('locked-out')
  })

  it('exits via PIN when not locked out and clears secrets', async () => {
    await enableStrictLockMode(generateRecoveryCode())
    const result = exitStrictLockViaPin()
    expect(result).toEqual({ ok: true, via: 'pin' })
    expect(isStrictLockEnabled()).toBe(false)
    expect(loadStrictLockState().secrets).toBeNull()
    expect(loadStrictLockState().exitedCount).toBe(1)
  })

  it('break-glass exits even during PIN lockout and logs count', async () => {
    const code = generateRecoveryCode()
    await enableStrictLockMode(code)
    for (let i = 0; i < STRICT_LOCK_GUARD.MAX_EXIT_ATTEMPTS; i += 1) {
      recordStrictExitFailure()
    }
    expect(getStrictExitLockRemainingMs()).toBeGreaterThan(0)

    const bad = await exitStrictLockViaBreakGlass('ZZZZ-ZZZZ')
    expect(bad.ok).toBe(false)

    const ok = await exitStrictLockViaBreakGlass(code)
    expect(ok).toEqual({ ok: true, via: 'break-glass' })
    expect(isStrictLockEnabled()).toBe(false)
    expect(loadStrictLockState().breakGlassExitsTotal).toBe(1)
    expect(BREAK_GLASS_DELAY_MS).toBe(30_000)
  })
})
