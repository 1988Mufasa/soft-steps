/**
 * One-tap clinic↔home package: AAC board library + local progress (+ optional message history).
 * Plain JSON download/share — no cloud accounts. Grown-up gated in UI.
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
import { sanitizeAacLibraryForExport } from './aacExportSanitize'
import { downloadText } from './backup'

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

export function buildDevicePackage(library: AacLibrary): SoftStepsAacDevicePackage {
  return {
    kind: AAC_DEVICE_PACKAGE_KIND,
    version: 1,
    exportedAt: new Date().toISOString(),
    // Sanitize board: no usage-log labels / no precise GPS. Omit message history text.
    library: sanitizeAacLibraryForExport(library),
    progressByProfile: loadAllAacProgress(),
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
  return {
    kind: AAC_DEVICE_PACKAGE_KIND,
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    library: mergeAacLibrary(obj.library),
    progressByProfile:
      obj.progressByProfile && typeof obj.progressByProfile === 'object'
        ? obj.progressByProfile
        : {},
    messageHistoryByProfile:
      obj.messageHistoryByProfile && typeof obj.messageHistoryByProfile === 'object'
        ? obj.messageHistoryByProfile
        : undefined,
  }
}

/** Apply imported package locally. Returns merged library for settings update. */
export function applyDevicePackage(file: SoftStepsAacDevicePackage): AacLibrary {
  if (file.progressByProfile && Object.keys(file.progressByProfile).length) {
    const current = loadAllAacProgress()
    saveAllAacProgress({ ...current, ...file.progressByProfile })
  }
  if (file.messageHistoryByProfile && Object.keys(file.messageHistoryByProfile).length) {
    const current = loadAllMessageHistory()
    saveAllMessageHistory({ ...current, ...file.messageHistoryByProfile })
  }
  return mergeAacLibrary(file.library)
}

/** Accept device package or legacy board-only JSON (`soft-steps-aac-board`). */
export function parseFlexibleAacImport(raw: string): {
  library: AacLibrary
  appliedProgress: boolean
} | null {
  try {
    const data = JSON.parse(raw) as unknown
    const device = parseDevicePackage(data)
    if (device) {
      return { library: applyDevicePackage(device), appliedProgress: true }
    }
    // Legacy board-only export
    if (data && typeof data === 'object') {
      const obj = data as { kind?: string; library?: AacLibrary; prefs?: unknown; buttons?: unknown }
      if (obj.kind === 'soft-steps-aac-board' && obj.library) {
        return { library: mergeAacLibrary(obj.library), appliedProgress: false }
      }
      // Raw library JSON (Admin old export)
      if (obj.buttons && obj.prefs) {
        return { library: mergeAacLibrary(obj as AacLibrary), appliedProgress: false }
      }
    }
  } catch {
    return null
  }
  return null
}
