import { softBubblePop, speakText, type SpeakOverrides } from './calmAudio'
import type { AacButton, AacPrefs } from '../data/aacPresets'
import { prosodyOverrides } from '../data/aacTherapist'
import { pickVoiceForBand, prosodyForVoiceBand } from './voices'

let activeClip: HTMLAudioElement | null = null
let boostCtx: AudioContext | null = null

function stopClip() {
  if (!activeClip) return
  try {
    activeClip.pause()
    activeClip.currentTime = 0
  } catch {
    /* ignore */
  }
  activeClip = null
}

export type SpeakAacOpts = SpeakOverrides & {
  /** Soft exploratory volume (Babble) — Speak path should pass full:true instead */
  babble?: boolean
  /** Force TTS even when a custom clip exists (phonics / bilingual label swap) */
  forceTts?: boolean
  /** Spoken text override (localized label) */
  text?: string
}

function aacSpeakOpts(prefs: AacPrefs, extra?: SpeakAacOpts): SpeakOverrides {
  const bandProsody = prosodyForVoiceBand(prefs.voiceAgeBand)
  // Blend grown-up pitch/rate prefs with warm kid-band defaults (never drop below band warmth for young/child)
  const basePitch = Math.max(prefs.speechPitch, bandProsody.pitch * 0.92)
  const baseRate = Math.min(prefs.speechRate, bandProsody.rate * 1.05)
  const mood = prosodyOverrides(
    prefs.prosodyMood ?? 'neutral',
    basePitch,
    baseRate,
  )
  const langPrefix = prefs.boardLang === 'es' ? 'es' : 'en'
  const lang = extra?.lang ?? (langPrefix === 'es' ? 'es-ES' : 'en-US')
  const voiceURI =
    extra?.voiceURI ?? pickVoiceForBand(prefs.voiceAgeBand, langPrefix)?.voiceURI
  const babble = Boolean(extra?.babble) && !extra?.forceFullVolume && !prefs.classroomVolumeBoost
  return {
    pitch: extra?.pitch ?? mood.pitch,
    rate: extra?.rate ?? mood.rate,
    forceFullVolume: extra?.forceFullVolume ?? prefs.classroomVolumeBoost,
    volume:
      extra?.volume ??
      (prefs.classroomVolumeBoost || extra?.forceFullVolume
        ? 1
        : babble
          ? Math.min(0.35, mood.volume)
          : mood.volume),
    lang,
    voiceURI,
  }
}

/** Play a custom clip; classroom boost routes through a GainNode > 1. */
function playClip(
  dataUrl: string,
  prefs: AacPrefs,
  fallbackText: string,
  opts?: SpeakAacOpts,
) {
  stopClip()
  try {
    window.speechSynthesis?.cancel()
  } catch {
    /* ignore */
  }

  const audio = new Audio(dataUrl)
  activeClip = audio
  const babble = Boolean(opts?.babble) && !prefs.classroomVolumeBoost && !opts?.forceFullVolume
  const elementVol = babble ? 0.35 : 1

  if (prefs.classroomVolumeBoost) {
    try {
      if (!boostCtx) boostCtx = new AudioContext()
      if (boostCtx.state === 'suspended') void boostCtx.resume()
      const src = boostCtx.createMediaElementSource(audio)
      const gain = boostCtx.createGain()
      // Mild boost for noisy rooms (clips stay under clipping threshold)
      gain.gain.value = 1.55
      src.connect(gain)
      gain.connect(boostCtx.destination)
      void audio.play().catch(() => {
        speakText(fallbackText, true, aacSpeakOpts(prefs, opts))
      })
      return
    } catch {
      // Fall through to element volume
    }
  }

  audio.volume = elementVol
  void audio.play().catch(() => {
    speakText(fallbackText, true, aacSpeakOpts(prefs, opts))
  })
}

/** Prefer custom recorded voice; else on-device TTS with AAC pitch/rate + age-band voice. */
export function speakAacButton(
  btn: AacButton,
  soundOn: boolean,
  prefs: AacPrefs,
  opts?: SpeakAacOpts,
) {
  if (!soundOn) return
  if (prefs.tapSounds) softBubblePop(true)

  const text = (opts?.text || btn.speak || btn.label).trim()
  if (btn.audioDataUrl && !opts?.forceTts) {
    playClip(btn.audioDataUrl, prefs, text, opts)
    return
  }

  speakText(text, true, aacSpeakOpts(prefs, opts))
}

export function speakAacSentence(buttons: AacButton[], soundOn: boolean, prefs: AacPrefs) {
  if (!soundOn || !buttons.length) return
  const text = buttons.map((b) => b.speak || b.label).join(' ')
  speakText(text, true, aacSpeakOpts(prefs))
}

export function speakAboutMe(text: string, soundOn: boolean, prefs: AacPrefs) {
  speakText(text.trim(), soundOn, {
    ...aacSpeakOpts(prefs),
    rate: Math.min(prefs.speechRate, 0.95),
  })
}

/** Quick attention / “Excuse me — look!” across the room. */
export function speakAttention(phrase: string, soundOn: boolean, prefs: AacPrefs) {
  if (!soundOn) return
  stopClip()
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.value = prefs.classroomVolumeBoost ? 0.22 : 0.12
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
    osc.stop(ctx.currentTime + 0.38)
    window.setTimeout(() => void ctx.close().catch(() => undefined), 500)
  } catch {
    /* chime optional */
  }
  speakText((phrase || 'Excuse me! Look!').trim(), true, {
    pitch: Math.min(prefs.speechPitch + 0.1, 1.5),
    rate: Math.max(prefs.speechRate, 0.95),
    forceFullVolume: true,
    volume: 1,
  })
  try {
    navigator.vibrate?.([80, 40, 80])
  } catch {
    /* ignore */
  }
}
