/**
 * Size and schema caps for plaintext AAC board / package / QR imports.
 * Encrypted backups already refuse oversized files; these paths must too.
 */

import type { AacLibrary } from '../data/aacPresets'
import type { AacProgressState } from '../data/aacProgress'
import {
  type AacMessageHistoryState,
  sanitizeMessageHistoryByProfile as sanitizeHistoryMap,
} from '../data/aacMessageHistory'
import { BACKUP_MAX_RAW_CHARS } from './backup'
import type { SoftStepsFolderTransfer, SoftStepsQrChunk } from './aacQrTransfer'
import {
  isAllowedAudioMediaUrl,
  isAllowedImageMediaUrl,
  isAllowedMulberryFile,
} from './aacMediaAllowlist'

/** Same ceiling as encrypted backups (~40 MiB of text). */
export const AAC_BOARD_IMPORT_MAX_CHARS = BACKUP_MAX_RAW_CHARS
/** QR paste / assembled folder JSON — much smaller than a photo-heavy board file. */
export const AAC_QR_IMPORT_MAX_CHARS = 512 * 1024
export const AAC_IMPORT_MAX_BUTTONS = 2500
export const AAC_IMPORT_MAX_CATEGORIES = 400
export const AAC_IMPORT_MAX_LABEL_CHARS = 240
export const AAC_IMPORT_MAX_MEDIA_CHARS = 8_000_000
export const AAC_IMPORT_MAX_HISTORY_TEXT = 200
export const AAC_IMPORT_MAX_QR_BUTTONS = 200

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

export function importTextExceedsCap(raw: string, maxChars: number): boolean {
  return typeof raw !== 'string' || raw.length > maxChars
}

export function importFileExceedsCap(file: File, maxChars: number): boolean {
  return !file || file.size > maxChars
}

function cappedString(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  if (value.length > max) return null
  return value
}

function optionalCappedString(value: unknown, max: number): string | undefined | null {
  if (value === undefined || value === null) return undefined
  return cappedString(value, max)
}

/** Require arrays + string ids/labels; reject oversized boards or media blobs. */
export function validateAacLibraryImport(raw: unknown): raw is Partial<AacLibrary> {
  if (!isPlainObject(raw)) return false
  if (!Array.isArray(raw.buttons) || !Array.isArray(raw.categories)) return false
  if (raw.buttons.length > AAC_IMPORT_MAX_BUTTONS) return false
  if (raw.categories.length > AAC_IMPORT_MAX_CATEGORIES) return false
  if (!isPlainObject(raw.prefs)) return false

  for (const cat of raw.categories) {
    if (!isPlainObject(cat)) return false
    if (!cappedString(cat.id, AAC_IMPORT_MAX_LABEL_CHARS)) return false
    if (typeof cat.title !== 'string' || cat.title.length > AAC_IMPORT_MAX_LABEL_CHARS) return false
  }

  for (const btn of raw.buttons) {
    if (!isPlainObject(btn)) return false
    if (!cappedString(btn.id, AAC_IMPORT_MAX_LABEL_CHARS)) return false
    if (typeof btn.label !== 'string' || btn.label.length > AAC_IMPORT_MAX_LABEL_CHARS) return false
    if (optionalCappedString(btn.speak, AAC_IMPORT_MAX_LABEL_CHARS) === null) return false
    if (optionalCappedString(btn.emoji, 32) === null) return false
    for (const mediaKey of ['photoDataUrl', 'signPhotoDataUrl'] as const) {
      const media = btn[mediaKey]
      if (media === undefined || media === null) continue
      if (typeof media !== 'string' || media.length > AAC_IMPORT_MAX_MEDIA_CHARS) return false
      if (!isAllowedImageMediaUrl(media)) return false
    }
    if (btn.audioDataUrl !== undefined && btn.audioDataUrl !== null) {
      if (typeof btn.audioDataUrl !== 'string' || btn.audioDataUrl.length > AAC_IMPORT_MAX_MEDIA_CHARS) {
        return false
      }
      if (!isAllowedAudioMediaUrl(btn.audioDataUrl)) return false
    }
    if (typeof btn.mulberryFile === 'string' && btn.mulberryFile) {
      if (!isAllowedMulberryFile(btn.mulberryFile)) return false
    }
  }

  if (raw.vsdScenes !== undefined) {
    if (!Array.isArray(raw.vsdScenes)) return false
    for (const scene of raw.vsdScenes) {
      if (!isPlainObject(scene)) return false
      if (scene.photoDataUrl !== undefined && scene.photoDataUrl !== null) {
        if (
          typeof scene.photoDataUrl !== 'string' ||
          scene.photoDataUrl.length > AAC_IMPORT_MAX_MEDIA_CHARS ||
          !isAllowedImageMediaUrl(scene.photoDataUrl)
        ) {
          return false
        }
      }
      if (scene.sampleSrc !== undefined && scene.sampleSrc !== null) {
        if (typeof scene.sampleSrc !== 'string' || !isAllowedImageMediaUrl(scene.sampleSrc)) {
          return false
        }
      }
    }
  }

  if (raw.gestalts !== undefined) {
    if (!Array.isArray(raw.gestalts)) return false
    for (const g of raw.gestalts) {
      if (!isPlainObject(g)) return false
      if (g.audioDataUrl !== undefined && g.audioDataUrl !== null) {
        if (
          typeof g.audioDataUrl !== 'string' ||
          g.audioDataUrl.length > AAC_IMPORT_MAX_MEDIA_CHARS ||
          !isAllowedAudioMediaUrl(g.audioDataUrl)
        ) {
          return false
        }
      }
    }
  }

  if (raw.voiceBank !== undefined) {
    if (!isPlainObject(raw.voiceBank)) return false
    for (const url of Object.values(raw.voiceBank)) {
      if (typeof url !== 'string' || url.length > AAC_IMPORT_MAX_MEDIA_CHARS) return false
      if (!isAllowedAudioMediaUrl(url)) return false
    }
  }
  return true
}

