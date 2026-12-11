/**
 * Offline QR board/folder transfer — no accounts, no cloud.
 * Small folders → single QR. Larger → multi-QR chunks parents scan in order.
 */

import QRCode from 'qrcode'
import type { AacButton, AacCategory } from '../data/aacPresets'

export const AAC_FOLDER_QR_KIND = 'soft-steps-aac-folder' as const
/** Max length of the *encoded* QR string (JSON.stringify of chunk), not just body. */
export const AAC_QR_ENCODED_MAX = 900
/** Body slice target — leave headroom for chunk envelope keys. */
export const AAC_QR_CHUNK_CHARS = 780

export type SoftStepsFolderTransfer = {
  kind: typeof AAC_FOLDER_QR_KIND
  version: 1
  folder: {
    id: string
    title: string
    emoji?: string
  }
  buttons: Array<{
    id: string
    label: string
    speak?: string
    emoji?: string
    partOfSpeech?: string
    mulberryFile?: string
    audioDataUrl?: string
  }>
}

export type SoftStepsQrChunk = {
  softStepsQr: 1
  kind: typeof AAC_FOLDER_QR_KIND
  id: string
  i: number
  n: number
  body: string
}

export function buildFolderTransfer(
  category: AacCategory,
  buttons: AacButton[],
  opts?: { includeAudio?: boolean },
): SoftStepsFolderTransfer {
  // Photos always stay on-device. Short audio may ride along when it still fits QR budget.
  return {
    kind: AAC_FOLDER_QR_KIND,
    version: 1,
    folder: {
      id: category.id,
      title: category.title,
      emoji: category.emoji,
    },
    buttons: buttons.map((b) => ({
      id: b.id,
      label: b.label,
      speak: b.speak,
      emoji: b.emoji,
      partOfSpeech: b.partOfSpeech,
      mulberryFile: b.mulberryFile,
      audioDataUrl: opts?.includeAudio ? b.audioDataUrl : undefined,
    })),
  }
}

function encodedChunkLen(chunk: SoftStepsQrChunk): number {
  return JSON.stringify(chunk).length
}

/** Drop audio if the chunked payload would exceed a practical multi-QR budget. */
export function buildFolderTransferFitting(
  category: AacCategory,
  buttons: AacButton[],
  includeAudio: boolean,
  maxChunks = 8,
): { transfer: SoftStepsFolderTransfer; audioIncluded: boolean; chunks: number } {
  const tryAudio = includeAudio
  let transfer = buildFolderTransfer(category, buttons, { includeAudio: tryAudio })
  let chunks = chunkTransferPayload(transfer)
  let audioIncluded = tryAudio
  if (tryAudio && (chunks.length > maxChunks || chunks.some((c) => encodedChunkLen(c) > AAC_QR_ENCODED_MAX))) {
    transfer = buildFolderTransfer(category, buttons, { includeAudio: false })
    chunks = chunkTransferPayload(transfer)
    audioIncluded = false
  }
  return { transfer, audioIncluded, chunks: chunks.length }
}

export function chunkTransferPayload(transfer: SoftStepsFolderTransfer): SoftStepsQrChunk[] {
  const json = JSON.stringify(transfer)
  const id = `f-${Date.now().toString(36)}`
  // Shrink body until each encoded chunk fits AAC_QR_ENCODED_MAX
  let bodySize = AAC_QR_CHUNK_CHARS
  for (let attempt = 0; attempt < 6; attempt++) {
    const parts: SoftStepsQrChunk[] = []
    if (json.length <= bodySize) {
      const single: SoftStepsQrChunk = {
        softStepsQr: 1,
        kind: AAC_FOLDER_QR_KIND,
        id,
        i: 0,
        n: 1,
        body: json,
      }
      if (encodedChunkLen(single) <= AAC_QR_ENCODED_MAX) return [single]
      bodySize = Math.max(400, bodySize - 80)
      continue
    }
    const n = Math.ceil(json.length / bodySize)
    for (let i = 0; i < n; i++) {
      parts.push({
        softStepsQr: 1,
        kind: AAC_FOLDER_QR_KIND,
        id,
        i,
        n,
        body: json.slice(i * bodySize, (i + 1) * bodySize),
      })
    }
    if (parts.every((c) => encodedChunkLen(c) <= AAC_QR_ENCODED_MAX)) return parts
    bodySize = Math.max(400, bodySize - 80)
  }
  // Last resort — may still be large; callers should prefer JSON backup
  const n = Math.ceil(json.length / Math.max(400, bodySize))
  return Array.from({ length: n }, (_, i) => ({
    softStepsQr: 1 as const,
    kind: AAC_FOLDER_QR_KIND,
    id,
    i,
    n,
    body: json.slice(i * Math.max(400, bodySize), (i + 1) * Math.max(400, bodySize)),
  }))
}

export async function qrDataUrlForChunk(chunk: SoftStepsQrChunk): Promise<string> {
  return QRCode.toDataURL(JSON.stringify(chunk), {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 420,
  })
}

export function parseQrText(raw: string): SoftStepsFolderTransfer | SoftStepsQrChunk | null {
  try {
    const obj = JSON.parse(raw) as Partial<SoftStepsQrChunk & SoftStepsFolderTransfer>
    if (obj.softStepsQr === 1 && obj.kind === AAC_FOLDER_QR_KIND && typeof obj.body === 'string') {
      return obj as SoftStepsQrChunk
    }
    if (obj.kind === AAC_FOLDER_QR_KIND && obj.version === 1 && obj.folder) {
      return obj as SoftStepsFolderTransfer
    }
  } catch {
    /* ignore */
  }
  return null
}

/**
 * Accumulate multi-QR pages for one transfer id.
 * Replaces a re-scanned page index; drops chunks from any other transfer.
 */
export function mergeIncomingQrChunk(
  pending: SoftStepsQrChunk[],
  chunk: SoftStepsQrChunk,
): SoftStepsQrChunk[] {
  return [...pending.filter((c) => c.id === chunk.id && c.i !== chunk.i), chunk]
}

export function assembleChunks(chunks: SoftStepsQrChunk[]): SoftStepsFolderTransfer | null {
  if (!chunks.length) return null
  const n = chunks[0].n
  const id = chunks[0].id
  if (chunks.some((c) => c.n !== n || c.id !== id)) return null
  const ordered = [...chunks].sort((a, b) => a.i - b.i)
  if (ordered.length < n) return null
  for (let i = 0; i < n; i++) if (ordered[i].i !== i) return null
  try {
    const transfer = JSON.parse(ordered.map((c) => c.body).join('')) as SoftStepsFolderTransfer
    if (transfer.kind !== AAC_FOLDER_QR_KIND) return null
    return transfer
  } catch {
    return null
  }
}

export const AAC_QR_LIMITS_NOTE =
  'QR size is capped on the encoded payload (~900 chars/page). Short audio only when it still fits; photos never ride in QR. Prefer JSON board backup in Full Admin for large folders or clips. Soft Steps never uploads.'
