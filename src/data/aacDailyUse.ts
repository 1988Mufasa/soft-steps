/**
 * Caregiver-gated daily use tracker — device-local only.
 * Counts per local calendar day, tagged by active profile:
 *  (1) app sessions / opens
 *  (2) spoken sentences (message-bar Speak with content)
 *  (3) active foreground time (ms)
 *
 * No sentence text, no network, no analytics upload.
 *
 * Session + idle rule:
 * - A new session starts when Soft Steps becomes visible/foreground after at
 *   least SESSION_IDLE_MS of being hidden/backgrounded, or on cold start.
 * - Active time accumulates only while visible. It pauses on background,
 *   document hidden, or when idle ≥ SESSION_IDLE_MS without input (same
 *   threshold as sessions). Crossing midnight rolls remaining active time
 *   onto the new local calendar day.
 */

import type { AgeSetting } from './ageBands'
import { normalizeAgeSetting } from './ageBands'

/** Idle gap before a new foreground counts as another session / active time pauses (15 minutes). */
export const SESSION_IDLE_MS = 15 * 60 * 1000

/** Keep this many local calendar days of counts (rolling window). */
export const DAILY_USE_RETENTION_DAYS = 30

const STORAGE_KEY = 'soft-steps-aac-daily-use-v1'

export type AacDailyUseDay = {
  /** Local calendar day YYYY-MM-DD */
  dayKey: string
  /** App opens / foreground sessions after idle */
  sessions: number
  /** Speak presses that sent a non-empty message bar */
  sentences: number
  /** Active foreground milliseconds (paused when hidden/idle) */
  activeMs: number
}

export type AacDailyUseProfile = {
  profileId: string
  /** Snapshot of age setting when last written (child band or adult). */
  ageSetting: AgeSetting
  days: AacDailyUseDay[]
  /** Epoch ms of last session-counted foreground */
  lastSessionAt: number | null
  /** Epoch ms when app last went to background/hidden */
  lastHiddenAt: number | null
  /**
   * Start of the current active-time segment (visible + not idle).
   * Null when paused (hidden or idle).
   */
  activeSegmentStartedAt: number | null
}

export type AacDailyUseState = {
  version: 1
  byProfile: Record<string, AacDailyUseProfile>
}

export function localDayKey(ts = Date.now()): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Shift a YYYY-MM-DD local calendar day by whole days.
 * Prefer this over `now - N * 86400000` so DST transitions cannot skip or
 * duplicate days in usage windows / retention pruning.
 */
export function addLocalDays(dayKey: string, deltaDays: number): string {
  const parts = dayKey.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dayKey
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays)
  return localDayKey(dt.getTime())
}

function emptyDay(dayKey: string): AacDailyUseDay {
  return { dayKey, sessions: 0, sentences: 0, activeMs: 0 }
}

function emptyProfile(profileId: string, ageSetting: AgeSetting = '5-6'): AacDailyUseProfile {
  return {
    profileId,
    ageSetting: normalizeAgeSetting(ageSetting),
    days: [],
    lastSessionAt: null,
    lastHiddenAt: null,
    activeSegmentStartedAt: null,
  }
}

export function emptyDailyUseState(): AacDailyUseState {
  return { version: 1, byProfile: {} }
}

function pruneDays(days: AacDailyUseDay[], now = Date.now()): AacDailyUseDay[] {
  const cutoff = addLocalDays(localDayKey(now), -DAILY_USE_RETENTION_DAYS)
  return days
    .filter((d) => d.dayKey >= cutoff)
    .sort((a, b) => a.dayKey.localeCompare(b.dayKey))
}

function normalizeDay(d: Partial<AacDailyUseDay> & { dayKey: string }): AacDailyUseDay {
  return {
    dayKey: d.dayKey,
    sessions: typeof d.sessions === 'number' ? Math.max(0, d.sessions) : 0,
    sentences: typeof d.sentences === 'number' ? Math.max(0, d.sentences) : 0,
    activeMs: typeof d.activeMs === 'number' ? Math.max(0, d.activeMs) : 0,
  }
}

