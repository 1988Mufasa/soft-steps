import { useRef, useState } from 'react'
import type { AacButton, AacPrefs } from '../data/aacPresets'
import { mulberryUrl, resolveMulberryFileSync } from '../data/mulberrySymbols'
import mulberryLookup from '../data/mulberry-lookup.json'
import { speakText } from '../audio/calmAudio'
import { prosodyOverrides, type AacProsodyMood } from '../data/aacTherapist'

type Props = {
  prefs: AacPrefs
  soundOn: boolean
  onSave: (button: Omit<AacButton, 'order' | 'source'> & { order?: number; source?: 'custom' }) => void
  onClose: () => void
}

/**
 * Zero-friction 3-step Snap & Add — type → Mulberry or photo → TTS / emotion / mic.
 * New words land in a custom fringe folder; core slots never move.
 */
export function AacSnapAddWizard({ prefs, soundOn, onSave, onClose }: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [label, setLabel] = useState('')
  const [emoji, setEmoji] = useState('💬')
  const [mulberryFile, setMulberryFile] = useState<string | undefined>()
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>()
  const [audioDataUrl, setAudioDataUrl] = useState<string | undefined>()
  const [mood, setMood] = useState<AacProsodyMood>(prefs.prosodyMood ?? 'neutral')
  const [status, setStatus] = useState('')
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  const speakPreview = () => {
    const o = prosodyOverrides(mood, prefs.speechPitch, prefs.speechRate)
    speakText(label || 'Hello', soundOn, {
      pitch: o.pitch,
      rate: o.rate,
      volume: o.volume,
    })
  }

  const autoMulberry = () => {
    const file =
      resolveMulberryFileSync(label, mulberryLookup.byKey) ||
      resolveMulberryFileSync(label.trim().toLowerCase(), mulberryLookup.byKey)
    if (file) {
      setMulberryFile(file)
      setPhotoDataUrl(undefined)
      setStatus(`Mulberry symbol: ${file}`)
    } else {
      setStatus('No Mulberry match — take a photo or keep emoji.')
    }
  }

  const onPhoto = async (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result)
        setMulberryFile(undefined)
        setStatus('Photo attached (stored on device only).')
      }
    }
    reader.readAsDataURL(file)
  }

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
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

  const finish = () => {
    const id = `custom-${label.toLowerCase().replace(/\W+/g, '-').slice(0, 24)}-${Date.now().toString(36)}`
    onSave({
      id,
      label: label.trim() || 'New word',
      speak: label.trim() || 'New word',
      emoji: emoji || '💬',
      categoryId: 'family',
      partOfSpeech: 'noun',
      mulberryFile,
      photoDataUrl,
      audioDataUrl,
      order: 900 + Math.floor(Math.random() * 50),
      source: 'custom',
    })
  }

  return (
    <div className="aac-snap-add" role="dialog" aria-label="Snap and add word">
      <header className="aac-speech-map-head">
        <h2>Snap &amp; Add · step {step}/3</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">Adds a fringe word only — core motor-planning slots never move.</p>

      {step === 1 ? (
        <div className="aac-snap-step">
          <label className="field-label">
            Word or short phrase
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. splash"
              autoFocus
            />
          </label>
          <label className="field-label">
            Emoji fallback
            <input value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 4))} />
          </label>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!label.trim()}
            onClick={() => {
              autoMulberry()
              setStep(2)
            }}
          >
            Next — symbol
          </button>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="aac-snap-step">
          <div className="confirm-row">
            <button type="button" className="btn btn-secondary" onClick={autoMulberry}>
              Auto Mulberry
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
            <strong>{label}</strong>
          </div>
          {status ? <p className="fine-print">{status}</p> : null}
          <div className="confirm-row">
            <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
              Back
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setStep(3)}>
              Next — voice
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
              onClick={() => (rec.current?.state === 'recording' ? rec.current.stop() : void startMic())}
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
            <button type="button" className="btn btn-primary" onClick={finish}>
              Save word
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
