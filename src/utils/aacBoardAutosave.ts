/**
 * Crash-safe Talk board autosave + local storage pressure checks.
 * Recovery draft is local-only (COPPA-safe); never uploaded.
 */
import { secureStorage } from '../security/secureStorage'

import type { AacLibrary } from '../data/aacPresets'

const DRAFT_KEY = 'soft-steps-aac-board-draft'
const CRASH_KEY = 'soft-steps-aac-crash-pending'
const STORAGE_WARN_KEY = 'soft-steps-storage-warn-acked'
/** Soft warn when estimated usage exceeds this fraction of quota */
export const STORAGE_WARN_RATIO = 0.82
/** Absolute soft warn for voice / photo blob bytes when quota API missing */
export const STORAGE_WARN_BYTES = 4.5 * 1024 * 1024

export type AacBoardDraft = {
  savedAt: number
  profileId: string
  /** Compact library snapshot for crash recovery */
  library: AacLibrary
}

export type StoragePressure = {
  /** true when device storage looks tight for voice clips / photos */
  warning: boolean
  usedBytes: number | null
  quotaBytes: number | null
  ratio: number | null
  detail: string
}

export function saveBoardDraft(profileId: string, library: AacLibrary) {
  try {
    const draft: AacBoardDraft = {
      savedAt: Date.now(),
      profileId,
      library,
    }
    secureStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch {
    /* quota — surface via estimateStoragePressure */
  }
}

export function loadBoardDraft(): AacBoardDraft | null {
  try {
    const raw = secureStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AacBoardDraft
    if (!parsed?.library || typeof parsed.savedAt !== 'number') return null
    return parsed
  } catch {
    return null
  }
}

export function clearBoardDraft() {
  try {
    secureStorage.removeItem(DRAFT_KEY)
  } catch {
    /* ignore */
  }
}

/** Mark that the page may have closed mid-session (checked on next launch). */
export function markCrashPending() {
  try {
    localStorage.setItem(CRASH_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function consumeCrashPending(): boolean {
  try {
    const pending = localStorage.getItem(CRASH_KEY) === '1'
    localStorage.removeItem(CRASH_KEY)
    return pending
  } catch {
    return false
  }
}

function approxLocalStorageBytes(): number {
  let total = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k) continue
      const v = localStorage.getItem(k) ?? ''
      total += (k.length + v.length) * 2
    }
  } catch {
    /* ignore */
  }
  return total
}

function voiceClipBytes(library: AacLibrary | null | undefined): number {
  if (!library) return 0
  let n = 0
  for (const url of Object.values(library.voiceBank ?? {})) {
    if (typeof url === 'string') n += url.length
  }
  for (const b of library.buttons ?? []) {
    if (b.audioDataUrl) n += b.audioDataUrl.length
    if (b.photoDataUrl) n += b.photoDataUrl.length
  }
  for (const g of library.gestalts ?? []) {
    const clip = (g as { audioDataUrl?: string }).audioDataUrl
    if (clip) n += clip.length
  }
  return n
}

export async function estimateStoragePressure(
  library?: AacLibrary | null,
): Promise<StoragePressure> {
  const clipBytes = voiceClipBytes(library)
  const lsBytes = approxLocalStorageBytes()

  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate()
      const used = est.usage ?? lsBytes
      const quota = est.quota ?? null
      const ratio = quota && quota > 0 ? used / quota : null
      const warning =
        (ratio != null && ratio >= STORAGE_WARN_RATIO) ||
        clipBytes >= STORAGE_WARN_BYTES ||
        lsBytes >= STORAGE_WARN_BYTES
      return {
        warning,
        usedBytes: used,
        quotaBytes: quota,
        ratio,
        detail: warning
          ? 'Device storage is getting full — voice clips and photos stay on this device. Delete unused clips in Voice banking, or free space on the tablet.'
          : 'Storage looks okay for local AAC data.',
      }
    } catch {
      /* fall through */
    }
  }

  const used = Math.max(lsBytes, clipBytes)
  const warning = used >= STORAGE_WARN_BYTES
  return {
    warning,
    usedBytes: used,
    quotaBytes: null,
    ratio: null,
    detail: warning
      ? 'Local AAC data is large — delete unused voice clips or photos so Talk can keep autosaving.'
      : 'Storage looks okay for local AAC data.',
  }
}

export function storageWarnAcked(): boolean {
  try {
    return localStorage.getItem(STORAGE_WARN_KEY) === '1'
  } catch {
    return false
  }
}

export function ackStorageWarn() {
  try {
    localStorage.setItem(STORAGE_WARN_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function clearStorageWarnAck() {
  try {
    localStorage.removeItem(STORAGE_WARN_KEY)
  } catch {
    /* ignore */
  }
}

export function formatBytes(n: number | null): string {
  if (n == null || !Number.isFinite(n)) return '—'
  if (n < 1024) return `${Math.round(n)} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}
