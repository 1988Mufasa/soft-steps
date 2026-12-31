import { expectSystemDialog } from '../security/backgroundSession'
import { useEffect, useRef, useState } from 'react'
import {
  matchSpeechMap,
  uidTherapist,
  type AacSpeechMapEntry,
} from '../data/aacTherapist'
import type { AacBoardLang } from '../data/aacI18n'
import {
  confirmOnDeviceSpeechAvailable,
  createOnDeviceSpeechRecognition,
  ON_DEVICE_SPEECH_UNAVAILABLE_COPY,
  supportsOnDeviceSpeechRecognition,
  type SoftStepsSpeechRecog,
} from '../native/speechRecognition'

type Props = {
  map: AacSpeechMapEntry[]
  onChange: (next: AacSpeechMapEntry[]) => void
  onMatched: (entry: AacSpeechMapEntry) => void
  onClose: () => void
  /** ASR language tracks Talk board EN/ES */
  boardLang?: AacBoardLang
}

/**
 * Hybrid voice → AAC: on-device Web Speech Recognition only when the platform supports it.
 * Soft Steps disables Listen when cloud ASR would be required — typed maps still work.
 */
export function AacSpeechMapPanel({
  map,
  onChange,
  onMatched,
  onClose,
  boardLang = 'en',
}: Props) {
  const [supported, setSupported] = useState(() => supportsOnDeviceSpeechRecognition())
  const [listening, setListening] = useState(false)
  const [lastHeard, setLastHeard] = useState('')
  const [hear, setHear] = useState('')
  const [say, setSay] = useState('')
  const [status, setStatus] = useState('')
  const recogRef = useRef<SoftStepsSpeechRecog | null>(null)
  const recogLang = boardLang === 'es' ? 'es-ES' : 'en-US'

  useEffect(() => {
    let cancelled = false
    void confirmOnDeviceSpeechAvailable(recogLang).then((ok) => {
      if (!cancelled) setSupported(ok)
    })
    return () => {
      cancelled = true
    }
  }, [recogLang])

  const stopListen = () => {
    try {
      recogRef.current?.stop()
    } catch {
      /* ignore */
    }
    setListening(false)
  }

  const startListen = () => {
    void (async () => {
    const recog = createOnDeviceSpeechRecognition()
    if (!recog) {
      setSupported(false)
      setStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
      return
    }
    if (!(await confirmOnDeviceSpeechAvailable(recogLang))) {
      setSupported(false)
      setStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
      return
    }
    recogRef.current = recog
    recog.lang = recogLang
    recog.continuous = false
    recog.interimResults = false
    recog.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript ?? ''
      setLastHeard(transcript)
      const hit = matchSpeechMap(transcript, map)
      if (hit) {
        setStatus(`Matched “${hit.hear}” → ${hit.say}`)
        onMatched(hit)
      } else {
        setStatus(`Heard “${transcript}” — no map yet. Add one below.`)
        setHear(transcript.trim().toLowerCase())
      }
    }
    recog.onerror = (ev) => {
      setListening(false)
      if (ev.error === 'not-allowed') {
        setStatus('Mic permission denied.')
      } else {
        setSupported(false)
        setStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
      }
    }
    recog.onend = () => setListening(false)
    try {
      expectSystemDialog()
      recog.start()
      setListening(true)
      setStatus('Listening on-device…')
    } catch {
      setSupported(false)
      setStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
      setListening(false)
    }
    })()
  }

  const addEntry = () => {
    if (!hear.trim() || !say.trim()) return
    const entry: AacSpeechMapEntry = {
      id: uidTherapist('sm'),
      hear: hear.trim(),
      say: say.trim(),
      emoji: '🗣️',
    }
    onChange([entry, ...map].slice(0, 40))
    setHear('')
    setSay('')
    setStatus('Saved map entry (on this device only).')
  }

  return (
    <div className="aac-speech-map" role="dialog" aria-label="Speech to AAC map">
      <header className="aac-speech-map-head">
        <h2>Speech → AAC</h2>
        <button type="button" className="btn btn-ghost" onClick={() => { stopListen(); onClose() }}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Maps a kid’s approximation to a clear phrase Soft Steps speaks. Listening uses{' '}
        <strong>on-device</strong> speech recognition only when the browser/OS supports it. Soft Steps
        does <strong>not</strong> fall back to cloud speech and does not upload or train on the
        child’s voice. You can always teach typed maps below.
      </p>
      {!supported ? (
        <p className="aac-setup-hint" role="status" data-testid="aac-speech-map-unavailable">
          {ON_DEVICE_SPEECH_UNAVAILABLE_COPY} You can still teach typed maps below; use Speak on Talk
          for clear TTS output.
        </p>
      ) : (
        <div className="confirm-row">
          <button
            type="button"
            className={`btn ${listening ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => (listening ? stopListen() : startListen())}
            data-testid="aac-speech-map-listen"
          >
            {listening ? 'Stop' : 'Listen'}
          </button>
          {lastHeard ? <span className="fine-print">Last heard: {lastHeard}</span> : null}
        </div>
      )}
      {status ? (
        <p className="fine-print" role="status">
          {status}
        </p>
      ) : null}

      <h3 className="dash-subhead">Teach a map</h3>
      <label className="field-label">
        Approximation (what you hear)
        <input value={hear} onChange={(e) => setHear(e.target.value)} maxLength={40} />
      </label>
      <label className="field-label">
        Clear phrase Soft Steps says
        <input value={say} onChange={(e) => setSay(e.target.value)} maxLength={80} />
      </label>
      <button type="button" className="btn btn-secondary" onClick={addEntry}>
        Save map
      </button>

      <ul className="aac-speech-map-list">
        {map.map((e) => (
          <li key={e.id}>
            <strong>
              {e.emoji} “{e.hear}” → {e.say}
            </strong>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onChange(map.filter((x) => x.id !== e.id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
