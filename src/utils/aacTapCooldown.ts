/**
 * Same-tile anti-spam for symbol / exploratory taps.
 * Speak (sentence strip) and the emergency card must never wait on this lockout.
 */

export type TapCooldownKind = 'tile' | 'speak' | 'emergency'

export type LastTileTap = { id: string; at: number }

/** Sentence Speak + Medical emergency phrases always fire immediately. */
export function bypassesSameTileCooldown(kind: TapCooldownKind): boolean {
  return kind === 'speak' || kind === 'emergency'
}

/** Effective lockout from prefs + stim dampening (tiles only). */
export function effectiveSameTileCooldownMs(opts: {
  repeatCooldownMs: number
  stimDampening: 'off' | 'gentle' | 'strong'
  boardLocked: boolean
}): number {
  const dampenMs =
    opts.stimDampening === 'strong'
      ? 2000
      : opts.stimDampening === 'gentle' && opts.boardLocked
        ? 1000
        : 0
  return Math.max(opts.repeatCooldownMs, dampenMs)
}

/** True when a rapid re-tap of the same tile should be swallowed (no speak / no strip add). */
export function shouldThrottleSameTileTap(
  lastTap: LastTileTap | null | undefined,
  buttonId: string,
  nowMs: number,
  cooldownMs: number,
): boolean {
  if (cooldownMs <= 0) return false
  if (!lastTap) return false
  return lastTap.id === buttonId && nowMs - lastTap.at < cooldownMs
}

/**
 * Whether this action may produce speech / strip changes right now.
 * Speak and emergency always return true — cooldown only limits tile taps.
 */
export function canActDuringCooldown(opts: {
  kind: TapCooldownKind
  lastTap?: LastTileTap | null
  buttonId?: string
  nowMs: number
  cooldownMs: number
}): boolean {
  if (bypassesSameTileCooldown(opts.kind)) return true
  if (!opts.buttonId) return true
  return !shouldThrottleSameTileTap(opts.lastTap, opts.buttonId, opts.nowMs, opts.cooldownMs)
}
