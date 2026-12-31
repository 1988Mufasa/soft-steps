/**
 * Partner modeling log — last ~5 adult models for local coaching replay.
 * COPPA-safe: device localStorage only, never uploaded.
 */
import { secureStorage } from '../security/secureStorage'

export type AacPartnerModelEntry = {
  id: string
  at: number
  /** Spoken / tapped labels in order */
  labels: string[]
  /** Optional button ids when known */
  buttonIds: string[]
  profileId: string
}

export type AacPartnerModelLogState = {
  entries: AacPartnerModelEntry[]
}

const STORAGE_KEY = 'soft-steps-partner-model-log'
export const PARTNER_MODEL_LOG_MAX = 5

function empty(): AacPartnerModelLogState {
  return { entries: [] }
}

function keepPartnerModelEntry(
  entry: AacPartnerModelEntry | undefined,
): entry is AacPartnerModelEntry {
  if (!entry || typeof entry !== 'object') return false
  if (!entry.id) return false
  // Caregiver backups may redact labels to []; keep ids / button ids for restore.
  return Array.isArray(entry.labels) || Array.isArray(entry.buttonIds)
}

export function loadPartnerModelLog(profileId: string): AacPartnerModelLogState {
  try {
    const raw = secureStorage.getItem(STORAGE_KEY)
    if (!raw) return empty()
    const map = JSON.parse(raw) as Record<string, AacPartnerModelLogState>
    const state = map[profileId]
    if (!state || !Array.isArray(state.entries)) return empty()
    return {
      entries: state.entries
        .filter(keepPartnerModelEntry)
        .map((e) => ({
          ...e,
          labels: Array.isArray(e.labels) ? e.labels : [],
          buttonIds: Array.isArray(e.buttonIds) ? e.buttonIds : [],
        }))
        .slice(0, PARTNER_MODEL_LOG_MAX),
    }
  } catch {
    return empty()
  }
}

function saveMap(map: Record<string, AacPartnerModelLogState>) {
  try {
    secureStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota / private mode */
  }
}

function readMap(): Record<string, AacPartnerModelLogState> {
  try {
    const raw = secureStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const map = JSON.parse(raw) as Record<string, AacPartnerModelLogState>
    return map && typeof map === 'object' ? map : {}
  } catch {
    return {}
  }
}

/** Append a completed partner model sequence (newest first). */
export function appendPartnerModel(
  profileId: string,
  labels: string[],
  buttonIds: string[] = [],
): AacPartnerModelLogState {
  const cleaned = labels.map((l) => String(l || '').trim()).filter(Boolean).slice(0, 16)
  if (!cleaned.length) return loadPartnerModelLog(profileId)
  const entry: AacPartnerModelEntry = {
    id: `pm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    at: Date.now(),
    labels: cleaned,
    buttonIds: buttonIds.slice(0, cleaned.length),
    profileId,
  }
  const map = readMap()
  const prev = map[profileId]?.entries ?? []
  const next: AacPartnerModelLogState = {
    entries: [entry, ...prev].slice(0, PARTNER_MODEL_LOG_MAX),
  }
  map[profileId] = next
  saveMap(map)
  return next
}

export function clearPartnerModelLog(profileId: string): AacPartnerModelLogState {
  const map = readMap()
  map[profileId] = empty()
  saveMap(map)
  return empty()
}

/** Full map for encrypted device backup / restore. */
export function loadAllPartnerModelLogs(): Record<string, AacPartnerModelLogState> {
  return readMap()
}

export function saveAllPartnerModelLogs(map: Record<string, AacPartnerModelLogState>) {
  const cleaned: Record<string, AacPartnerModelLogState> = {}
  for (const [id, state] of Object.entries(map || {})) {
    if (!state || typeof state !== 'object') continue
    cleaned[id] = {
      entries: Array.isArray(state.entries)
        ? state.entries
            .filter(keepPartnerModelEntry)
            .map((e) => ({
              ...e,
              labels: Array.isArray(e.labels) ? e.labels : [],
              buttonIds: Array.isArray(e.buttonIds) ? e.buttonIds : [],
            }))
            .slice(0, PARTNER_MODEL_LOG_MAX)
        : [],
    }
  }
  saveMap(cleaned)
}