function sanitizeMasteredMap(raw: unknown): AacProgressState['masteredWords'] {
  const out: AacProgressState['masteredWords'] = {}
  if (!isPlainObject(raw)) return out
  let count = 0
  for (const [id, value] of Object.entries(raw)) {
    if (count >= AAC_IMPORT_MAX_BUTTONS) break
    if (!cappedString(id, AAC_IMPORT_MAX_LABEL_CHARS) || !isPlainObject(value)) continue
    const label = typeof value.label === 'string' ? value.label.slice(0, AAC_IMPORT_MAX_LABEL_CHARS) : id
    out[id] = {
      id,
      label,
      taps: typeof value.taps === 'number' && Number.isFinite(value.taps) ? value.taps : 0,
      firstAt: typeof value.firstAt === 'number' && Number.isFinite(value.firstAt) ? value.firstAt : 0,
      lastAt: typeof value.lastAt === 'number' && Number.isFinite(value.lastAt) ? value.lastAt : 0,
    }
    count += 1
  }
  return out
}

export function sanitizeProgressByProfile(
  raw: unknown,
): Record<string, AacProgressState> {
  const out: Record<string, AacProgressState> = {}
  if (!isPlainObject(raw)) return out
  for (const [profileId, value] of Object.entries(raw)) {
    if (!cappedString(profileId, 64) || !isPlainObject(value)) continue
    out[profileId] = {
      profileId,
      level: typeof value.level === 'string' ? (value.level as AacProgressState['level']) : '5-6',
      masteredWords: sanitizeMasteredMap(value.masteredWords),
      masteredPhrases: sanitizeMasteredMap(value.masteredPhrases),
      sessions: Array.isArray(value.sessions)
        ? value.sessions
            .filter(isPlainObject)
            .slice(0, 60)
            .map((session, i) => ({
              id: typeof session.id === 'string' ? session.id.slice(0, 64) : `s-${i}`,
              startedAt: typeof session.startedAt === 'number' ? session.startedAt : 0,
              endedAt: typeof session.endedAt === 'number' ? session.endedAt : 0,
              taps: typeof session.taps === 'number' ? session.taps : 0,
              uniqueWords: typeof session.uniqueWords === 'number' ? session.uniqueWords : 0,
              spokeSentences: typeof session.spokeSentences === 'number' ? session.spokeSentences : 0,
            }))
        : [],
      streakDays: typeof value.streakDays === 'number' ? value.streakDays : 0,
      bestStreakDays: typeof value.bestStreakDays === 'number' ? value.bestStreakDays : 0,
      lastActiveDayKey: typeof value.lastActiveDayKey === 'string' ? value.lastActiveDayKey : null,
      totalTaps: typeof value.totalTaps === 'number' ? value.totalTaps : 0,
      totalSpeakPresses: typeof value.totalSpeakPresses === 'number' ? value.totalSpeakPresses : 0,
      encouragementSeenAt:
        typeof value.encouragementSeenAt === 'number' ? value.encouragementSeenAt : null,
    }
  }
  return out
}

