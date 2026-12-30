/**
 * Shared sanitize for anything that leaves the device as a share/backup file.
 * Matches SECURITY.md: usage counts OK, no message / usage-label text; no precise GPS.
 */

import type { AacLibrary } from '../data/aacPresets'
import type { AacUsageEvent } from '../data/aacUsage'
import type { SavedCheckIn } from '../data/checkIn'
import type { AacPartnerModelLogState } from '../data/aacPartnerModelLog'
import { stripFavoritePlaceCoords } from '../data/aacFavoritePlaceCoords'

/** Redact SLP usage-log labels for export (keep kind / actor / time / buttonId). */
export function redactUsageLogForExport(log: AacUsageEvent[] | undefined): AacUsageEvent[] {
  if (!Array.isArray(log)) return []
  return log.map((e) => ({
    ...e,
    label: '',
  }))
}

/** Board / device-package / Admin JSON sanitize path. */
export function sanitizeAacLibraryForExport(library: AacLibrary): AacLibrary {
  const clone = structuredClone(library)
  clone.usageLog = redactUsageLogForExport(clone.usageLog)
  clone.favoritePlaces = stripFavoritePlaceCoords(clone.favoritePlaces)
  clone.lastPartnerUtterance = ''
  clone.sessionNotes = Array.isArray(clone.sessionNotes)
    ? clone.sessionNotes.map((note) => ({ ...note, text: '' }))
    : []
  clone.speechMap = Array.isArray(clone.speechMap)
    ? clone.speechMap.map((entry) => ({ ...entry, hear: '', say: '' }))
    : []
  return clone
}

/** Caregiver export: keep check-in ids / feeling fields, drop spoken sentence text. */
export function redactCheckInsForExport(entries: SavedCheckIn[] | undefined): SavedCheckIn[] {
  if (!Array.isArray(entries)) return []
  return entries.map((entry) => ({ ...entry, sentence: '' }))
}

/** Caregiver export: keep partner-model ids / button ids / counts, drop tapped labels. */
export function redactPartnerModelLogsForExport(
  map: Record<string, AacPartnerModelLogState> | undefined,
): Record<string, AacPartnerModelLogState> {
  const out: Record<string, AacPartnerModelLogState> = {}
  for (const [profileId, state] of Object.entries(map || {})) {
    out[profileId] = {
      entries: Array.isArray(state?.entries)
        ? state.entries.map((entry) => ({
            ...entry,
            labels: [],
          }))
        : [],
    }
  }
  return out
}