function upsertDay(
  days: AacDailyUseDay[],
  dayKey: string,
  patch: Partial<Pick<AacDailyUseDay, 'sessions' | 'sentences' | 'activeMs'>>,
): AacDailyUseDay[] {
  const next = days.map((d) => ({ ...d }))
  const hit = next.find((d) => d.dayKey === dayKey)
  if (hit) {
    if (typeof patch.sessions === 'number') hit.sessions = Math.max(0, hit.sessions + patch.sessions)
    if (typeof patch.sentences === 'number')
      hit.sentences = Math.max(0, hit.sentences + patch.sentences)
    if (typeof patch.activeMs === 'number') hit.activeMs = Math.max(0, hit.activeMs + patch.activeMs)
    return pruneDays(next)
  }
  next.push({
    ...emptyDay(dayKey),
    sessions: Math.max(0, patch.sessions ?? 0),
    sentences: Math.max(0, patch.sentences ?? 0),
    activeMs: Math.max(0, patch.activeMs ?? 0),
  })
  return pruneDays(next)
}

/**
 * Flush an open active segment into day buckets.
 * Splits across local midnight so each day only gets its own ms.
 */
export function flushActiveSegment(
  profile: AacDailyUseProfile,
  at = Date.now(),
): AacDailyUseProfile {
  const started = profile.activeSegmentStartedAt
  if (started == null || at <= started) {
    return { ...profile, activeSegmentStartedAt: null }
  }

  let days = [...profile.days]
  let cursor = started
  while (cursor < at) {
    const dayStartKey = localDayKey(cursor)
    // Next local midnight after cursor
    const parts = dayStartKey.split('-').map(Number)
    const nextMidnight = new Date(parts[0], parts[1] - 1, parts[2] + 1).getTime()
    const end = Math.min(at, nextMidnight)
    const delta = end - cursor
    if (delta > 0) {
      days = upsertDay(days, dayStartKey, { activeMs: delta })
    }
    cursor = end
  }
  return {
    ...profile,
    days: pruneDays(days, at),
    activeSegmentStartedAt: null,
  }
}

export function loadDailyUseState(): AacDailyUseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyDailyUseState()
    const parsed = JSON.parse(raw) as Partial<AacDailyUseState>
    if (!parsed || typeof parsed !== 'object') return emptyDailyUseState()
    const byProfile: Record<string, AacDailyUseProfile> = {}
    const src = parsed.byProfile && typeof parsed.byProfile === 'object' ? parsed.byProfile : {}
    for (const [id, p] of Object.entries(src)) {
      if (!p || typeof p !== 'object') continue
      byProfile[id] = {
        profileId: typeof p.profileId === 'string' ? p.profileId : id,
        ageSetting: normalizeAgeSetting(p.ageSetting),
        days: Array.isArray(p.days)
          ? pruneDays(
              p.days
                .filter((d) => d && typeof d.dayKey === 'string')
                .map((d) => normalizeDay(d as AacDailyUseDay)),
            )
          : [],
        lastSessionAt: typeof p.lastSessionAt === 'number' ? p.lastSessionAt : null,
        lastHiddenAt: typeof p.lastHiddenAt === 'number' ? p.lastHiddenAt : null,
        activeSegmentStartedAt:
          typeof p.activeSegmentStartedAt === 'number' ? p.activeSegmentStartedAt : null,
      }
    }
    return { version: 1, byProfile }
  } catch {
    return emptyDailyUseState()
  }
}

export function saveDailyUseState(state: AacDailyUseState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* quota / private mode */
  }
}

export function getProfileDailyUse(
  state: AacDailyUseState,
  profileId: string,
  ageSetting?: AgeSetting,
): AacDailyUseProfile {
  const existing = state.byProfile[profileId]
  if (!existing) return emptyProfile(profileId, ageSetting)
  return {
    ...existing,
    ageSetting: normalizeAgeSetting(ageSetting ?? existing.ageSetting),
    days: pruneDays(existing.days),
  }
}

function putProfile(state: AacDailyUseState, profile: AacDailyUseProfile): AacDailyUseState {
  return {
    ...state,
    byProfile: { ...state.byProfile, [profile.profileId]: profile },
  }
}

