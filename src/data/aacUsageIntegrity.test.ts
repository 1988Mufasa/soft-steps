import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  emptyDailyUseState,
  recordAppSession,
  recordSpokenSentence,
  saveDailyUseState,
} from './aacDailyUse'
import {
  loadUsageIntegrity,
  reconcileUsageIntegrity,
  recordUsageClearFlag,
  resetUsageIntegrityForTests,
  rollChain,
  syncLockEventsToIntegrity,
} from './aacUsageIntegrity'
import {
  enableStrictLockMode,
  exitStrictLockViaPin,
  generateRecoveryCode,
  recordStrictExitFailure,
  resetStrictLockStateForTests,
} from '../security/strictLockMode'

beforeEach(() => {
  localStorage.clear()
  resetUsageIntegrityForTests()
  resetStrictLockStateForTests()
})

afterEach(() => {
  localStorage.clear()
  resetUsageIntegrityForTests()
  resetStrictLockStateForTests()
})

describe('aacUsageIntegrity', () => {
  it('rolls a deterministic non-crypto chain', () => {
    const a = rollChain('0', 'payload')
    const b = rollChain('0', 'payload')
    const c = rollChain('0', 'other')
    expect(a).toBe(b)
    expect(a).not.toBe(c)
  })

  it('flags clears and advances chain on caregiver clear', () => {
    let daily = emptyDailyUseState()
    const t0 = Date.now()
    daily = recordAppSession(daily, { profileId: 'p1', ageSetting: '5-6', at: t0 })
    daily = recordSpokenSentence(daily, { profileId: 'p1', ageSetting: '5-6', at: t0 + 1 })
    saveDailyUseState(daily)
    reconcileUsageIntegrity(daily, t0 + 2)

    const before = loadUsageIntegrity()
    expect(before.lifetimeSessions).toBeGreaterThan(0)

    recordUsageClearFlag(t0 + 3)
    const after = loadUsageIntegrity()
    expect(after.flags.some((f) => f.kind === 'cleared')).toBe(true)
    expect(after.chainHead).not.toBe(before.chainHead)
  })

  it('flags clock skew when wall clock moves backwards', () => {
    let daily = emptyDailyUseState()
    daily = recordAppSession(daily, { profileId: 'p1', ageSetting: '5-6', at: 2_000_000 })
    reconcileUsageIntegrity(daily, 2_000_000)
    reconcileUsageIntegrity(daily, 2_000_000 - 10 * 60_000)
    const integ = loadUsageIntegrity()
    expect(integ.flags.some((f) => f.kind === 'clock-skew')).toBe(true)
  })

  it('records lock-mode events as counts only', async () => {
    await enableStrictLockMode(generateRecoveryCode())
    syncLockEventsToIntegrity()
    recordStrictExitFailure()
    syncLockEventsToIntegrity()
    exitStrictLockViaPin()
    syncLockEventsToIntegrity()

    const integ = loadUsageIntegrity()
    expect(integ.lockEvents.enabled).toBeGreaterThanOrEqual(1)
    expect(integ.lockEvents.failedExits).toBeGreaterThanOrEqual(1)
    expect(integ.lockEvents.exited).toBeGreaterThanOrEqual(1)
    expect(integ.flags.some((f) => f.kind === 'lock-enabled')).toBe(true)
    expect(integ.flags.some((f) => f.kind === 'lock-exit-failed')).toBe(true)
    expect(integ.flags.some((f) => f.kind === 'lock-exited')).toBe(true)
    const blob = JSON.stringify(integ)
    expect(blob).not.toMatch(/utterance|sentence text|i want/i)
  })
})
