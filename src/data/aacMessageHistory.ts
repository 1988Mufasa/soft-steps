/**
 * Local last-utterance history for communication partners.
 * Profile-keyed, on-device only — never uploaded.
 */
import { secureStorage } from '../security/secureStorage'

export type AacMessageHistoryEntry = {
  id: string
  at: number
  text: string
  /** Button ids when spoken from strip (optional) */
  buttonIds?: string[]
}

export type AacMessageHistoryState = {
  profileId: string
  /** When true, Speak does not append (independent of usage analytics pause) */
  paused: boolean
  entries: AacMessageHistoryEntry[]
}

const STORAGE_KEY = 'soft-steps-aac-message-history-by-profile'
export const AAC_MESSAGE_HISTORY_MAX = 40

function loadMap(): Record<string, AacMessageHistoryState> {
  try {
    const raw = secureStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, AacMessageHistoryState>
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed
  } catch {
    return {}
  }
}

function saveMap(map: Record<string, AacMessageHistoryState>) {
  try {
    secureStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota / private mode */
  }
}

export function emptyMessageHistory(profileId: string): AacMessageHistoryState {
  return { profileId, paused: false, entries: [] }
}

export function loadMessageHistory(profileId: string): AacMessageHistoryState {
  const map = loadMap()
  const existing = map[profileId]
  if (!existing) return emptyMessageHistory(profileId)
  return {
    profileId,
    paused: Boolean(existing.paused),
    entries: Array.isArray(existing.entries)
      ? existing.entries
          .filter(
            (entry): entry is AacMessageHistoryEntry =>
              Boolean(entry) &&
              typeof entry.id === 'string' &&
              typeof entry.text === 'string',
          )
          .map((entry) => ({
            id: entry.id.slice(0, 64),
            at: typeof entry.at === 'number' && Number.isFinite(entry.at) ? entry.at : 0,
            text: entry.text.trim().slice(0, 200),
            buttonIds: Array.isArray(entry.buttonIds)
              ? entry.buttonIds.filter((id): id is string => typeof id === 'string').slice(0, 24)
              : undefined,
          }))
          .filter((entry) => entry.text)
          .slice(0, AAC_MESSAGE_HISTORY_MAX)
      : [],
  }
}

export function saveMessageHistory(state: AacMessageHistoryState) {
  const map = loadMap()
  map[state.profileId] = {
    profileId: state.profileId,
    paused: Boolean(state.paused),
    entries: (Array.isArray(state.entries) ? state.entries : [])
      .filter(
        (entry): entry is AacMessageHistoryEntry =>
          Boolean(entry) && typeof entry.id === 'string' && typeof entry.text === 'string',
      )
      .map((entry) => ({
        id: entry.id.slice(0, 64),
        at: typeof entry.at === 'number' && Number.isFinite(entry.at) ? entry.at : 0,
        text: entry.text.trim().slice(0, 200),
        buttonIds: Array.isArray(entry.buttonIds)
          ? entry.buttonIds.filter((id): id is string => typeof id === 'string').slice(0, 24)
          : undefined,
      }))
      .filter((entry) => entry.text)
      .slice(0, AAC_MESSAGE_HISTORY_MAX),
  }
  saveMap(map)
}

export function appendMessageHistory(
  state: AacMessageHistoryState,
  opts: { text: string; buttonIds?: string[]; at?: number },
): AacMessageHistoryState {
  if (state.paused) return state
  const text = opts.text.trim().slice(0, 200)
  if (!text) return state
  const entry: AacMessageHistoryEntry = {
    id: `mh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: opts.at ?? Date.now(),
    text,
    buttonIds: opts.buttonIds?.slice(0, 24),
  }
  return {
    ...state,
    entries: [entry, ...state.entries.filter((e) => e.text !== text)].slice(0, AAC_MESSAGE_HISTORY_MAX),
  }
}

export function clearMessageHistory(state: AacMessageHistoryState): AacMessageHistoryState {
  return { ...state, entries: [] }
}

export function setMessageHistoryPaused(
  state: AacMessageHistoryState,
  paused: boolean,
): AacMessageHistoryState {
  return { ...state, paused }
}

export function loadAllMessageHistory(): Record<string, AacMessageHistoryState> {
  return loadMap()
}

export function saveAllMessageHistory(map: Record<string, AacMessageHistoryState>) {
  saveMap(map)
}

function isPlainHistoryObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function sanitizeHistoryEntry(raw: unknown): AacMessageHistoryEntry | null {
  if (!isPlainHistoryObject(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id) return null
  if (typeof raw.text !== 'string') return null
  const text = raw.text.trim().slice(0, 200)
  if (!text) return null
  const buttonIds = Array.isArray(raw.buttonIds)
    ? raw.buttonIds.filter((id): id is string => typeof id === 'string').slice(0, 24)
    : undefined
  return {
    id: raw.id.slice(0, 64),
    at: typeof raw.at === 'number' && Number.isFinite(raw.at) ? raw.at : 0,
    text,
    buttonIds,
  }
}

/** Coerce restored / imported history so `text` is always a bounded string. */
export function sanitizeMessageHistoryByProfile(
  raw: unknown,
): Record<string, AacMessageHistoryState> | undefined {
  if (raw === undefined) return undefined
  if (!isPlainHistoryObject(raw)) return undefined
  const out: Record<string, AacMessageHistoryState> = {}
  for (const [profileId, value] of Object.entries(raw)) {
    if (typeof profileId !== 'string' || !profileId || profileId.length > 64) continue
    if (!isPlainHistoryObject(value)) continue
    const entries = Array.isArray(value.entries)
      ? value.entries
          .map(sanitizeHistoryEntry)
          .filter((entry): entry is AacMessageHistoryEntry => Boolean(entry))
          .slice(0, AAC_MESSAGE_HISTORY_MAX)
      : []
    out[profileId] = {
      profileId,
      paused: Boolean(value.paused),
      entries,
    }
  }
  return out
}
