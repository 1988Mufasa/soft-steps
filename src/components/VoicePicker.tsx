import { useEffect, useMemo, useState } from 'react'
import { previewVoice } from '../audio/calmAudio'
import {
  ensureVoicesLoaded,
  kidVoiceOsLimitNote,
  type VoiceGenderHint,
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
  const [genderFilter, setGenderFilter] = useState<VoiceGenderHint | 'any'>('any')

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
    let list = voices
    if (voiceRegion === 'es') {
      list = list.filter((v) => v.region === 'ES' || v.lang.toLowerCase().startsWith('es'))
    } else if (voiceRegion === 'en-GB') {
      list = list.filter((v) => v.region === 'GB' || v.lang.toLowerCase().includes('en-gb'))
    } else if (voiceRegion === 'en-AU') {
      list = list.filter((v) => v.region === 'AU' || v.lang.toLowerCase().includes('en-au'))
    } else if (voiceRegion === 'en-US') {
      list = list.filter(
        (v) =>
          v.region === 'US' ||
          v.lang.toLowerCase().includes('en-us') ||
          (v.lang.toLowerCase().startsWith('en') && v.region !== 'GB' && v.region !== 'AU'),
      )
    }
    if (genderFilter !== 'any') {
      list = list.filter((v) => v.gender === genderFilter || v.gender === 'neutral')
    }
    return list
  }, [voices, voiceRegion, genderFilter])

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
        age-matched packs when installed (young / child / teen / adult bands on Talk), then
        gender/region filters from the OS name list. Soft Steps cannot ship true aging voices —
        record a family clip in Voice banking for a personal match.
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

      <p className="field-label">Gender (best-effort from OS names)</p>
      <div className="toggle-row wrap" role="radiogroup" aria-label="Voice gender filter">
        {(
          [
            ['any', 'Any'],
            ['feminine', 'Feminine'],
            ['masculine', 'Masculine'],
            ['neutral', 'Neutral / unknown'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={genderFilter === id}
            className={`chip ${genderFilter === id ? 'is-active' : ''}`}
            onClick={() => setGenderFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="fine-print">
        Filters are name heuristics only — many OS packs omit gender. Prefer Voice banking for a
        true personal / family voice.
      </p>

      <label className="voice-select-label" htmlFor="soft-steps-voice">
        Voice
      </label>
      <select
        id="soft-steps-voice"
        className="voice-select"
        value={voiceURI}
        onChange={(e) => onChange({ voiceURI: e.target.value, voiceStyle, voiceRegion })}
      >
        <option value="">Auto — age/warm best on this device</option>
        {shown.map((v) => (
          <option key={v.uri} value={v.uri}>
            {v.kidLikely ? '🧒 ' : v.quality === 'high' ? '★ ' : ''}
            {v.name} ({v.lang}
            {v.gender !== 'neutral' ? ` · ${v.gender}` : ''})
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
