import { describe, expect, it } from 'vitest'
import {
  CONTEXTUAL_PROMPT_SENTENCE_THRESHOLD,
  DEFAULT_CONTEXTUAL_PROMPTS,
  shouldOfferContextualPrompts,
  shouldShowGuidedAccessPrompt,
  shouldShowPersonalizationPrompt,
  shouldShowTuningAccessPrompt,
} from './aacContextualPrompts'
import {
  createDefaultAacLibrary,
  resolveAacVisual,
  type AacButton,
} from './aacPresets'
import { applyOnboardingPresetToLibrary } from './aacOnboardingPresets'
import { shouldShowSymbol } from './aacTypedChip'

describe('contextual prompts threshold', () => {
  it('documents the spoken-sentence gate at 3', () => {
    expect(CONTEXTUAL_PROMPT_SENTENCE_THRESHOLD).toBe(3)
    expect(shouldOfferContextualPrompts(2)).toBe(false)
    expect(shouldOfferContextualPrompts(3)).toBe(true)
  })

  it('shows each prompt once until dismissed (or guided shown)', () => {
    const base = { ...DEFAULT_CONTEXTUAL_PROMPTS }
    expect(shouldShowGuidedAccessPrompt(3, base)).toBe(true)
    expect(shouldShowPersonalizationPrompt(3, base)).toBe(true)
    expect(shouldShowTuningAccessPrompt(3, base)).toBe(true)

    expect(
      shouldShowGuidedAccessPrompt(3, { ...base, guidedAccessShown: true }),
    ).toBe(false)
    expect(
      shouldShowGuidedAccessPrompt(3, { ...base, guidedAccessDismissed: true }),
    ).toBe(false)
    expect(
      shouldShowPersonalizationPrompt(3, {
        ...base,
        personalizationDismissed: true,
      }),
    ).toBe(false)
    expect(
      shouldShowTuningAccessPrompt(3, { ...base, tuningAccessDismissed: true }),
    ).toBe(false)
  })
})

describe('symbol display + theme presets', () => {
  const photoBtn: AacButton = {
    id: 'mom',
    label: 'Mom',
    speak: 'Mom',
    emoji: '👩',
    categoryId: 'people',
    partOfSpeech: 'pronoun',
    order: 0,
    source: 'preset',
    photoDataUrl: 'data:image/png;base64,abc',
  }
  const plainBtn: AacButton = {
    id: 'want',
    label: 'want',
    speak: 'want',
    emoji: '🙏',
    categoryId: 'core',
    partOfSpeech: 'verb',
    order: 0,
    source: 'preset',
    row: 0,
    col: 0,
  }

  it('falls back to text when photos mode has no user photo', () => {
    expect(resolveAacVisual(plainBtn, 'mulberry', 'photos').kind).toBe('text')
    expect(resolveAacVisual(photoBtn, 'mulberry', 'photos').kind).toBe('photo')
    expect(resolveAacVisual(plainBtn, 'mulberry', 'text').kind).toBe('text')
    expect(shouldShowSymbol(plainBtn, true, [], 'photos')).toBe(false)
    expect(shouldShowSymbol(photoBtn, true, [], 'photos')).toBe(true)
    expect(shouldShowSymbol(plainBtn, true, [], 'text')).toBe(false)
  })

  it('applies sensible theme + symbolDisplay defaults from onboarding presets', () => {
    const kid = applyOnboardingPresetToLibrary(createDefaultAacLibrary(), 'kid-early')
    expect(kid.library.prefs.sensoryTheme).toBe('playful-bright')
    expect(kid.library.prefs.symbolDisplay).toBe('cartoon')

    const lit = applyOnboardingPresetToLibrary(createDefaultAacLibrary(), 'adult-literate')
    expect(lit.library.prefs.sensoryTheme).toBe('minimalist-dark')
    expect(lit.library.prefs.symbolDisplay).toBe('text')

    const sym = applyOnboardingPresetToLibrary(createDefaultAacLibrary(), 'adult-symbol')
    expect(sym.library.prefs.symbolDisplay).toBe('photos')
  })
})
