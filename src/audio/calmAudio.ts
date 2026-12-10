import { resolveVoice, styleToProsody, getSpeechPrefs, ensureVoicesLoaded } from './voices'
import { getAudioSensory } from './sensoryAudio'

let ctx: AudioContext | null = null
let drone: { osc: OscillatorNode; gain: GainNode } | null = null

function getCtx() {
  if (!ctx) ctx = new AudioContext()
  return ctx
}

// Warm voice list early (macOS / Chrome load async)
void ensureVoicesLoaded()

export function startSoothingDrone(soundOn: boolean) {
  if (!soundOn) return
  try {
    const audio = getCtx()
    if (audio.state === 'suspended') void audio.resume()
    stopSoothingDrone()
    const { softAudio } = getAudioSensory()
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = 174.61
    gain.gain.value = softAudio ? 0.012 : 0.025
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start()
    drone = { osc, gain }
  } catch {
    /* ignore */
  }
}

export function stopSoothingDrone() {
  try {
    drone?.osc.stop()
  } catch {
    /* ignore */
  }
  drone = null
}

export function softBubblePop(soundOn: boolean) {
  if (!soundOn) return
  try {
    const audio = getCtx()
    if (audio.state === 'suspended') void audio.resume()
    const { softAudio } = getAudioSensory()
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = softAudio ? 420 : 520
    gain.gain.value = softAudio ? 0.018 : 0.04
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + (softAudio ? 0.24 : 0.18))
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start()
    osc.stop(audio.currentTime + (softAudio ? 0.28 : 0.2))
  } catch {
    /* ignore */
  }
}

export type SpeakOverrides = {
  pitch?: number
  rate?: number
  /** 0–1; classroom boost can force full volume */
  volume?: number
  /** Skip soft-audio quieting (noisy classroom AAC) */
  forceFullVolume?: boolean
  /** BCP-47 hint for bilingual TTS (en / es) — OS voice packs limit quality */
  lang?: string
  /** Prefer a specific system voiceURI for this utterance */
  voiceURI?: string
}

/** True when the Web Speech API exists (native WebView maps to AVSpeech / Android TTS). */
export function isSpeechSynthesisAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function'
}

/**
 * Probe whether on-device TTS can speak. Voices may load async on Android;
 * empty voice lists still often speak with the engine default.
 */
export async function probeSpeechSynthesis(): Promise<{
  available: boolean
  voiceCount: number
  note: string
}> {
  if (!isSpeechSynthesisAvailable()) {
    return {
      available: false,
      voiceCount: 0,
      note: 'This device WebView has no speechSynthesis. Soft Steps will still prefer banked voice clips when present.',
    }
  }
  const voices = await ensureVoicesLoaded()
  // Chrome/WebView: resume if a prior page left synthesis paused (common after tab switch).
  try {
    if (window.speechSynthesis.paused) window.speechSynthesis.resume()
  } catch {
    /* ignore */
  }
  return {
    available: true,
    voiceCount: voices.length,
    note:
      voices.length === 0
        ? 'TTS engine present but no voices listed yet — Soft Steps will retry and fall back to the OS default voice. Install a kid/junior voice pack in system settings when possible.'
        : `Found ${voices.length} system voice(s). Soft Steps prefers local / kid-named packs when available.`,
  }
}

/**
 * Soft Steps speech — prefers high-quality / premium system voices,
 * with parent-chosen voice + style when set. Soft-audio mode lowers volume
 * and slows rate for sensory-friendly listening / VoiceOver coexistence.
 * Uses on-device Web Speech (iOS AVSpeech / Android TTS under the hood in WebView).
 */
