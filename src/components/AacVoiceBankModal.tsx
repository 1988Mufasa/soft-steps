import { getUserMediaKeepingSession } from '../security/backgroundSession'
import { useMemo, useRef, useState } from 'react'
import type { AacButton } from '../data/aacPresets'

type Props = {
  buttons: AacButton[]
  voiceBank: Record<string, string>
  onSave: (buttonId: string, dataUrl: string) => void
  onClear: (buttonId: string) => void
  onClose: () => void
}

type Tab = 'core' | 'extra'

/** Guided voice banking — record a caregiver/sibling voice per key word (local clips only). */
export function AacVoiceBankModal({ buttons, voiceBank, onSave, onClear, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('core')
  const core = useMemo(
    () => buttons.filter((b) => b.categoryId === 'core' && !b.folderTile && !b.masked),
    [buttons],
  )
  const extra = useMemo(
    () =>
      buttons
        .filter((b) => b.categoryId !== 'core' && !b.folderTile && !b.masked)
        .slice(0, 48),
    [buttons],
  )
  const list = tab === 'core' ? core : extra
  const [activeId, setActiveId] = useState(core[0]?.id ?? extra[0]?.id ?? '')
  const [recording, setRecording] = useState(false)
  const [error, setError] = useState('')
  const [consent, setConsent] = useState(false)
  const media = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  const bankedCount = Object.keys(voiceBank).length
  const active = list.find((b) => b.id === activeId) ?? buttons.find((b) => b.id === activeId)

  const start = async () => {
    setError('')
    if (!consent) {
      setError('Check the consent box before recording a voice.')
      return
    }
    try {
      const stream = await getUserMediaKeepingSession({ audio: true })
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : ''
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
      chunks.current = []
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data)
      }
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunks.current, { type: rec.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string' && activeId) onSave(activeId, reader.result)
        }
        reader.readAsDataURL(blob)
        setRecording(false)
      }
      media.current = rec
      rec.start()
      setRecording(true)
    } catch {
      setError('Microphone blocked — allow mic in browser or device settings.')
      setRecording(false)
    }
  }

  const stop = () => {
    media.current?.stop()
    media.current = null
  }

  const clearAll = () => {
    if (!bankedCount) return
    if (!window.confirm(`Delete all ${bankedCount} banked clips on this device?`)) return
    Object.keys(voiceBank).forEach((id) => onClear(id))
  }

  return (
    <div className="aac-voice-bank" role="dialog" aria-label="Voice banking">
      <header className="aac-mulberry-picker-head">
        <h3>Voice banking</h3>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Record a short clip for each word (say it clearly, about 1 second). Talk prefers your clip
        over the device voice. Clips stay on this device — no cloud upload, no accounts. Banked
        audio is included in local encrypted backup / board restore so clinic↔home copies keep the
        same voice.
      </p>
      <label className="check-line" data-testid="voice-bank-consent">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        I have permission to record this voice (the user and/or a family member). Soft Steps stores
        the clip only on this device and in caregiver-chosen backups — never on Soft Steps servers.
      </label>
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="toggle-row wrap" role="tablist" aria-label="Voice bank vocabulary">
        <button
          type="button"
          role="tab"
          className={`chip ${tab === 'core' ? 'is-active' : ''}`}
          aria-selected={tab === 'core'}
          onClick={() => {
            setTab('core')
            if (core[0]) setActiveId(core[0].id)
          }}
        >
          Core ({core.filter((b) => voiceBank[b.id]).length}/{core.length})
        </button>
        <button
          type="button"
          role="tab"
          className={`chip ${tab === 'extra' ? 'is-active' : ''}`}
          aria-selected={tab === 'extra'}
          onClick={() => {
            setTab('extra')
            if (extra[0]) setActiveId(extra[0].id)
          }}
        >
          Extra words ({extra.filter((b) => voiceBank[b.id]).length})
        </button>
        {bankedCount ? (
          <button type="button" className="btn btn-ghost" onClick={clearAll}>
            Delete all clips ({bankedCount})
          </button>
        ) : null}
      </div>

      <div className="toggle-row wrap aac-voice-bank-words">
        {list.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`chip ${activeId === b.id ? 'is-active' : ''}`}
            onClick={() => setActiveId(b.id)}
          >
            {b.emoji} {b.label}
            {voiceBank[b.id] ? ' ✓' : ''}
          </button>
        ))}
        {!list.length ? <p className="empty-note">No words in this list.</p> : null}
      </div>

      <div className="aac-voice-bank-actions">
        {!recording ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!activeId || !consent}
            onClick={() => void start()}
          >
            Record “{active?.label ?? 'word'}”
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={stop}>
            Stop &amp; save
          </button>
        )}
        {activeId && voiceBank[activeId] ? (
          <>
            <audio src={voiceBank[activeId]} controls />
            <button type="button" className="btn btn-ghost" onClick={() => onClear(activeId)}>
              Delete clip
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}
