/**
 * Shared sanitize for anything that leaves the device as a share/backup file.
 * Matches SECURITY.md: usage counts OK, no message / usage-label text; no precise GPS.
 */

import type { AacLibrary } from '../data/aacPresets'
import type { AacUsageEvent } from '../data/aacUsage'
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
  return clone
}
