/**
 * Local-only AAC progress per child profile — no cloud, no accounts.
 * Tracks level, mastered words/phrases, sessions, and streaks.
 */

import { secureStorage } from '../security/secureStorage'
import type { AgeBand, AgeSetting } from './ageBands'
import { isAdultAgeSetting, normalizeAgeSetting } from './ageBands'

/** Progress “level” for child bands; adults keep a stable child-band placeholder. */
function progressLevelFrom(age: AgeSetting | AgeBand | string | undefined | null): AgeBand {
  const setting = normalizeAgeSetting(age)
  if (isAdultAgeSetting(setting)) return '5-6'
  return setting as AgeBand
}

export type AacMasteredWord = {
  id: string
  label: string
  taps: number
  firstAt: number
  lastAt: number
}

export type AacSessionSummary = {
  id: string
  startedAt: number
  endedAt: number
  taps: number
  uniqueWords: number
  spokeSentences: number
}

export type AacProgressState = {
  profileId: string
  /** Age / level band for this child (may mirror settings; progress owns streak context). */
  level: AgeBand
  masteredWords: Record<string, AacMasteredWord>
  masteredPhrases: Record<string, AacMasteredWord>
  sessions: AacSessionSummary[]
  /** Consecutive local calendar days with at least one child tap */
  streakDays: number
  bestStreakDays: number
  lastActiveDayKey: string | null
  totalTaps: number
  totalSpeakPresses: number
  encouragementSeenAt: number | null
}

const STORAGE_KEY = 'soft-steps-aac-progress-by-profile'
const MAX_SESSIONS = 60
/** Word counts as “mastered” after this many child taps. */
export const MASTER_TAP_THRESHOLD = 5
/** Phrase mastery after this many Speak presses that included the phrase. */
export const MASTER_PHRASE_THRESHOLD = 3

export function emptyAacProgress(
  profileId: string,
  level: AgeBand | AgeSetting = '5-6',
): AacProgressState {
  return {
    profileId,
    level: progressLevelFrom(level),
    masteredWords: {},
    masteredPhrases: {},
    sessions: [],
    streakDays: 0,
    bestStreakDays: 0,
    lastActiveDayKey: null,
    totalTaps: 0,
    totalSpeakPresses: 0,
    encouragementSeenAt: null,
  }
}

function dayKey(ts = Date.now()): string {
  const d = new Date(ts)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function yesterdayKey(fromKey: string): string {
  const [y, m, d] = fromKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() - 1)
  return dayKey(dt.getTime())
}

function loadMap(): Record<string, AacProgressState> {
  try {
    const raw = secureStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, AacProgressState>
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed
  } catch {
    return {}
  }
}

function saveMap(map: Record<string, AacProgressState>) {
  try {
    secureStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota / private mode */
  }
}

export function loadAacProgress(
  profileId: string,
  level?: AgeBand | AgeSetting,
): AacProgressState {
  const map = loadMap()
  const existing = map[profileId]
  if (!existing) return emptyAacProgress(profileId, level)
  return {
    ...emptyAacProgress(profileId, level ?? existing.level),
    ...existing,
    profileId,
    level: progressLevelFrom(level ?? existing.level),
    masteredWords: existing.masteredWords ?? {},
    masteredPhrases: existing.masteredPhrases ?? {},
    sessions: Array.isArray(existing.sessions) ? existing.sessions : [],
  }
}

export function saveAacProgress(progress: AacProgressState) {
  const map = loadMap()
  map[progress.profileId] = progress
  saveMap(map)
}

export function loadAllAacProgress(): Record<string, AacProgressState> {
  return loadMap()
}

export function saveAllAacProgress(map: Record<string, AacProgressState>) {
  saveMap(map)
}

