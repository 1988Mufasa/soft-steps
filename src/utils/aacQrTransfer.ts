/**
 * Offline QR board/folder transfer — no accounts, no cloud.
 * Small folders → single QR. Larger → multi-QR chunks parents scan in order.
 */

import QRCode from 'qrcode'
import type { AacButton, AacCategory } from '../data/aacPresets'

export const AAC_FOLDER_QR_KIND = 'soft-steps-aac-folder' as const
/** Keep under typical phone QR capacity with error correction M */
export const AAC_QR_CHUNK_CHARS = 900

export type SoftStepsFolderTransfer = {
  kind: typeof AAC_FOLDER_QR_KIND
  version: 1
  exportedAt: string
  folder: {
    id: string
    title: string
    emoji: string
    buttons: AacButton[]
  }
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
  const slim = buttons.map((b) => ({
    ...b,
    photoDataUrl: undefined,
    signPhotoDataUrl: undefined,
    audioDataUrl: opts?.includeAudio ? b.audioDataUrl : undefined,
  }))
  return {
    kind: AAC_FOLDER_QR_KIND,
    version: 1,
    exportedAt: new Date().toISOString(),
    folder: {
      id: category.id,
      title: category.title,
      emoji: category.emoji,
      buttons: slim,
    },
  }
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
  if (tryAudio && chunks.length > maxChunks) {
    transfer = buildFolderTransfer(category, buttons, { includeAudio: false })
    chunks = chunkTransferPayload(transfer)
    audioIncluded = false
  }
  return { transfer, audioIncluded, chunks: chunks.length }
}

export function chunkTransferPayload(transfer: SoftStepsFolderTransfer): SoftStepsQrChunk[] {
  const json = JSON.stringify(transfer)
  const id = `f-${Date.now().toString(36)}`
  if (json.length <= AAC_QR_CHUNK_CHARS) {
    return [{ softStepsQr: 1, kind: AAC_FOLDER_QR_KIND, id, i: 0, n: 1, body: json }]
  }
  const parts: SoftStepsQrChunk[] = []
  const n = Math.ceil(json.length / AAC_QR_CHUNK_CHARS)
  for (let i = 0; i < n; i++) {
    parts.push({
      softStepsQr: 1,
      kind: AAC_FOLDER_QR_KIND,
      id,
      i,
      n,
      body: json.slice(i * AAC_QR_CHUNK_CHARS, (i + 1) * AAC_QR_CHUNK_CHARS),
    })
  }
  return parts
}

export async function qrDataUrlForChunk(chunk: SoftStepsQrChunk): Promise<string> {
  return QRCode.toDataURL(JSON.stringify(chunk), {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 320,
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
  'Single QR fits a small custom folder (labels/symbols). Short audio may be included when it still fits; photos never ride in QR. Larger folders split into numbered multi-QR pages (scan in order). Soft Steps never uploads; for very large boards or long clips use the JSON board backup in Full Admin / Edit.'
