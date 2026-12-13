/**
 * On-device-only Web Speech recognition helpers.
 * Soft Steps never enables Mic / Speech Map when the browser would fall back to cloud ASR.
 */

export type SoftStepsSpeechRecog = {
  start: () => void
  stop: () => void
  onresult: ((ev: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null
  onerror: ((ev: { error?: string }) => void) | null
  onend: (() => void) | null
  lang: string
  continuous: boolean
  interimResults: boolean
  /** Chromium on-device flag — required before Soft Steps starts listening */
  processLocally?: boolean
}

type SpeechRecogCtor = new () => SoftStepsSpeechRecog

function speechRecognitionCtor(): SpeechRecogCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecogCtor
    webkitSpeechRecognition?: SpeechRecogCtor
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

/**
 * True only when the engine exposes `processLocally` so Soft Steps can refuse cloud ASR.
 * Browsers without this property commonly route audio to a network service — Mic stays off.
 */
export function supportsOnDeviceSpeechRecognition(): boolean {
  const Ctor = speechRecognitionCtor()
  if (!Ctor) return false
  try {
    const probe = new Ctor()
    return 'processLocally' in probe
  } catch {
    return false
  }
}

export const ON_DEVICE_SPEECH_UNAVAILABLE_COPY =
  'On-device speech recognition is not available here. Soft Steps will not use cloud speech — type instead, or use Speak on Talk for on-device TTS.'

/**
 * Create a recognition instance locked to on-device processing.
 * Returns null when the platform cannot guarantee on-device ASR (no silent cloud fallback).
 */
export function createOnDeviceSpeechRecognition(): SoftStepsSpeechRecog | null {
  if (!supportsOnDeviceSpeechRecognition()) return null
  const Ctor = speechRecognitionCtor()
  if (!Ctor) return null
  try {
    const recog = new Ctor()
    recog.processLocally = true
    return recog
  } catch {
    return null
  }
}
