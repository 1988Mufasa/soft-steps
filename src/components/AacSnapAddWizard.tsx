import { getUserMediaKeepingSession } from '../security/backgroundSession'
import { useRef, useState } from 'react'
import type { AacButton, AacPrefs } from '../data/aacPresets'
import { mulberryUrl, resolveMulberryFileSync } from '../data/mulberrySymbols'
import mulberryLookup from '../data/mulberry-lookup.json'
import { speakText } from '../audio/calmAudio'
import { prosodyOverrides, type AacProsodyMood } from '../data/aacTherapist'

type Props = {
  prefs: AacPrefs
  soundOn: boolean
  /** Open directly on photo capture for one-tap Snap */
  startOnPhoto?: boolean
  onSave: (button: Omit<AacButton, 'order' | 'source'> & { order?: number; source?: 'custom' }) => void
  onClose: () => void
}

/**
 * Zero-friction Snap & Add — type / photo → optional voice.
 * Express path: photo or Mulberry + Save now (skip mic). Fringe only; core never moves.
 */
export function AacSnapAddWizard({
  prefs,
  soundOn,
  startOnPhoto = false,
  onSave,
  onClose,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(startOnPhoto ? 2 : 1)
  const [label, setLabel] = useState('')
  const [emoji, setEmoji] = useState('💬')
  const [mulberryFile, setMulberryFile] = useState<string | undefined>()
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>()
  const [audioDataUrl, setAudioDataUrl] = useState<string | undefined>()
  const [mood, setMood] = useState<AacProsodyMood>(prefs.prosodyMood ?? 'neutral')
  const [status, setStatus] = useState(
    startOnPhoto ? 'Take a photo or pick Mulberry, then name the word.' : '',
  )
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const photoInputRef = useRef<HTMLInputElement>(null)

  const speakPreview = () => {
    const o = prosodyOverrides(mood, prefs.speechPitch, prefs.speechRate)
    speakText(label || 'Hello', soundOn, {
      pitch: o.pitch,
      rate: o.rate,
      volume: o.volume,
    })
  }

  const autoMulberry = (forLabel = label) => {
    const file =
      resolveMulberryFileSync(forLabel, mulberryLookup.byKey) ||
      resolveMulberryFileSync(forLabel.trim().toLowerCase(), mulberryLookup.byKey)
    if (file) {
      setMulberryFile(file)
      setPhotoDataUrl(undefined)
      setStatus(`Mulberry symbol: ${file}`)
      return true
    }
    setStatus('No Mulberry match — take a photo or keep emoji.')
    return false
  }

  const onPhoto = async (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result)
        setMulberryFile(undefined)
        if (!label.trim()) {
          const base = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 24)
          if (base) setLabel(base)
        }
        setStatus('Photo attached (on device only). Save now or add a voice.')
      }
    }
    reader.readAsDataURL(file)
  }

  const startMic = async () => {
    try {
      const stream = await getUserMediaKeepingSession({ audio: true })
      const mr = new MediaRecorder(stream)
      chunks.current = []
      mr.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data)
      }
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunks.current, { type: 'audio/webm' })
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') setAudioDataUrl(reader.result)
        }
        reader.readAsDataURL(blob)
        setStatus('Mic clip saved locally.')
      }
      rec.current = mr
      mr.start()
      setStatus('Recording… tap Stop.')
      window.setTimeout(() => {
        if (rec.current === mr && mr.state === 'recording') mr.stop()
      }, 8000)
    } catch {
      setStatus('Mic blocked — use TTS instead.')
    }
  }

  const finish = (word = label) => {
    const trimmed = word.trim() || (photoDataUrl ? 'Photo word' : 'New word')
    const id = `custom-${trimmed.toLowerCase().replace(/\W+/g, '-').slice(0, 24)}-${Date.now().toString(36)}`
    onSave({
      id,
      label: trimmed,
      speak: trimmed,
      emoji: emoji || '💬',
      // morecore is visible at starter age levels (family folders unlock later)
      categoryId: 'morecore',
      partOfSpeech: 'noun',
      mulberryFile,
      photoDataUrl,
      audioDataUrl,
      order: 900 + Math.floor(Math.random() * 50),
      source: 'custom',
    })
  }

  const canSave =
    Boolean(label.trim()) || Boolean(photoDataUrl) || Boolean(mulberryFile)

  return (
    <div className="aac-snap-add" role="dialog" aria-label="Snap and add word">
      <header className="aac-speech-map-head">
        <h2>Snap &amp; Add · step {step}/3</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Photo or type a word → Save now. Voice is optional. Personal words go under More Core; the
        fixed 4×4 core never moves.
      </p>

      <div className="confirm-row" style={{ marginBottom: '0.5rem' }}>
        <label className="btn btn-secondary aac-file-btn">
          📷 Photo
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              void onPhoto(e.target.files?.[0] ?? null)
              setStep(2)
              e.target.value = ''
            }}
          />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canSave}
          onClick={() => finish()}
        >
          Save now
        </button>
      </div>

      {step === 1 ? (
        <div className="aac-snap-step">
          <label className="field-label">
            Word or short phrase
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. splash · Grandma · blue cup"
              autoFocus
            />
          </label>
          <label className="field-label">
            Emoji fallback
            <input value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 4))} />
          </label>
          <div className="confirm-row">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!label.trim()}
              onClick={() => {
                autoMulberry()
                setStep(2)
              }}
            >
              Next — symbol
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!label.trim()}
              onClick={() => {
                autoMulberry()
                finish()
              }}
            >
              Save with auto symbol
            </button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="aac-snap-step">
          {!label.trim() ? (
            <label className="field-label">
              Name this word
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="What should Soft Steps say?"
                autoFocus
              />
            </label>
          ) : null}
          <div className="confirm-row">
            <button type="button" className="btn btn-secondary" onClick={() => autoMulberry()}>
              Match symbol
            </button>
            <label className="btn btn-secondary aac-file-btn">
              Camera / photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => void onPhoto(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <div className="aac-snap-preview" aria-hidden="true">
            {photoDataUrl ? (
              <img src={photoDataUrl} alt="" />
            ) : mulberryFile ? (
              <img src={mulberryUrl(mulberryFile)} alt="" />
            ) : (
              <span className="aac-comm-emoji">{emoji}</span>
            )}
            <strong>{label || '…'}</strong>
          </div>
          {status ? <p className="fine-print">{status}</p> : null}
          <div className="confirm-row">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
              Back
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canSave}
              onClick={() => finish()}
            >
              Save now
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(3)}>
              Add voice…
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="aac-snap-step">
          <label className="field-label">
            Emotion TTS preview
            <select value={mood} onChange={(e) => setMood(e.target.value as AacProsodyMood)}>
              <option value="neutral">Neutral</option>
              <option value="excited">Excited</option>
              <option value="calm">Calm</option>
              <option value="mad">Mad</option>
              <option value="whisper">Whisper</option>
              <option value="question">Question</option>
            </select>
          </label>
          <div className="confirm-row">
            <button type="button" className="btn btn-secondary" onClick={speakPreview}>
              Preview TTS
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                rec.current?.state === 'recording' ? rec.current.stop() : void startMic()
              }
            >
              {rec.current?.state === 'recording' ? 'Stop mic' : 'Mic record'}
            </button>
          </div>
          {audioDataUrl ? <p className="fine-print">Custom audio attached.</p> : null}
          {status ? <p className="fine-print">{status}</p> : null}
          <div className="confirm-row">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(2)}>
              Back
            </button>
            <button type="button" className="btn btn-primary" disabled={!canSave} onClick={() => finish()}>
              Save word
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
