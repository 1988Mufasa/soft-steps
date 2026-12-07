import { useEffect, useRef, useState } from 'react'
import {
  matchSpeechMap,
  uidTherapist,
  type AacSpeechMapEntry,
} from '../data/aacTherapist'
import type { AacBoardLang } from '../data/aacI18n'

type Props = {
  map: AacSpeechMapEntry[]
  onChange: (next: AacSpeechMapEntry[]) => void
  onMatched: (entry: AacSpeechMapEntry) => void
  onClose: () => void
  /** ASR language tracks Talk board EN/ES */
  boardLang?: AacBoardLang
}

type Recog = {
  start: () => void
  stop: () => void
  onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null
  onerror: ((ev: { error?: string }) => void) | null
  onend: (() => void) | null
  lang: string
  continuous: boolean
  interimResults: boolean
}

function getRecog(): Recog | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => Recog
    webkitSpeechRecognition?: new () => Recog
  }
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition
  return Ctor ? new Ctor() : null
}

/**
 * Hybrid voice → AAC: local Web Speech Recognition when available.
 * Grown-ups teach approximation → clear phrase maps (on-device only).
 */
export function AacSpeechMapPanel({
  map,
  onChange,
  onMatched,
  onClose,
  boardLang = 'en',
}: Props) {
  const [supported, setSupported] = useState(true)
  const [listening, setListening] = useState(false)
  const [lastHeard, setLastHeard] = useState('')
  const [hear, setHear] = useState('')
  const [say, setSay] = useState('')
  const [status, setStatus] = useState('')
  const recogRef = useRef<Recog | null>(null)

  useEffect(() => {
    setSupported(Boolean(getRecog()))
  }, [])

  const stopListen = () => {
    try {
      recogRef.current?.stop()
    } catch {
      /* ignore */
    }
    setListening(false)
  }

  const startListen = () => {
    const recog = getRecog()
    if (!recog) {
      setSupported(false)
      setStatus('Speech recognition is not available on this device/browser.')
      return
    }
    recogRef.current = recog
    recog.lang = boardLang === 'es' ? 'es-ES' : 'en-US'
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
      setStatus(ev.error === 'not-allowed' ? 'Mic permission denied.' : `Listen error: ${ev.error ?? 'unknown'}`)
      setListening(false)
    }
    recog.onend = () => setListening(false)
    try {
      recog.start()
      setListening(true)
      setStatus('Listening…')
    } catch {
      setStatus('Could not start listening.')
      setListening(false)
    }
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
        Maps a kid’s approximation to a clear phrase Soft Steps speaks. Recognition uses the
        device/browser engine when available — Soft Steps does <strong>not</strong> upload or train
        on the child’s voice. Offline phones may not support recognition.
      </p>
      {!supported ? (
        <p className="aac-setup-hint" role="status">
          Web Speech Recognition is unsupported here. You can still teach typed maps below; use
          Speak on Talk for clear TTS output.
        </p>
      ) : (
        <div className="confirm-row">
          <button
            type="button"
            className={`btn ${listening ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => (listening ? stopListen() : startListen())}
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
