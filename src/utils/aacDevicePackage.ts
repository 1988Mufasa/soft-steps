/**
 * Unencrypted board + progress package (includes word mastery). New exports omit message history and spoken phrases; older files that carry it still import.
 * Plain JSON download/share — no cloud accounts. Grown-up gated in UI.
 * Parse never writes side stores; apply runs only after caregiver confirm.
 */

import { mergeAacLibrary, type AacLibrary } from '../data/aacPresets'
import {
  loadAllAacProgress,
  saveAllAacProgress,
  type AacProgressState,
} from '../data/aacProgress'
import {
  loadAllMessageHistory,
  saveAllMessageHistory,
  type AacMessageHistoryState,
} from '../data/aacMessageHistory'
import {
  keepLocalSpokenPhrases,
  redactSpokenPhrasesForExport,
  sanitizeAacLibraryForExport,
} from './aacExportSanitize'
import { downloadText } from './backup'
import {
  AAC_BOARD_IMPORT_MAX_CHARS,
  importTextExceedsCap,
  sanitizeMessageHistoryByProfile,
  sanitizeProgressByProfile,
  validateAacLibraryImport,
} from './aacImportValidate'

export const AAC_DEVICE_PACKAGE_KIND = 'soft-steps-aac-device' as const

export type SoftStepsAacDevicePackage = {
  kind: typeof AAC_DEVICE_PACKAGE_KIND
  version: 1
  exportedAt: string
  library: AacLibrary
  /** Progress keyed by child profile id */
  progressByProfile: Record<string, AacProgressState>
  /** Partner-facing utterance history by profile (optional) */
  messageHistoryByProfile?: Record<string, AacMessageHistoryState>
}

export type ParsedAacImport = {
  library: AacLibrary
  /** True when the file is a device package that can restore progress after confirm. */
  hasProgress: boolean
  devicePackage: SoftStepsAacDevicePackage | null
}

export function buildDevicePackage(library: AacLibrary): SoftStepsAacDevicePackage {
  return {
    kind: AAC_DEVICE_PACKAGE_KIND,
    version: 1,
    exportedAt: new Date().toISOString(),
    // Sanitize board: no usage-log labels / no precise GPS. Omit message history text.
    library: sanitizeAacLibraryForExport(library),
    progressByProfile: redactSpokenPhrasesForExport(loadAllAacProgress()),
  }
}

export function downloadDevicePackage(library: AacLibrary) {
  const payload = buildDevicePackage(library)
  const stamp = new Date().toISOString().slice(0, 10)
  downloadText(
    `soft-steps-aac-device-${stamp}.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
  )
}

export function parseDevicePackage(raw: unknown): SoftStepsAacDevicePackage | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Partial<SoftStepsAacDevicePackage>
  if (obj.kind !== AAC_DEVICE_PACKAGE_KIND || obj.version !== 1 || !obj.library) return null
  if (!validateAacLibraryImport(obj.library)) return null
  return {
    kind: AAC_DEVICE_PACKAGE_KIND,
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    library: mergeAacLibrary(obj.library),
    progressByProfile: sanitizeProgressByProfile(obj.progressByProfile),
    messageHistoryByProfile: sanitizeMessageHistoryByProfile(obj.messageHistoryByProfile),
  }
}

/** Apply imported package locally. Call only after caregiver confirm. */
export function applyDevicePackage(file: SoftStepsAacDevicePackage): AacLibrary {
  if (file.progressByProfile && Object.keys(file.progressByProfile).length) {
    const current = loadAllAacProgress()
    saveAllAacProgress({
      ...current,
      ...keepLocalSpokenPhrases(file.progressByProfile, current),
    })
  }
  if (file.messageHistoryByProfile && Object.keys(file.messageHistoryByProfile).length) {
    const current = loadAllMessageHistory()
    saveAllMessageHistory({ ...current, ...file.messageHistoryByProfile })
  }
  return mergeAacLibrary(file.library)
}

/** Accept device package or legacy board-only JSON (`soft-steps-aac-board`). Does not write. */
export function parseFlexibleAacImport(raw: string): ParsedAacImport | null {
  try {
    if (importTextExceedsCap(raw, AAC_BOARD_IMPORT_MAX_CHARS)) return null
    const data = JSON.parse(raw) as unknown
    const device = parseDevicePackage(data)
    if (device) {
      return {
        library: device.library,
        hasProgress: Object.keys(device.progressByProfile).length > 0,
        devicePackage: device,
      }
    }
    // Legacy board-only export
    if (data && typeof data === 'object') {
      const obj = data as { kind?: string; library?: AacLibrary; prefs?: unknown; buttons?: unknown }
      if (obj.kind === 'soft-steps-aac-board' && obj.library) {
        if (!validateAacLibraryImport(obj.library)) return null
        return {
          library: mergeAacLibrary(obj.library),
          hasProgress: false,
          devicePackage: null,
        }
      }
      // Raw library JSON (Admin old export)
      if (validateAacLibraryImport(obj)) {
        return {
          library: mergeAacLibrary(obj as AacLibrary),
          hasProgress: false,
          devicePackage: null,
        }
      }
    }
  } catch {
    return null
  }
  return null
}

/** Write progress / history (when present) and return the library. Call after confirm. */
export function applyFlexibleAacImport(parsed: ParsedAacImport): AacLibrary {
  if (parsed.devicePackage) return applyDevicePackage(parsed.devicePackage)
  return parsed.library
}
