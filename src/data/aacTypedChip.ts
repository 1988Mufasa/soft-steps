/**
 * Synthetic sentence-strip chips from the dual-mode keyboard.
 * Same AacButton shape so Speak / history / save phrase keep working.
 */

import type { AacButton } from './aacPresets'

export function typedWordChip(word: string): AacButton {
  const label = word.trim()
  const id = `typed:${label.toLowerCase()}`
  return {
    id,
    label,
    speak: label,
    emoji: '',
    categoryId: 'core',
    partOfSpeech: 'misc',
    order: 0,
    source: 'custom',
  }
}

export function typedPhraseChips(phrase: string): AacButton[] {
  return phrase
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => typedWordChip(w))
}

export function isTypedChip(btn: AacButton): boolean {
  return btn.id.startsWith('typed:')
}

/** Whether strip / tile should hide symbol art for this button. */
export function shouldShowSymbol(
  btn: AacButton,
  stripShowSymbols: boolean,
  textOnlyButtonIds: string[],
  symbolDisplay: 'cartoon' | 'photos' | 'text' = 'cartoon',
): boolean {
  if (isTypedChip(btn)) return false
  if (symbolDisplay === 'text') return false
  if (!stripShowSymbols) return false
  if (textOnlyButtonIds.includes(btn.id)) return false
  // photos mode without a photo → text fallback (no symbol)
  if (symbolDisplay === 'photos' && !btn.photoDataUrl) return false
  return true
}
