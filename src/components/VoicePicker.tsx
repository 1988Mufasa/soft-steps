import { useEffect, useMemo, useState } from 'react'
import { previewVoice } from '../audio/calmAudio'
import {
  ensureVoicesLoaded,
  kidVoiceOsLimitNote,
  type VoiceOption,
  type VoiceStyle,
} from '../audio/voices'
import { AAC_VOICE_REGIONS, type AacVoiceRegion } from '../data/aacPresets'

type Props = {
  voiceURI: string
  voiceStyle: VoiceStyle
  voiceRegion?: AacVoiceRegion
  onChange: (next: {
    voiceURI: string
    voiceStyle: VoiceStyle
    voiceRegion?: AacVoiceRegion
  }) => void
}

const STYLES: { id: VoiceStyle; label: string; blurb: string }[] = [
  { id: 'child', label: 'Kid-aged', blurb: 'Warmer pitch, moderate rate (ages 3–13)' },
  { id: 'expressive', label: 'Expressive', blurb: 'Slightly brighter — still Web Speech limits' },
  { id: 'gentle', label: 'Gentle', blurb: 'Softer and slower' },
  { id: 'clear', label: 'Clear', blurb: 'Natural & easy to hear' },
]

export function VoicePicker({ voiceURI, voiceStyle, voiceRegion = 'auto', onChange }: Props) {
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

  const filtered = useMemo(() => {
    if (voiceRegion === 'auto') return voices
    if (voiceRegion === 'es') {
      return voices.filter((v) => v.region === 'ES' || v.lang.toLowerCase().startsWith('es'))
    }
    if (voiceRegion === 'en-GB') {
      return voices.filter((v) => v.region === 'GB' || v.lang.toLowerCase().includes('en-gb'))
    }
    if (voiceRegion === 'en-AU') {
      return voices.filter((v) => v.region === 'AU' || v.lang.toLowerCase().includes('en-au'))
    }
    return voices.filter(
      (v) =>
        v.region === 'US' ||
        v.lang.toLowerCase().includes('en-us') ||
        (v.lang.toLowerCase().startsWith('en') && v.region !== 'GB' && v.region !== 'AU'),
    )
  }, [voices, voiceRegion])

  const kidFirst = [...filtered].sort(
    (a, b) => Number(b.kidLikely) - Number(a.kidLikely) || b.score - a.score,
  )
  const shown = kidFirst.slice(0, 28)
  const limitNote = kidVoiceOsLimitNote(voices)
  const regionEmpty = voiceRegion !== 'auto' && filtered.length === 0

  return (
    <div className="voice-picker">
      <p>
        Soft Steps uses on-device Web Speech (iOS AVSpeech / Android TTS / Mac voices). It prefers
        child or junior voices when the OS has them, then raises pitch for a warm kid-aged sound.
        Regional and expressive picks only work if that pack is installed.
      </p>

      <p className="field-label">Age / tone</p>
      <div className="toggle-row wrap">
        {STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`chip ${voiceStyle === s.id ? 'is-active' : ''}`}
            onClick={() => onChange({ voiceURI, voiceStyle: s.id, voiceRegion })}
          >
            {s.label}
          </button>
        ))}
      </div>
      <p className="fine-print">Style: {STYLES.find((s) => s.id === voiceStyle)?.blurb}</p>

      <p className="field-label">Region (OS packs)</p>
      <div className="toggle-row wrap" role="radiogroup" aria-label="Voice region">
        {AAC_VOICE_REGIONS.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={voiceRegion === r.id}
            className={`chip ${voiceRegion === r.id ? 'is-active' : ''}`}
            onClick={() => onChange({ voiceURI: '', voiceStyle, voiceRegion: r.id })}
          >
            {r.label}
          </button>
        ))}
      </div>
      {regionEmpty ? (
        <p className="fine-print" role="status">
          No matching regional pack on this device — falling back to Auto. Install the voice in OS
          settings, then reopen Soft Steps.
        </p>
      ) : null}

      <label className="voice-select-label" htmlFor="soft-steps-voice">
        Voice
      </label>
      <select
        id="soft-steps-voice"
        className="voice-select"
        value={voiceURI}
        onChange={(e) => onChange({ voiceURI: e.target.value, voiceStyle, voiceRegion })}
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
          onClick={() => onChange({ voiceURI: '', voiceStyle: 'child', voiceRegion: 'auto' })}
        >
          Reset to auto kid
        </button>
      </div>

      <p className="fine-print">{limitNote}</p>
      <p className="fine-print">
        Mac: System Settings → Accessibility → Spoken Content → Manage Voices. iOS: Accessibility →
        Spoken Content → Voices. Android: Settings → System → Languages → Text-to-speech. Soft Steps
        cannot install OS voices or true age-morphing — only pitch, rate, region filter, and voice
        bank clips.
      </p>
    </div>
  )
}