function bumpStreak(progress: AacProgressState, at: number): AacProgressState {
  const today = dayKey(at)
  if (progress.lastActiveDayKey === today) return progress
  let streak = 1
  if (progress.lastActiveDayKey && progress.lastActiveDayKey === yesterdayKey(today)) {
    streak = progress.streakDays + 1
  }
  return {
    ...progress,
    streakDays: streak,
    bestStreakDays: Math.max(progress.bestStreakDays, streak),
    lastActiveDayKey: today,
  }
}

export function recordChildWordTap(
  progress: AacProgressState,
  opts: { buttonId: string; label: string; at?: number },
): AacProgressState {
  const at = opts.at ?? Date.now()
  let next = bumpStreak(progress, at)
  const prev = next.masteredWords[opts.buttonId]
  const taps = (prev?.taps ?? 0) + 1
  next = {
    ...next,
    totalTaps: next.totalTaps + 1,
    masteredWords: {
      ...next.masteredWords,
      [opts.buttonId]: {
        id: opts.buttonId,
        label: opts.label.slice(0, 48),
        taps,
        firstAt: prev?.firstAt ?? at,
        lastAt: at,
      },
    },
  }
  return next
}

export function recordSpeakPress(
  progress: AacProgressState,
  opts: {
    phraseKey: string
    phraseLabel: string
    at?: number
  },
): AacProgressState {
  const at = opts.at ?? Date.now()
  let next = bumpStreak(progress, at)
  const prev = next.masteredPhrases[opts.phraseKey]
  const taps = (prev?.taps ?? 0) + 1
  next = {
    ...next,
    totalSpeakPresses: next.totalSpeakPresses + 1,
    masteredPhrases: {
      ...next.masteredPhrases,
      [opts.phraseKey]: {
        id: opts.phraseKey,
        label: opts.phraseLabel.slice(0, 80),
        taps,
        firstAt: prev?.firstAt ?? at,
        lastAt: at,
      },
    },
  }
  return next
}

export function startAacSession(progress: AacProgressState, at = Date.now()): {
  progress: AacProgressState
  sessionId: string
} {
  const sessionId = `s-${at.toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  return { progress, sessionId }
}

export function endAacSession(
  progress: AacProgressState,
  session: {
    id: string
    startedAt: number
    taps: number
    uniqueWords: number
    spokeSentences: number
    endedAt?: number
  },
): AacProgressState {
  const endedAt = session.endedAt ?? Date.now()
  const summary: AacSessionSummary = {
    id: session.id,
    startedAt: session.startedAt,
    endedAt,
    taps: session.taps,
    uniqueWords: session.uniqueWords,
    spokeSentences: session.spokeSentences,
  }
  return {
    ...progress,
    sessions: [summary, ...progress.sessions].slice(0, MAX_SESSIONS),
  }
}

export function setAacProgressLevel(
  progress: AacProgressState,
  level: AgeBand | AgeSetting,
): AacProgressState {
  return { ...progress, level: progressLevelFrom(level) }
}

export function masteredWordList(progress: AacProgressState): AacMasteredWord[] {
  return Object.values(progress.masteredWords)
    .filter((w) => w.taps >= MASTER_TAP_THRESHOLD)
    .sort((a, b) => b.taps - a.taps)
}

export function masteredPhraseList(progress: AacProgressState): AacMasteredWord[] {
  return Object.values(progress.masteredPhrases)
    .filter((w) => w.taps >= MASTER_PHRASE_THRESHOLD)
    .sort((a, b) => b.taps - a.taps)
}

export function encouragementLine(progress: AacProgressState): string {
  const words = masteredWordList(progress).length
  const phrases = masteredPhraseList(progress).length
  if (progress.streakDays >= 3) {
    return `Nice streak — ${progress.streakDays} days of talking!`
  }
  if (phrases >= 3) return `You built ${phrases} phrases. Keep going!`
  if (words >= 5) return `Wow — ${words} words you’re using!`
  if (progress.totalTaps >= 10) return 'You’re practicing. Every tap helps.'
  return 'You’re doing great. Tap words to talk!'
}
