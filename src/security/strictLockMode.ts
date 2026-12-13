/**
 * Strict lock mode — hardened in-app lock for Talk.
 *
 * Honest limits: a web/Capacitor app cannot fully stop leaving Soft Steps
 * without OS Guided Access / screen pinning / MDM. This module removes or
 * hardens in-app exits and persists exit lockout across reload/restart.
 * Speak and the emergency card are never gated by this lock.
 */

import { hashPin, verifyPin, randomSaltHex } from './pinCrypto'

const STATE_KEY = 'soft-steps-strict-lock-v1'
const MAX_EXIT_ATTEMPTS = 5
/** Escalating lockout after failed PIN exits: 1 → 5 → 15 → 60 min */
const LOCK_STEPS_MS = [60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000]

/** Visible delay before break-glass confirm can finish (adult must wait). */
export const BREAK_GLASS_DELAY_MS = 30_000

/** Long-press duration on the padlock to open the strict exit sheet. */
export const STRICT_EXIT_LONG_PRESS_MS = 2_500

export const STRICT_LOCK_HONEST_COPY =
  'Strict lock hardens Soft Steps in-app (hides Grown-ups, blocks casual exits, requires PIN or recovery code to leave). It cannot fully stop someone from leaving the app without iOS Guided Access, Android screen pinning, or MDM single-app mode. Soft Steps cannot block a factory reset.'

export type StrictLockSecrets = {
  /** Salted PBKDF2 hash of the one-time recovery code (never plaintext). */
  recoveryHash: string
  recoverySalt: string
  recoveryIterations: number
}

export type StrictLockPersisted = {
  version: 1
  /** When true, Talk is in strict lock until PIN or break-glass exit. */
  enabled: boolean
  /** Epoch ms when strict lock was last enabled. */
  enabledAt: number | null
  secrets: StrictLockSecrets | null
  /** Failed PIN exit attempts since last success / day roll. */
  exitFails: number
  lockedUntil: number
  lockoutsToday: number
  dayKey: string
  /** Counts only — no utterance text. */
  failedExitAttemptsTotal: number
  breakGlassExitsTotal: number
  enabledCount: number
  exitedCount: number
}

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function emptyState(): StrictLockPersisted {
  return {
    version: 1,
    enabled: false,
    enabledAt: null,
    secrets: null,
    exitFails: 0,
    lockedUntil: 0,
    lockoutsToday: 0,
    dayKey: todayKey(),
    failedExitAttemptsTotal: 0,
    breakGlassExitsTotal: 0,
    enabledCount: 0,
    exitedCount: 0,
  }
}

function read(): StrictLockPersisted {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    if (!raw) return emptyState()
    const parsed = JSON.parse(raw) as Partial<StrictLockPersisted>
    const dayKey = todayKey()
    const lockedUntil = Number(parsed.lockedUntil) || 0
    const base: StrictLockPersisted = {
      version: 1,
      enabled: Boolean(parsed.enabled),
      enabledAt: typeof parsed.enabledAt === 'number' ? parsed.enabledAt : null,
      secrets:
        parsed.secrets &&
        typeof parsed.secrets.recoveryHash === 'string' &&
        typeof parsed.secrets.recoverySalt === 'string'
          ? {
              recoveryHash: parsed.secrets.recoveryHash,
              recoverySalt: parsed.secrets.recoverySalt,
              recoveryIterations: Number(parsed.secrets.recoveryIterations) || 210_000,
            }
          : null,
      exitFails: Number(parsed.exitFails) || 0,
      lockedUntil,
      lockoutsToday: Number(parsed.lockoutsToday) || 0,
      dayKey: typeof parsed.dayKey === 'string' ? parsed.dayKey : dayKey,
      failedExitAttemptsTotal: Number(parsed.failedExitAttemptsTotal) || 0,
      breakGlassExitsTotal: Number(parsed.breakGlassExitsTotal) || 0,
      enabledCount: Number(parsed.enabledCount) || 0,
      exitedCount: Number(parsed.exitedCount) || 0,
    }
    if (base.dayKey !== dayKey) {
      return {
        ...base,
        exitFails: 0,
        lockoutsToday: 0,
        dayKey,
        lockedUntil: lockedUntil > Date.now() ? lockedUntil : 0,
      }
    }
    return base
  } catch {
    return emptyState()
  }
}

function write(state: StrictLockPersisted) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
  } catch {
    /* quota / private mode */
  }
}

/** Alphabet without ambiguous 0/O/1/I/L. */
const RECOVERY_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

/**
 * Generate a one-time recovery code (XXXX-XXXX). Caller must show it once
 * and then only keep the salted hash via enableStrictLockMode.
 */
export function generateRecoveryCode(): string {
  const bytes = new Uint8Array(8)
  crypto.getRandomValues(bytes)
  let raw = ''
  for (let i = 0; i < 8; i += 1) {
    raw += RECOVERY_ALPHABET[bytes[i]! % RECOVERY_ALPHABET.length]
  }
  return `${raw.slice(0, 4)}-${raw.slice(4)}`
}

export function normalizeRecoveryCode(code: string): string {
  return code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()
}

export async function hashRecoveryCode(code: string): Promise<StrictLockSecrets> {
  const normalized = normalizeRecoveryCode(code)
  const hashed = await hashPin(normalized, false)
  return {
    recoveryHash: hashed.pinHash,
    recoverySalt: hashed.pinSalt,
    recoveryIterations: hashed.pinIterations,
  }
}

export async function verifyRecoveryCode(
  code: string,
  secrets: StrictLockSecrets,
): Promise<boolean> {
  return verifyPin(normalizeRecoveryCode(code), {
    pinHash: secrets.recoveryHash,
    pinSalt: secrets.recoverySalt,
    pinIterations: secrets.recoveryIterations,
  })
}