/**
 * Call when the app becomes visible / foreground.
 * Counts a session if cold start or idle ≥ SESSION_IDLE_MS since last hidden.
 * Starts an active-time segment.
 */
export function recordAppSession(
  state: AacDailyUseState,
  opts: { profileId: string; ageSetting: AgeSetting; at?: number },
): AacDailyUseState {
  const at = opts.at ?? Date.now()
  const dayKey = localDayKey(at)
  let prev = getProfileDailyUse(state, opts.profileId, opts.ageSetting)
  // Flush any dangling segment (e.g. midnight crossed while visible)
  prev = flushActiveSegment(prev, at)

  const hiddenAt = prev.lastHiddenAt
  const shouldCount =
    prev.lastSessionAt == null ||
    (hiddenAt != null && at - hiddenAt >= SESSION_IDLE_MS) ||
    (hiddenAt == null && prev.lastSessionAt != null && at - prev.lastSessionAt >= SESSION_IDLE_MS)

  let days = prev.days
  let lastSessionAt = prev.lastSessionAt
  if (shouldCount) {
    days = upsertDay(days, dayKey, { sessions: 1 })
    lastSessionAt = at
  }

  return putProfile(state, {
    ...prev,
    ageSetting: normalizeAgeSetting(opts.ageSetting),
    days,
    lastSessionAt,
    lastHiddenAt: null,
    activeSegmentStartedAt: at,
  })
}

/** Call when document becomes hidden / app backgrounds — pause active time. */
export function recordAppHidden(
  state: AacDailyUseState,
  opts: { profileId: string; ageSetting: AgeSetting; at?: number },
): AacDailyUseState {
  const at = opts.at ?? Date.now()
  let prev = getProfileDailyUse(state, opts.profileId, opts.ageSetting)
  prev = flushActiveSegment(prev, at)
  return putProfile(state, {
    ...prev,
    ageSetting: normalizeAgeSetting(opts.ageSetting),
    lastHiddenAt: at,
    activeSegmentStartedAt: null,
  })
}

/**
 * Pause active time after idle ≥ SESSION_IDLE_MS with no user input.
 * Call from a visibility/idle tick while still foregrounded.
 */
export function recordIdlePause(
  state: AacDailyUseState,
  opts: { profileId: string; ageSetting: AgeSetting; at?: number },
): AacDailyUseState {
  const at = opts.at ?? Date.now()
  let prev = getProfileDailyUse(state, opts.profileId, opts.ageSetting)
  if (prev.activeSegmentStartedAt == null) return state
  prev = flushActiveSegment(prev, at)
  return putProfile(state, {
    ...prev,
    ageSetting: normalizeAgeSetting(opts.ageSetting),
    activeSegmentStartedAt: null,
  })
}

/**
 * User input while visible — resume active segment if it was idle-paused
 * (does not count a new session unless recordAppSession already did).
 */
export function recordUserActivity(
  state: AacDailyUseState,
  opts: { profileId: string; ageSetting: AgeSetting; at?: number; visible?: boolean },
): AacDailyUseState {
  const at = opts.at ?? Date.now()
  const visible = opts.visible !== false
  if (!visible) return state
  let prev = getProfileDailyUse(state, opts.profileId, opts.ageSetting)
  if (prev.activeSegmentStartedAt != null) return state
  // Resume without incrementing sessions
  prev = flushActiveSegment(prev, at)
  return putProfile(state, {
    ...prev,
    ageSetting: normalizeAgeSetting(opts.ageSetting),
    lastHiddenAt: null,
    activeSegmentStartedAt: at,
  })
}

/**
 * Flush open active time without pausing (e.g. periodic persist / midnight tick).
 * Keeps the segment open starting at `at` if it was active.
 */
export function checkpointActiveTime(
  state: AacDailyUseState,
  opts: { profileId: string; ageSetting: AgeSetting; at?: number },
): AacDailyUseState {
  const at = opts.at ?? Date.now()
  let prev = getProfileDailyUse(state, opts.profileId, opts.ageSetting)
  const wasActive = prev.activeSegmentStartedAt != null
  prev = flushActiveSegment(prev, at)
  return putProfile(state, {
    ...prev,
    ageSetting: normalizeAgeSetting(opts.ageSetting),
    activeSegmentStartedAt: wasActive ? at : null,
  })
}

