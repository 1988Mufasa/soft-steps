import { describe, expect, it } from 'vitest'
import {
  bypassesSameTileCooldown,
  canActDuringCooldown,
  effectiveSameTileCooldownMs,
  shouldThrottleSameTileTap,
} from './aacTapCooldown'

describe('same-tile tap cooldown vs Speak / emergency', () => {
  const active = { id: 'want', at: 1_000 }

  it('Speak works during an active same-tile cooldown', () => {
    expect(
      canActDuringCooldown({
        kind: 'speak',
        lastTap: active,
        buttonId: 'want',
        nowMs: 1_200,
        cooldownMs: 2_000,
      }),
    ).toBe(true)
    expect(bypassesSameTileCooldown('speak')).toBe(true)
  })

  it('emergency card phrases work during an active cooldown', () => {
    expect(
      canActDuringCooldown({
        kind: 'emergency',
        lastTap: active,
        buttonId: 'want',
        nowMs: 1_200,
        cooldownMs: 2_000,
      }),
    ).toBe(true)
    expect(bypassesSameTileCooldown('emergency')).toBe(true)
  })

  it('symbol taps of the same tile are still throttled while cooling down', () => {
    expect(
      canActDuringCooldown({
        kind: 'tile',
        lastTap: active,
        buttonId: 'want',
        nowMs: 1_200,
        cooldownMs: 2_000,
      }),
    ).toBe(false)
    expect(shouldThrottleSameTileTap(active, 'want', 1_200, 2_000)).toBe(true)
    // Different tile stays instant.
    expect(shouldThrottleSameTileTap(active, 'more', 1_200, 2_000)).toBe(false)
  })

  it('is unaffected when cooldown is off', () => {
    expect(shouldThrottleSameTileTap(active, 'want', 1_200, 0)).toBe(false)
    expect(
      canActDuringCooldown({
        kind: 'tile',
        lastTap: active,
        buttonId: 'want',
        nowMs: 1_200,
        cooldownMs: 0,
      }),
    ).toBe(true)
    expect(effectiveSameTileCooldownMs({
      repeatCooldownMs: 0,
      stimDampening: 'off',
      boardLocked: true,
    })).toBe(0)
  })

  it('stim dampening can raise the tile lockout without gating Speak', () => {
    expect(
      effectiveSameTileCooldownMs({
        repeatCooldownMs: 1000,
        stimDampening: 'strong',
        boardLocked: false,
      }),
    ).toBe(2000)
    expect(
      canActDuringCooldown({
        kind: 'speak',
        lastTap: active,
        nowMs: 1_100,
        cooldownMs: 2000,
      }),
    ).toBe(true)
  })

  it('Speak and emergency stay allowed even when board is locked (strict lock must not block)', () => {
    // Strict lock / boardLocked only affect chrome — cooldown helper never gates Speak/emergency.
    const lockedCooldown = effectiveSameTileCooldownMs({
      repeatCooldownMs: 1500,
      stimDampening: 'gentle',
      boardLocked: true,
    })
    expect(lockedCooldown).toBeGreaterThan(0)
    expect(
      canActDuringCooldown({
        kind: 'speak',
        lastTap: active,
        buttonId: 'want',
        nowMs: 1_100,
        cooldownMs: lockedCooldown,
      }),
    ).toBe(true)
    expect(
      canActDuringCooldown({
        kind: 'emergency',
        lastTap: active,
        buttonId: 'want',
        nowMs: 1_100,
        cooldownMs: lockedCooldown,
      }),
    ).toBe(true)
  })
})