export function loadStrictLockState(): StrictLockPersisted {
  return read()
}

export function isStrictLockEnabled(): boolean {
  return read().enabled
}

/** Soft-read for native back handlers without throwing. */
export function strictLockEnabledFromStorage(): boolean {
  return isStrictLockEnabled()
}

export function getStrictExitLockRemainingMs(): number {
  return Math.max(0, read().lockedUntil - Date.now())
}

export function isStrictExitLockedOut(): boolean {
  return getStrictExitLockRemainingMs() > 0
}

export function getStrictLockCounts(): Pick<
  StrictLockPersisted,
  'failedExitAttemptsTotal' | 'breakGlassExitsTotal' | 'enabledCount' | 'exitedCount'
> {
  const s = read()
  return {
    failedExitAttemptsTotal: s.failedExitAttemptsTotal,
    breakGlassExitsTotal: s.breakGlassExitsTotal,
    enabledCount: s.enabledCount,
    exitedCount: s.exitedCount,
  }
}

/**
 * Enable strict lock after caregiver PIN confirmation.
 * Stores only the salted recovery hash; plaintext code must not be persisted.
 * Recovery secrets stay in soft-steps-strict-lock-v1 only — never in backups/exports.
 */
export async function enableStrictLockMode(recoveryCodePlain: string): Promise<StrictLockPersisted> {
  const secrets = await hashRecoveryCode(recoveryCodePlain)
  const prev = read()
  const next: StrictLockPersisted = {
    ...prev,
    enabled: true,
    enabledAt: Date.now(),
    secrets,
    exitFails: 0,
    lockedUntil: 0,
    dayKey: todayKey(),
    enabledCount: prev.enabledCount + 1,
  }
  write(next)
  return next
}

export type StrictExitResult =
  | { ok: true; via: 'pin' | 'break-glass' }
  | { ok: false; reason: 'locked-out' | 'bad-pin' | 'bad-code' | 'no-secrets' | 'not-enabled'; remainingMs?: number }

/** Record a failed PIN exit attempt (persisted lockout). */
export function recordStrictExitFailure(): { locked: boolean; remainingMs: number } {
  const state = read()
  if (state.lockedUntil > Date.now()) {
    return { locked: true, remainingMs: state.lockedUntil - Date.now() }
  }
  const fails = state.exitFails + 1
  if (fails >= MAX_EXIT_ATTEMPTS) {
    const step = Math.min(state.lockoutsToday, LOCK_STEPS_MS.length - 1)
    const lockMs = LOCK_STEPS_MS[step]!
    const lockedUntil = Date.now() + lockMs
    write({
      ...state,
      exitFails: 0,
      lockedUntil,
      lockoutsToday: state.lockoutsToday + 1,
      dayKey: todayKey(),
      failedExitAttemptsTotal: state.failedExitAttemptsTotal + 1,
    })
    return { locked: true, remainingMs: lockMs }
  }
  write({
    ...state,
    exitFails: fails,
    dayKey: todayKey(),
    failedExitAttemptsTotal: state.failedExitAttemptsTotal + 1,
  })
  return { locked: false, remainingMs: 0 }
}

function clearExitThrottle(state: StrictLockPersisted): StrictLockPersisted {
  return {
    ...state,
    exitFails: 0,
    lockedUntil: 0,
    dayKey: todayKey(),
  }
}

/** Successful PIN exit — clears recovery secrets (one-shot code consumed on enable only; PIN exit keeps secrets until break-glass regenerates on next enable). */
export function exitStrictLockViaPin(): StrictExitResult {
  const state = read()
  if (!state.enabled) return { ok: false, reason: 'not-enabled' }
  if (state.lockedUntil > Date.now()) {
    return { ok: false, reason: 'locked-out', remainingMs: state.lockedUntil - Date.now() }
  }
  write({
    ...clearExitThrottle(state),
    enabled: false,
    enabledAt: null,
    secrets: null,
    exitedCount: state.exitedCount + 1,
  })
  return { ok: true, via: 'pin' }
}

/**
 * Break-glass exit with recovery code. Works even during PIN lockout
 * (after the UI delay). Consumes the recovery hash.
 */
export async function exitStrictLockViaBreakGlass(code: string): Promise<StrictExitResult> {
  const state = read()
  if (!state.enabled) return { ok: false, reason: 'not-enabled' }
  if (!state.secrets) return { ok: false, reason: 'no-secrets' }
  const ok = await verifyRecoveryCode(code, state.secrets)
  if (!ok) {
    write({
      ...state,
      failedExitAttemptsTotal: state.failedExitAttemptsTotal + 1,
    })
    return { ok: false, reason: 'bad-code' }
  }
  write({
    ...clearExitThrottle(state),
    enabled: false,
    enabledAt: null,
    secrets: null,
    exitedCount: state.exitedCount + 1,
    breakGlassExitsTotal: state.breakGlassExitsTotal + 1,
  })
  return { ok: true, via: 'break-glass' }
}

/** Test helper — wipe persisted strict-lock state. */
export function resetStrictLockStateForTests() {
  try {
    localStorage.removeItem(STATE_KEY)
  } catch {
    /* ignore */
  }
}

export const STRICT_LOCK_GUARD = {
  MAX_EXIT_ATTEMPTS,
  LOCK_STEPS_MS,
  STATE_KEY,
  BREAK_GLASS_DELAY_MS,
  STRICT_EXIT_LONG_PRESS_MS,
}

/** Extra entropy helper re-export for tests that need a salt without PIN hashing. */
export { randomSaltHex }
