import { useEffect, useState } from 'react'
import { previewVoice } from '../audio/calmAudio'
import {
  ensureVoicesLoaded,
  kidVoiceOsLimitNote,
  type VoiceOption,
  type VoiceStyle,
} from '../audio/voices'

type Props = {
  voiceURI: string
  voiceStyle: VoiceStyle
  onChange: (next: { voiceURI: string; voiceStyle: VoiceStyle }) => void
}

const STYLES: { id: VoiceStyle; label: string; blurb: string }[] = [
  { id: 'child', label: 'Kid-friendly', blurb: 'Warmer pitch, moderate rate (ages 3–13)' },
  { id: 'gentle', label: 'Gentle', blurb: 'Softer and slower' },
  { id: 'clear', label: 'Clear', blurb: 'Natural & easy to hear' },
]

export function VoicePicker({ voiceURI, voiceStyle, onChange }: Props) {
  const [voices, setVoices] = useState<VoiceOption[]>([])

  useEffect(() => {
    let cancelled = false
    void ensureVoicesLoaded().then((list) => {
      if (!cancelled) setVoices(list)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const high = voices.filter((v) => v.quality === 'high')
  const good = voices.filter((v) => v.quality === 'good')
  const basic = voices.filter((v) => v.quality === 'basic')
  const kidFirst = [...voices].sort((a, b) => Number(b.kidLikely) - Number(a.kidLikely) || b.score - a.score)
  const shown = (kidFirst.length ? kidFirst : [...high, ...good, ...basic]).slice(0, 28)
  const limitNote = kidVoiceOsLimitNote(voices)

  return (
    <div className="voice-picker">
      <p>
        Soft Steps uses on-device Web Speech (iOS AVSpeech / Android TTS / Mac voices). It prefers
        child or junior voices by name when the OS has them, then raises pitch slightly for a warm
        kid-friendly sound.
      </p>

      <div className="toggle-row wrap">
        {STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`chip ${voiceStyle === s.id ? 'is-active' : ''}`}
            onClick={() => onChange({ voiceURI, voiceStyle: s.id })}
          >
            {s.label}
          </button>
        ))}
      </div>
      <p className="fine-print">Style: {STYLES.find((s) => s.id === voiceStyle)?.blurb}</p>

      <label className="voice-select-label" htmlFor="soft-steps-voice">
        Voice
      </label>
      <select
        id="soft-steps-voice"
        className="voice-select"
        value={voiceURI}
        onChange={(e) => onChange({ voiceURI: e.target.value, voiceStyle })}
      >
        <option value="">Auto — kid/warm best on this device</option>
        {shown.map((v) => (
          <option key={v.uri} value={v.uri}>
            {v.kidLikely ? '🧒 ' : v.quality === 'high' ? '★ ' : ''}
            {v.name} ({v.lang})
          </option>
        ))}
      </select>

      <div className="confirm-row">
        <button type="button" className="btn btn-primary" onClick={() => previewVoice()}>
          Preview voice
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => onChange({ voiceURI: '', voiceStyle: 'child' })}
        >
          Reset to auto kid
        </button>
      </div>

      <p className="fine-print">{limitNote}</p>
      <p className="fine-print">
        Mac: System Settings → Accessibility → Spoken Content → Manage Voices (Enhanced/Premium).
        Soft Steps cannot install OS voices or true age-morphing — only pitch, rate, and voice pack
        selection.
      </p>
    </div>
  )
}
