import { describe, expect, it } from 'vitest'
import {
  AAC_FOLDER_QR_KIND,
  assembleChunks,
  mergeIncomingQrChunk,
  type SoftStepsQrChunk,
} from './aacQrTransfer'

function chunk(
  id: string,
  i: number,
  n: number,
  body: string,
): SoftStepsQrChunk {
  return { softStepsQr: 1, kind: AAC_FOLDER_QR_KIND, id, i, n, body }
}

describe('mergeIncomingQrChunk', () => {
  it('keeps pages of the same transfer and replaces a re-scanned index', () => {
    const a0 = chunk('t1', 0, 2, '{"a":')
    const a1 = chunk('t1', 1, 2, '1}')
    const a1b = chunk('t1', 1, 2, '2}')
    expect(mergeIncomingQrChunk([a0], a1)).toEqual([a0, a1])
    expect(mergeIncomingQrChunk([a0, a1], a1b)).toEqual([a0, a1b])
  })

  it('drops pages from a previous transfer when a new id arrives', () => {
    const old = chunk('old', 0, 2, 'x')
    const next = chunk('new', 0, 1, 'y')
    expect(mergeIncomingQrChunk([old], next)).toEqual([next])
  })

  it('assembles after merging all pages', () => {
    const payload = JSON.stringify({
      kind: AAC_FOLDER_QR_KIND,
      version: 1,
      folder: { id: 'f1', title: 'Family' },
      buttons: [],
    })
    const mid = Math.ceil(payload.length / 2)
    const p0 = chunk('xfer', 0, 2, payload.slice(0, mid))
    const p1 = chunk('xfer', 1, 2, payload.slice(mid))
    const pending = mergeIncomingQrChunk(mergeIncomingQrChunk([], p0), p1)
    const done = assembleChunks(pending)
    expect(done?.folder.title).toBe('Family')
  })

  it('does not assemble a folder payload that is missing buttons', () => {
    const payload = JSON.stringify({
      kind: AAC_FOLDER_QR_KIND,
      version: 1,
      folder: { id: 'f1', title: 'Family' },
    })
    const done = assembleChunks([chunk('xfer', 0, 1, payload)])
    expect(done).toBeNull()
  })
})