export function sanitizeMessageHistoryByProfile(
  raw: unknown,
): Record<string, AacMessageHistoryState> | undefined {
  return sanitizeHistoryMap(raw)
}

export function validateFolderTransfer(raw: unknown): SoftStepsFolderTransfer | null {
  if (!isPlainObject(raw)) return null
  if (raw.kind !== 'soft-steps-aac-folder' || raw.version !== 1) return null
  if (!isPlainObject(raw.folder)) return null
  if (!cappedString(raw.folder.id, AAC_IMPORT_MAX_LABEL_CHARS)) return null
  if (typeof raw.folder.title !== 'string' || raw.folder.title.length > AAC_IMPORT_MAX_LABEL_CHARS) {
    return null
  }
  if (!Array.isArray(raw.buttons) || raw.buttons.length > AAC_IMPORT_MAX_QR_BUTTONS) return null
  const buttons: SoftStepsFolderTransfer['buttons'] = []
  for (const btn of raw.buttons) {
    if (!isPlainObject(btn)) return null
    if (!cappedString(btn.id, AAC_IMPORT_MAX_LABEL_CHARS)) return null
    if (typeof btn.label !== 'string' || btn.label.length > AAC_IMPORT_MAX_LABEL_CHARS) return null
    if (optionalCappedString(btn.speak, AAC_IMPORT_MAX_LABEL_CHARS) === null) return null
    if (optionalCappedString(btn.audioDataUrl, AAC_IMPORT_MAX_MEDIA_CHARS) === null) return null
    if (typeof btn.audioDataUrl === 'string' && !isAllowedAudioMediaUrl(btn.audioDataUrl)) return null
    if (typeof btn.mulberryFile === 'string' && btn.mulberryFile && !isAllowedMulberryFile(btn.mulberryFile)) {
      return null
    }
    buttons.push({
      id: String(btn.id),
      label: btn.label,
      speak: typeof btn.speak === 'string' ? btn.speak : undefined,
      emoji: typeof btn.emoji === 'string' ? btn.emoji.slice(0, 32) : undefined,
      partOfSpeech: typeof btn.partOfSpeech === 'string' ? btn.partOfSpeech : undefined,
      mulberryFile: typeof btn.mulberryFile === 'string' ? btn.mulberryFile : undefined,
      audioDataUrl: typeof btn.audioDataUrl === 'string' ? btn.audioDataUrl : undefined,
    })
  }
  return {
    kind: 'soft-steps-aac-folder',
    version: 1,
    folder: {
      id: String(raw.folder.id),
      title: raw.folder.title,
      emoji: typeof raw.folder.emoji === 'string' ? raw.folder.emoji.slice(0, 32) : undefined,
    },
    buttons,
  }
}

export function validateQrChunk(raw: unknown): SoftStepsQrChunk | null {
  if (!isPlainObject(raw)) return null
  if (raw.softStepsQr !== 1 || raw.kind !== 'soft-steps-aac-folder') return null
  if (typeof raw.body !== 'string' || raw.body.length > AAC_QR_IMPORT_MAX_CHARS) return null
  if (!cappedString(raw.id, 64)) return null
  if (typeof raw.i !== 'number' || typeof raw.n !== 'number') return null
  if (!Number.isInteger(raw.i) || !Number.isInteger(raw.n) || raw.n < 1 || raw.i < 0 || raw.i >= raw.n) {
    return null
  }
  return {
    softStepsQr: 1,
    kind: 'soft-steps-aac-folder',
    id: String(raw.id),
    i: raw.i,
    n: raw.n,
    body: raw.body,
  }
}
