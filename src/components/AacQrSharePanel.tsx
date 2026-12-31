import { usePlaintextExportWarning } from '../hooks/usePlaintextExportWarning'
import { getUserMediaKeepingSession } from '../security/backgroundSession'
import { useEffect, useMemo, useState } from 'react'
import type { AacButton, AacCategory, AacLibrary } from '../data/aacPresets'
import { AAC_QR_IMPORT_MAX_CHARS } from '../utils/aacImportValidate'
import {
  AAC_QR_LIMITS_NOTE,
  assembleChunks,
  buildFolderTransferFitting,
  chunkTransferPayload,
  mergeIncomingQrChunk,
  parseQrText,
  qrDataUrlForChunk,
  type SoftStepsFolderTransfer,
  type SoftStepsQrChunk,
} from '../utils/aacQrTransfer'

type Props = {
  library: AacLibrary
  categories: AacCategory[]
  buttonsFor: (categoryId: string) => AacButton[]
  includeAudio?: boolean
  onImport: (transfer: SoftStepsFolderTransfer) => void
  onClose: () => void
}

/**
 * Offline QR share for a custom/folder board — no login, no cloud.
 */
export function AacQrSharePanel({
  library: _library,
  categories,
  buttonsFor,
  includeAudio = false,
  onImport,
  onClose,
}: Props) {
  const custom = useMemo(
    () => categories.filter((c) => c.source === 'custom' || c.id.startsWith('custom')),
    [categories],
  )
  const [catId, setCatId] = useState(custom[0]?.id ?? categories[0]?.id ?? '')
  const [chunkIndex, setChunkIndex] = useState(0)
  const [qrUrls, setQrUrls] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [paste, setPaste] = useState('')
  const [pendingChunks, setPendingChunks] = useState<SoftStepsQrChunk[]>([])
  const [scanning, setScanning] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const { confirmPlaintextExport, plaintextExportModal } = usePlaintextExportWarning()

  const category = categories.find((c) => c.id === catId) ?? categories[0]

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      if (!category || !revealed) {
        setQrUrls([])
        return
      }
      const fitted = buildFolderTransferFitting(
        category,
        buttonsFor(category.id),
        includeAudio,
      )
      const chunks = chunkTransferPayload(fitted.transfer)
      const urls: string[] = []
      for (const ch of chunks) {
        urls.push(await qrDataUrlForChunk(ch))
      }
      if (!cancelled) {
        setQrUrls(urls)
        setChunkIndex(0)
        const audioNote = includeAudio
          ? fitted.audioIncluded
            ? ' Short audio included.'
            : ' Audio stripped — too large for QR (use JSON backup).'
          : ''
        setStatus(
          (chunks.length === 1
            ? 'One QR — parent scans with Camera / QR scanner.'
            : `${chunks.length} QR pages — scan in order (${chunks.length} total).`) + audioNote,
        )
      }
    }
    void run()
    return () => {
      cancelled = true
    }
    // Intentionally key off folder id + audio flag
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category?.id, includeAudio, revealed])

  const ingestText = (raw: string) => {
    const trimmed = raw.trim()
    if (trimmed.length > AAC_QR_IMPORT_MAX_CHARS) {
      setStatus('That QR/JSON paste is too large to import safely.')
      return
    }
    const parsed = parseQrText(trimmed)
    if (!parsed) {
      setStatus('Could not read Soft Steps QR/JSON.')
      return
    }
    if ('folder' in parsed && parsed.folder && Array.isArray(parsed.buttons)) {
      onImport(parsed)
      setStatus(`Imported “${parsed.folder.title}”.`)
      return
    }
    const chunk = parsed as SoftStepsQrChunk
    const next = mergeIncomingQrChunk(pendingChunks, chunk)
    setPendingChunks(next)
    const done = assembleChunks(next)
    if (done) {
      onImport(done)
      setPendingChunks([])
      setStatus(`Imported “${done.folder.title}” from ${next[0]?.n ?? '?'} QR page(s).`)
    } else {
      setStatus(`Got page ${(chunk.i ?? 0) + 1} of ${chunk.n}. Scan the rest.`)
    }
  }

  const scanCamera = async () => {
    setScanning(true)
    setStatus('Opening camera…')
    try {
      const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => {
        detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue: string }>>
      } }).BarcodeDetector
      if (!BD) {
        setStatus('Live QR scan needs Chrome/Edge BarcodeDetector — paste QR text or use multi-QR JSON below.')
        setScanning(false)
        return
      }
      const stream = await getUserMediaKeepingSession({
        video: { facingMode: 'environment' },
      })
      const video = document.createElement('video')
      video.srcObject = stream
      await video.play()
      const detector = new BD({ formats: ['qr_code'] })
      const deadline = Date.now() + 15000
      let found = ''
      while (Date.now() < deadline && !found) {
        const bmp = await createImageBitmap(video)
        const codes = await detector.detect(bmp)
        bmp.close()
        if (codes[0]?.rawValue) found = codes[0].rawValue
        await new Promise((r) => setTimeout(r, 200))
      }
      stream.getTracks().forEach((t) => t.stop())
      if (found) ingestText(found)
      else setStatus('No QR found — try again or paste.')
    } catch {
      setStatus('Camera blocked or unavailable. Paste QR JSON instead.')
    }
    setScanning(false)
  }

  return (
    <div className="aac-qr-share" role="dialog" aria-label="QR folder share">
      <header className="aac-speech-map-head">
        <h2>Share folder (QR)</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">{AAC_QR_LIMITS_NOTE}</p>
      <p className="fine-print">
        Phone ↔ tablet ↔ home ↔ school: scan this QR on the other device (or paste JSON). No cloud
        login. QR codes are not encrypted. For a full board with voice clips, use an encrypted
        backup in Grown-ups → Backup &amp; restore.
      </p>

      <label className="field-label">
        Folder to share
        <select
          value={catId}
          onChange={(e) => {
            setCatId(e.target.value)
            setRevealed(false)
            setQrUrls([])
            setStatus('')
          }}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.title}
            </option>
          ))}
        </select>
      </label>

      {!revealed ? (
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="qr-reveal"
          disabled={!category}
          onClick={() => confirmPlaintextExport('folder-qr', () => setRevealed(true))}
        >
          Show QR code…
        </button>
      ) : qrUrls[chunkIndex] ? (
        <div className="aac-qr-frame">
          <img src={qrUrls[chunkIndex]} alt={`QR page ${chunkIndex + 1} of ${qrUrls.length}`} />
          <p className="fine-print">
            Page {chunkIndex + 1} / {qrUrls.length}
          </p>
          {qrUrls.length > 1 ? (
            <div className="confirm-row">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={chunkIndex <= 0}
                onClick={() => setChunkIndex((i) => Math.max(0, i - 1))}
              >
                Prev
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={chunkIndex >= qrUrls.length - 1}
                onClick={() => setChunkIndex((i) => Math.min(qrUrls.length - 1, i + 1))}
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="fine-print">Preparing QR…</p>
      )}

      <h3 className="dash-subhead">Import on this device</h3>
      <div className="confirm-row">
        <button type="button" className="btn btn-secondary" disabled={scanning} onClick={() => void scanCamera()}>
          {scanning ? 'Scanning…' : 'Scan with camera'}
        </button>
      </div>
      <label className="field-label">
        Or paste QR JSON / Soft Steps transfer text
        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={3} />
      </label>
      <button type="button" className="btn btn-primary" onClick={() => ingestText(paste)}>
        Import pasted transfer
      </button>
      {status ? (
        <p className="fine-print" role="status">
          {status}
        </p>
      ) : null}
      {plaintextExportModal}
    </div>
  )
}
