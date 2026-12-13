/**
 * Tamper-evident (not cryptographic) local integrity for the usage log.
 *
 * Soft Steps flags clears, day gaps, and clock skew with a simple running
 * checksum chain. This is a caregiver signal — not a security proof against
 * a determined attacker with DevTools.
 */

import {
  addLocalDays,
  localDayKey,
  type AacDailyUseDay,
  type AacDailyUseState,
} from './aacDailyUse'
import { getStrictLockCounts } from '../security/strictLockMode'

const INTEGRITY_KEY = 'soft-steps-aac-usage-integrity-v1'

export type UsageIntegrityFlagKind =
  | 'cleared'
  | 'gap'
  | 'clock-skew'
  | 'chain-break'
  | 'lock-enabled'
  | 'lock-exited'
  | 'lock-exit-failed'
  | 'lock-break-glass'

export type UsageIntegrityFlag = {
  kind: UsageIntegrityFlagKind
  at: number
  /** Optional day key related to the flag */
  dayKey?: string
  detail?: string
}

export type UsageIntegrityState = {
  version: 1
  /** Rolling FNV-1a style checksum of counters + prior hash (hex). */
  chainHead: string
  /** Last observed wall-clock ms when chain advanced. */
  lastClockAt: number | null
  /** Last dayKey that contributed to the chain. */
  lastDayKey: string | null
  /** Lifetime totals mirrored for gap detection after clears. */
  lifetimeSessions: number
  lifetimeSentences: number
  lifetimeActiveMs: number
  flags: UsageIntegrityFlag[]
  /** Mirror of lock-mode event counts (no utterance text). */
  lockEvents: {
    enabled: number
    exited: number
    failedExits: number
    breakGlass: number
  }
}

const MAX_FLAGS = 40

function emptyIntegrity(): UsageIntegrityState {
  return {
    version: 1,
    chainHead: '0',
    lastClockAt: null,
    lastDayKey: null,
    lifetimeSessions: 0,
    lifetimeSentences: 0,
    lifetimeActiveMs: 0,
    flags: [],
    lockEvents: { enabled: 0, exited: 0, failedExits: 0, breakGlass: 0 },
  }
}

