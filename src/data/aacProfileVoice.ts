/**
 * Per-child Speak rate / volume — persists on the kid profile (grown-up gated defaults).
 */

export type KidAacVoice = {
  /** Web Speech / clip rate 0.6–1.2 */
  speechRate: number
  /** 0.35–1 Speak volume (classroom boost still forces full) */
  speechVolume: number
}

export const DEFAULT_KID_AAC_VOICE: KidAacVoice = {
  speechRate: 0.92,
  speechVolume: 1,
}

export function clampSpeechRate(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_KID_AAC_VOICE.speechRate
  return Math.min(1.2, Math.max(0.6, n))
}

export function clampSpeechVolume(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_KID_AAC_VOICE.speechVolume
  return Math.min(1, Math.max(0.35, n))
}

export function normalizeKidAacVoice(
  raw?: Partial<KidAacVoice> | null,
  fallback?: Partial<KidAacVoice> | null,
): KidAacVoice {
  return {
    speechRate: clampSpeechRate(
      raw?.speechRate ?? fallback?.speechRate ?? DEFAULT_KID_AAC_VOICE.speechRate,
    ),
    speechVolume: clampSpeechVolume(
      raw?.speechVolume ?? fallback?.speechVolume ?? DEFAULT_KID_AAC_VOICE.speechVolume,
    ),
  }
}