/**
 * Count one spoken sentence when the message bar Speak succeeds with content.
 * Does not store utterance text.
 */
export function recordSpokenSentence(
  state: AacDailyUseState,
  opts: { profileId: string; ageSetting: AgeSetting; at?: number },
): AacDailyUseState {
  const at = opts.at ?? Date.now()
  const dayKey = localDayKey(at)
  const prev = getProfileDailyUse(state, opts.profileId, opts.ageSetting)
  return putProfile(state, {
    ...prev,
    ageSetting: normalizeAgeSetting(opts.ageSetting),
    days: upsertDay(prev.days, dayKey, { sentences: 1 }),
  })
}

/** Clear all daily-use history for one profile (caregiver gated). */
export function clearProfileDailyUse(
  state: AacDailyUseState,
  profileId: string,
): AacDailyUseState {
  const next = { ...state.byProfile }
  delete next[profileId]
  return { version: 1, byProfile: next }
}

/** Clear every profile’s daily-use history. */
export function clearAllDailyUse(): AacDailyUseState {
  return emptyDailyUseState()
}

/** Last N local calendar days (inclusive of today), oldest → newest, zero-filled. */
export function daysWindow(
  profile: AacDailyUseProfile,
  days = 14,
  now = Date.now(),
): AacDailyUseDay[] {
  const n = Math.min(DAILY_USE_RETENTION_DAYS, Math.max(1, days))
  const map = new Map(profile.days.map((d) => [d.dayKey, d]))
  const today = localDayKey(now)
  const out: AacDailyUseDay[] = []
  for (let i = n - 1; i >= 0; i -= 1) {
    const key = addLocalDays(today, -i)
    const hit = map.get(key)
    out.push({
      dayKey: key,
      sessions: hit?.sessions ?? 0,
      sentences: hit?.sentences ?? 0,
      activeMs: hit?.activeMs ?? 0,
    })
  }
  return out
}

/** Format active ms as "12m" / "1h 12m" / "0m". */
export function formatActiveDuration(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60_000))
  if (totalMin < 60) return `${totalMin}m`
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

export function mergeDailyUseForBackup(
  current: AacDailyUseState,
  incoming: AacDailyUseState | null | undefined,
): AacDailyUseState {
  if (!incoming?.byProfile) return current
  const byProfile = { ...current.byProfile }
  for (const [id, p] of Object.entries(incoming.byProfile)) {
    if (!p) continue
    const existing = byProfile[id]
    if (!existing) {
      byProfile[id] = {
        ...emptyProfile(id, p.ageSetting),
        ...p,
        days: pruneDays(
          Array.isArray(p.days) ? p.days.map((d) => normalizeDay(d)) : [],
        ),
        activeSegmentStartedAt: null,
      }
      continue
    }
    const dayMap = new Map(existing.days.map((d) => [d.dayKey, { ...d }]))
    for (const d of p.days ?? []) {
      if (!d?.dayKey) continue
      const prev = dayMap.get(d.dayKey)
      dayMap.set(d.dayKey, {
        dayKey: d.dayKey,
        sessions: Math.max(prev?.sessions ?? 0, d.sessions ?? 0),
        sentences: Math.max(prev?.sentences ?? 0, d.sentences ?? 0),
        activeMs: Math.max(prev?.activeMs ?? 0, d.activeMs ?? 0),
      })
    }
    byProfile[id] = {
      ...existing,
      ageSetting: normalizeAgeSetting(p.ageSetting ?? existing.ageSetting),
      days: pruneDays([...dayMap.values()]),
      lastSessionAt: Math.max(existing.lastSessionAt ?? 0, p.lastSessionAt ?? 0) || null,
      lastHiddenAt: p.lastHiddenAt ?? existing.lastHiddenAt,
      activeSegmentStartedAt: null,
    }
  }
  return { version: 1, byProfile }
}