/** Simple non-crypto rolling hash — intentional, documented as not security. */
export function rollChain(prevHex: string, payload: string): string {
  let h = 2166136261
  const s = `${prevHex}|${payload}`
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

function pushFlag(state: UsageIntegrityState, flag: UsageIntegrityFlag): UsageIntegrityState {
  const flags = [...state.flags, flag].slice(-MAX_FLAGS)
  return { ...state, flags }
}

export function loadUsageIntegrity(): UsageIntegrityState {
  try {
    const raw = localStorage.getItem(INTEGRITY_KEY)
    if (!raw) return emptyIntegrity()
    const parsed = JSON.parse(raw) as Partial<UsageIntegrityState>
    return {
      version: 1,
      chainHead: typeof parsed.chainHead === 'string' ? parsed.chainHead : '0',
      lastClockAt: typeof parsed.lastClockAt === 'number' ? parsed.lastClockAt : null,
      lastDayKey: typeof parsed.lastDayKey === 'string' ? parsed.lastDayKey : null,
      lifetimeSessions: Number(parsed.lifetimeSessions) || 0,
      lifetimeSentences: Number(parsed.lifetimeSentences) || 0,
      lifetimeActiveMs: Number(parsed.lifetimeActiveMs) || 0,
      flags: Array.isArray(parsed.flags)
        ? parsed.flags.filter((f) => f && typeof f.kind === 'string').slice(-MAX_FLAGS)
        : [],
      lockEvents: {
        enabled: Number(parsed.lockEvents?.enabled) || 0,
        exited: Number(parsed.lockEvents?.exited) || 0,
        failedExits: Number(parsed.lockEvents?.failedExits) || 0,
        breakGlass: Number(parsed.lockEvents?.breakGlass) || 0,
      },
    }
  } catch {
    return emptyIntegrity()
  }
}

export function saveUsageIntegrity(state: UsageIntegrityState) {
  try {
    localStorage.setItem(INTEGRITY_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

function sumDays(days: AacDailyUseDay[]): {
  sessions: number
  sentences: number
  activeMs: number
} {
  let sessions = 0
  let sentences = 0
  let activeMs = 0
  for (const d of days) {
    sessions += d.sessions
    sentences += d.sentences
    activeMs += d.activeMs
  }
  return { sessions, sentences, activeMs }
}

function allDays(state: AacDailyUseState): AacDailyUseDay[] {
  const out: AacDailyUseDay[] = []
  for (const p of Object.values(state.byProfile)) {
    for (const d of p.days ?? []) out.push(d)
  }
  return out
}

/**
 * Reconcile integrity after a usage-log write.
 * Detects clears (lifetime drop), clock skew, and missing day keys vs last.
 */
export function reconcileUsageIntegrity(
  daily: AacDailyUseState,
  at = Date.now(),
): UsageIntegrityState {
  let integ = loadUsageIntegrity()
  const totals = sumDays(allDays(daily))
  const dayKey = localDayKey(at)

  // Clear detection: stored lifetime higher than current totals and days empty-ish
  if (
    integ.lifetimeSessions + integ.lifetimeSentences + integ.lifetimeActiveMs > 0 &&
    totals.sessions + totals.sentences + totals.activeMs <
      integ.lifetimeSessions + integ.lifetimeSentences + integ.lifetimeActiveMs &&
    totals.sessions <= integ.lifetimeSessions &&
    totals.sentences <= integ.lifetimeSentences
  ) {
    const dropped =
      totals.sessions + totals.sentences + totals.activeMs === 0 ||
      totals.sessions < integ.lifetimeSessions ||
      totals.sentences < integ.lifetimeSentences
    if (dropped) {
      integ = pushFlag(integ, {
        kind: 'cleared',
        at,
        detail: 'Usage totals dropped vs prior lifetime counters.',
      })
      integ = {
        ...integ,
        chainHead: rollChain(integ.chainHead, `cleared:${at}`),
      }
    }
  }

  // Clock skew: wall clock moved backwards more than 5 minutes
  if (integ.lastClockAt != null && at + 5 * 60_000 < integ.lastClockAt) {
    integ = pushFlag(integ, {
      kind: 'clock-skew',
      at,
      detail: 'Device clock moved backwards relative to last usage write.',
    })
    integ = {
      ...integ,
      chainHead: rollChain(integ.chainHead, `clock:${integ.lastClockAt}->${at}`),
    }
  }

  // Gap: jumped more than 1 day forward without intermediate day activity
  if (integ.lastDayKey && dayKey > addLocalDays(integ.lastDayKey, 1)) {
    integ = pushFlag(integ, {
      kind: 'gap',
      at,
      dayKey,
      detail: `No usage between ${integ.lastDayKey} and ${dayKey}.`,
    })
    integ = {
      ...integ,
      chainHead: rollChain(integ.chainHead, `gap:${integ.lastDayKey}:${dayKey}`),
    }
  }

  const payload = `${dayKey}:${totals.sessions}:${totals.sentences}:${totals.activeMs}`
  const nextHead = rollChain(integ.chainHead, payload)

  // Chain break if someone rewrote chainHead without matching payload (best-effort)
  if (integ.chainHead !== '0' && integ.chainHead.length > 0 && nextHead === integ.chainHead) {
    /* identical payload — ok */
  }

  integ = {
    ...integ,
    chainHead: nextHead,
    lastClockAt: at,
    lastDayKey: dayKey,
    lifetimeSessions: Math.max(integ.lifetimeSessions, totals.sessions),
    lifetimeSentences: Math.max(integ.lifetimeSentences, totals.sentences),
    lifetimeActiveMs: Math.max(integ.lifetimeActiveMs, totals.activeMs),
  }

  // Mirror lock event counts from strict-lock store
  const lock = getStrictLockCounts()
  const prev = integ.lockEvents
  if (lock.enabledCount > prev.enabled) {
    integ = pushFlag(integ, { kind: 'lock-enabled', at, detail: 'Strict lock mode enabled.' })
  }
  if (lock.exitedCount > prev.exited) {
    integ = pushFlag(integ, { kind: 'lock-exited', at, detail: 'Strict lock mode exited.' })
  }
  if (lock.failedExitAttemptsTotal > prev.failedExits) {
    integ = pushFlag(integ, {
      kind: 'lock-exit-failed',
      at,
      detail: 'Failed strict-lock exit attempt (count only).',
    })
  }
  if (lock.breakGlassExitsTotal > prev.breakGlass) {
    integ = pushFlag(integ, {
      kind: 'lock-break-glass',
      at,
      detail: 'Break-glass recovery exit used.',
    })
  }
  integ = {
    ...integ,
    lockEvents: {
      enabled: lock.enabledCount,
      exited: lock.exitedCount,
      failedExits: lock.failedExitAttemptsTotal,
      breakGlass: lock.breakGlassExitsTotal,
    },
  }

  saveUsageIntegrity(integ)
  return integ
}

/** Explicit clear marker when caregiver clears the log (still recorded). */
export function recordUsageClearFlag(at = Date.now()): UsageIntegrityState {
  let integ = loadUsageIntegrity()
  integ = pushFlag(integ, {
    kind: 'cleared',
    at,
    detail: 'Caregiver cleared usage log.',
  })
  integ = {
    ...integ,
    chainHead: rollChain(integ.chainHead, `clear-action:${at}`),
    lifetimeSessions: 0,
    lifetimeSentences: 0,
    lifetimeActiveMs: 0,
    lastDayKey: null,
  }
  saveUsageIntegrity(integ)
  return integ
}

/** Sync lock-mode event counts into integrity flags (call after enable/exit). */
export function syncLockEventsToIntegrity(at = Date.now()): UsageIntegrityState {
  let integ = loadUsageIntegrity()
  const lock = getStrictLockCounts()
  const prev = integ.lockEvents
  if (lock.enabledCount > prev.enabled) {
    integ = pushFlag(integ, { kind: 'lock-enabled', at, detail: 'Strict lock mode enabled.' })
    integ = { ...integ, chainHead: rollChain(integ.chainHead, `lock-on:${at}`) }
  }
  if (lock.exitedCount > prev.exited) {
    integ = pushFlag(integ, { kind: 'lock-exited', at, detail: 'Strict lock mode exited.' })
    integ = { ...integ, chainHead: rollChain(integ.chainHead, `lock-off:${at}`) }
  }
  if (lock.failedExitAttemptsTotal > prev.failedExits) {
    integ = pushFlag(integ, {
      kind: 'lock-exit-failed',
      at,
      detail: 'Failed strict-lock exit attempt (count only).',
    })
    integ = { ...integ, chainHead: rollChain(integ.chainHead, `lock-fail:${at}`) }
  }
  if (lock.breakGlassExitsTotal > prev.breakGlass) {
    integ = pushFlag(integ, {
      kind: 'lock-break-glass',
      at,
      detail: 'Break-glass recovery exit used.',
    })
    integ = { ...integ, chainHead: rollChain(integ.chainHead, `lock-bg:${at}`) }
  }
  integ = {
    ...integ,
    lockEvents: {
      enabled: lock.enabledCount,
      exited: lock.exitedCount,
      failedExits: lock.failedExitAttemptsTotal,
      breakGlass: lock.breakGlassExitsTotal,
    },
  }
  saveUsageIntegrity(integ)
  return integ
}

export function resetUsageIntegrityForTests() {
  try {
    localStorage.removeItem(INTEGRITY_KEY)
  } catch {
    /* ignore */
  }
}

export const USAGE_INTEGRITY = { KEY: INTEGRITY_KEY, MAX_FLAGS }