export function speakText(text: string, soundOn: boolean, overrides?: SpeakOverrides) {
  if (!soundOn || !isSpeechSynthesisAvailable()) return
  const trimmed = text.trim()
  if (!trimmed) return
  try {
    // Android Chrome/WebView can leave speechSynthesis.paused=true after interruptions.
    try {
      if (window.speechSynthesis.paused) window.speechSynthesis.resume()
    } catch {
      /* ignore */
    }
    window.speechSynthesis.cancel()
    const prefs = getSpeechPrefs()
    const prosody = styleToProsody(prefs.style)
    const { softAudio } = getAudioSensory()
    const u = new SpeechSynthesisUtterance(trimmed)
    if (overrides?.lang) u.lang = overrides.lang
    const voice = resolveVoice(overrides?.lang, overrides?.voiceURI)
    if (voice) u.voice = voice
    const pitch = overrides?.pitch ?? prosody.pitch
    const rate = overrides?.rate ?? prosody.rate
    const boost = Boolean(overrides?.forceFullVolume)
    u.pitch = !boost && softAudio ? Math.min(pitch, 1.12) : pitch
    u.rate = !boost && softAudio ? Math.min(rate, 0.86) : rate
    if (typeof overrides?.volume === 'number') {
      u.volume = Math.min(1, Math.max(0, overrides.volume))
    } else if (boost) {
      u.volume = 1
    } else {
      u.volume = softAudio ? 0.7 : 1
    }
    u.onerror = () => {
      // One retry with engine-default voice (drops a missing/remote voiceURI).
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume()
        const retry = new SpeechSynthesisUtterance(trimmed)
        if (overrides?.lang) retry.lang = overrides.lang
        retry.pitch = u.pitch
        retry.rate = u.rate
        retry.volume = u.volume
        window.speechSynthesis.speak(retry)
      } catch {
        /* ignore — visual board still works without TTS */
      }
    }
    // Speak ASAP after cancel — microtask is enough for most engines; avoid a 40ms floor
    // that made Talk board tap-to-speech feel sluggish.
    const kick = () => {
      try {
        if (!window.speechSynthesis.getVoices().length) void ensureVoicesLoaded()
        window.speechSynthesis.speak(u)
      } catch {
        /* ignore */
      }
    }
    if (typeof queueMicrotask === 'function') queueMicrotask(kick)
    else window.setTimeout(kick, 0)
  } catch {
    /* ignore */
  }
}

/** Warm TTS / AudioContext on Talk mount or first gesture — cuts first-tap lag. */
export function warmSpeechEngine() {
  if (!isSpeechSynthesisAvailable()) return
  try {
    if (window.speechSynthesis.paused) window.speechSynthesis.resume()
  } catch {
    /* ignore */
  }
  void ensureVoicesLoaded()
  try {
    // Touch the AudioContext so the first banked clip play isn't gated on resume.
    const audio = getCtx()
    if (audio.state === 'suspended') void audio.resume()
  } catch {
    /* ignore */
  }
}

export type PhonicsProgress = {
  word: string
  letters: string[]
  /** -1 = whole word; otherwise index being highlighted */
  index: number
  phase: 'letter' | 'word' | 'done'
}

/** Speak letters then the whole word (literacy bridge). OS letter names vary by voice. */
export function speakPhonics(
  word: string,
  soundOn: boolean,
  overrides?: SpeakOverrides,
  onProgress?: (p: PhonicsProgress) => void,
) {
  if (!soundOn || !word.trim()) return
  const display = word.trim()
  const letters = display
    .toLowerCase()
    .replace(/[^a-záéíóúüñ]/gi, '')
    .split('')
  if (!letters.length) {
    onProgress?.({ word: display, letters: [], index: -1, phase: 'word' })
    speakText(display, soundOn, overrides)
    window.setTimeout(
      () => onProgress?.({ word: display, letters: [], index: -1, phase: 'done' }),
      600,
    )
    return
  }
  const slow = { ...overrides, rate: Math.min(overrides?.rate ?? 0.85, 0.78) }
  const stepMs = 220
  letters.forEach((letter, i) => {
    window.setTimeout(() => {
      onProgress?.({ word: display, letters, index: i, phase: 'letter' })
      speakText(letter, soundOn, slow)
    }, i * stepMs)
  })
  const wordAt = letters.length * stepMs + 80
  window.setTimeout(() => {
    onProgress?.({ word: display, letters, index: -1, phase: 'word' })
    speakText(display, soundOn, overrides)
  }, wordAt)
  window.setTimeout(
    () => onProgress?.({ word: display, letters, index: -1, phase: 'done' }),
    wordAt + 700,
  )
}

/** Preview helper for Parent tools — always speaks a short sample. */
export function previewVoice(sample = 'Hi! Soft Steps is ready to learn with you.') {
  speakText(sample, true)
}
