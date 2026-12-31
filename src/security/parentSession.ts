/**
 * Grown-up unlock session — short-lived, idle-expiring, sessionStorage only.
 * Not a server credential; stops casual reuse of /parent/* after unlock.
 *
 * Levels:
 * - `talk` — math gate on Talk (Edit Mode, Tuning, Snap…). Does NOT unlock
 *   Parent Dashboard / usage log / backup UI.
 * - `full` — PIN verified (ParentGate / LockedGate). Required for /parent/dashboard.
 */

const KEY = 'soft-steps-parent-session'
/** Absolute max lifetime after unlock */
export const PARENT_SESSION_MAX_MS = 15 * 60_000
/** Idle timeout — no touch → lock again */
export const PARENT_SESSION_IDLE_MS = 5 * 60_000

export type ParentSessionLevel = 'talk' | 'full'

export type ParentSession = {
  /** Random opaque token (presence + timestamps matter) */
  token: string
  createdAt: number
  lastActiveAt: number
  /** talk = math only; full = PIN. Missing → treat as talk (safe default). */
  level?: ParentSessionLevel
}

function randomToken() {
  const buf = new Uint8Array(24)
  crypto.getRandomValues(buf)
  return [...buf].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function read(): ParentSession | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ParentSession
    if (!parsed?.token || !parsed.createdAt || !parsed.lastActiveAt) return null
    return parsed
  } catch {
    return null
  }
}

function write(session: ParentSession) {
  sessionStorage.setItem(KEY, JSON.stringify(session))
}

function sessionStillValid(session: ParentSession): boolean {
  const now = Date.now()
  if (now - session.createdAt > PARENT_SESSION_MAX_MS) return false
  if (now - session.lastActiveAt > PARENT_SESSION_IDLE_MS) return false
  return true
}

export function clearParentSession() {
  const had = read() !== null
  try {
    sessionStorage.removeItem(KEY)
    // Legacy flag used before timed sessions
    sessionStorage.removeItem('soft-steps-parent-ok')
  } catch {
    /* ignore */
  }
  if (had) notifyParentSession()
}

/** PIN-verified grown-up session (Parent Dashboard, LockedGate). */
export function openParentSession(): ParentSession {
  return openParentSessionWithLevel('full')
}

/** Math-gate session for Talk tools only — never unlocks /parent/dashboard. */
export function openTalkCaregiverSession(): ParentSession {
  return openParentSessionWithLevel('talk')
}

export function openParentSessionWithLevel(level: ParentSessionLevel): ParentSession {
  const now = Date.now()
  const existing = read()
  // Upgrading talk → full keeps the same idle window starting now.
  if (existing && sessionStillValid(existing) && existing.level === 'full' && level === 'talk') {
    // Already have full access; keep full.
    write({ ...existing, lastActiveAt: now })
    return { ...existing, lastActiveAt: now }
  }
  const session: ParentSession = {
    token: randomToken(),
    createdAt: now,
    lastActiveAt: now,
    level,
  }
  write(session)
  notifyParentSession()
  return session
}

/** Talk math / Edit Mode / Tuning — either talk or full level. */
export function isParentSessionValid(): boolean {
  const session = read()
  if (!session) return false
  if (!sessionStillValid(session)) {
    clearParentSession()
    return false
  }
  return true
}

/** Parent Dashboard / usage log — PIN (full) only. Legacy sessions without level are talk-safe. */
export function isFullParentSessionValid(): boolean {
  const session = read()
  if (!session) return false
  if (!sessionStillValid(session)) {
    clearParentSession()
    return false
  }
  return session.level === 'full'
}

/** Refresh idle clock while grown-up pages are in use. */
export function touchParentSession(): boolean {
  if (!isParentSessionValid()) return false
  const session = read()
  if (!session) return false
  write({ ...session, lastActiveAt: Date.now() })
  return true
}

export function parentSessionRemainingMs(): number {
  const session = read()
  if (!session) return 0
  const now = Date.now()
  const absLeft = PARENT_SESSION_MAX_MS - (now - session.createdAt)
  const idleLeft = PARENT_SESSION_IDLE_MS - (now - session.lastActiveAt)
  return Math.max(0, Math.min(absLeft, idleLeft))
}

const sessionListeners = new Set<() => void>()

/** Notified whenever the grown-up session opens or is cleared. */
export function subscribeParentSession(fn: () => void): () => void {
  sessionListeners.add(fn)
  return () => {
    sessionListeners.delete(fn)
  }
}

function notifyParentSession() {
  if (!sessionListeners.size) return
  // Deferred: expiry can be detected during a React render.
  queueMicrotask(() => {
    for (const fn of sessionListeners) fn()
  })
}
