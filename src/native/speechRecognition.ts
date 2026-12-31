/**
 * On-device-only Web Speech recognition helpers.
 * Soft Steps never enables Mic / Speech Map when the browser would fall back to cloud ASR.
 */
import { Capacitor } from '@capacitor/core'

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

type SpeechAvailability = 'unavailable' | 'downloadable' | 'downloading' | 'available'

type SpeechRecogCtor = (new () => SoftStepsSpeechRecog) & {
  available?: (opts: { langs: string[]; processLocally?: boolean }) => Promise<SpeechAvailability>
}

function speechRecognitionCtor(): SpeechRecogCtor | null {
  // WebKit lacks processLocally, so Mic was already unavailable on iOS. This guard keeps it off
  // because the iOS app ships no speech-recognition usage string.
  if (Capacitor.getPlatform() === 'ios') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecogCtor
    webkitSpeechRecognition?: SpeechRecogCtor
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

function lockProcessLocally(recog: SoftStepsSpeechRecog): boolean {
  if (!('processLocally' in recog)) return false
  try {
    recog.processLocally = true
  } catch {
    return false
  }
  // Property presence is not enough — refuse if the engine ignores the flag.
  return recog.processLocally === true
}

/**
 * True only when the engine exposes `processLocally` and honors `processLocally = true`.
 * Browsers without this commonly route audio to a network service — Mic stays off.
 * Call `confirmOnDeviceSpeechAvailable` before start() when the availability API exists.
 */
export function supportsOnDeviceSpeechRecognition(): boolean {
  const Ctor = speechRecognitionCtor()
  if (!Ctor) return false
  try {
    return lockProcessLocally(new Ctor())
  } catch {
    return false
  }
}

/**
 * Playwright's Chromium headless shell kills the renderer when a page calls
 * `SpeechRecognition.available({ processLocally: true })` (missing OnDeviceSpeechRecognition
 * binder). Skip that query under WebDriver outside Vitest; processLocally lock still applies.
 * Real iPad / Android / desktop Chrome still run the availability check.
 */
function shouldQueryOnDeviceAvailabilityApi(): boolean {
  try {
    if (import.meta.env.MODE === 'test') return true
    return !navigator.webdriver
  } catch {
    return true
  }
}

/**
 * Prove on-device ASR is actually usable. When `SpeechRecognition.available` exists,
 * Soft Steps requires status `available` with `processLocally: true` — not downloadable
 * (that would need a network pack install). Never falls back to cloud recognition.
 */
export async function confirmOnDeviceSpeechAvailable(lang = 'en-US'): Promise<boolean> {
  if (!supportsOnDeviceSpeechRecognition()) return false
  const Ctor = speechRecognitionCtor()
  if (!Ctor) return false
  if (typeof Ctor.available !== 'function') {
    // No availability API: require the engine to honor processLocally (already probed).
    return true
  }
  if (!shouldQueryOnDeviceAvailabilityApi()) {
    return true
  }
  try {
    const status = await Ctor.available({ langs: [lang], processLocally: true })
    return status === 'available'
  } catch {
    return false
  }
}

export const ON_DEVICE_SPEECH_UNAVAILABLE_COPY =
  'On-device speech recognition is not available here. Soft Steps will not use cloud speech — type instead, or use Speak on Talk for on-device TTS.'

/**
 * Create a recognition instance locked to on-device processing.
 * Returns null when the platform cannot guarantee on-device ASR (no silent cloud fallback).
 * Callers must still `await confirmOnDeviceSpeechAvailable(lang)` before start().
 */
export function createOnDeviceSpeechRecognition(): SoftStepsSpeechRecog | null {
  if (!supportsOnDeviceSpeechRecognition()) return null
  const Ctor = speechRecognitionCtor()
  if (!Ctor) return null
  try {
    const recog = new Ctor()
    if (!lockProcessLocally(recog)) return null
    return recog
  } catch {
    return null
  }
}
