import { describe, expect, it } from 'vitest'
import {
  AAC_MASTER_COLS,
  createDefaultAacLibrary,
  type AacButton,
} from './aacPresets'
import {
  AAC_ONBOARDING_PRESETS,
  applyOnboardingPresetToLibrary,
  normalizeTalkSurface,
} from './aacOnboardingPresets'
import {
  applyPrediction,
  buildPredictiveLexicon,
  predictText,
} from './aacPredictiveText'
import { typedWordChip, shouldShowSymbol } from './aacTypedChip'

function coreSlots(buttons: AacButton[]) {
  return buttons
    .filter((b) => b.categoryId === 'core')
    .map((b) => ({ id: b.id, row: b.row, col: b.col }))
    .sort((a, b) => a.row! * AAC_MASTER_COLS + a.col! - (b.row! * AAC_MASTER_COLS + b.col!))
}

describe('guided onboarding presets', () => {
  it('applies each preset without moving core slots', () => {
    const baseline = coreSlots(createDefaultAacLibrary().buttons)
    for (const preset of AAC_ONBOARDING_PRESETS) {
      const { library } = applyOnboardingPresetToLibrary(createDefaultAacLibrary(), preset.id)
      expect(coreSlots(library.buttons)).toEqual(baseline)
      expect(library.prefs.onboardingPresetId).toBe(preset.id)
      expect(library.prefs.setupComplete).toBe(true)
      expect(library.prefs.gridLayout).toBe('4x4')
      expect(library.prefs.talkSurface).toBe(preset.talkSurface)
    }
  })

  it('opens Adult Literate to keyboard while keeping symbols available as a mode', () => {
    const { library } = applyOnboardingPresetToLibrary(
      createDefaultAacLibrary(),
      'adult-literate',
    )
    expect(library.prefs.talkSurface).toBe('keyboard')
    expect(library.prefs.userProfile).toBe('adult')
    expect(library.prefs.quickPhraseBanksEnabled).toBe(true)
    expect(library.prefs.stripShowSymbols).toBe(false)
    expect(library.prefs.communicationLevel).toBe('established')
  })

  it('keeps Kid Early on symbol grids with Fitzgerald-friendly defaults', () => {
    const { library, sensoryPatch } = applyOnboardingPresetToLibrary(
      createDefaultAacLibrary(),
      'kid-early',
    )
    expect(library.prefs.talkSurface).toBe('symbols')
    expect(library.prefs.userProfile).toBe('child')
    expect(library.prefs.colorCoding).toBe(true)
    expect(library.prefs.largeButtons).toBe(true)
    expect(library.prefs.highContrast).toBe(true)
    expect(sensoryPatch.largeTapTargets).toBe(true)
  })

  it('normalizes talk surface and migrates unknown values to symbols', () => {
    expect(normalizeTalkSurface('mixed')).toBe('mixed')
    expect(normalizeTalkSurface('nope')).toBe('symbols')
  })
})

describe('offline predictive text', () => {
  it('suggests prefix completions from the local lexicon', () => {
    const lex = buildPredictiveLexicon(['want', 'water', 'wait'])
    expect(predictText('wa', lex, 5)).toEqual(
      expect.arrayContaining(['want', 'water', 'wait']),
    )
  })

  it('applies a prediction into the buffer', () => {
    expect(applyPrediction('he', 'help').trim()).toBe('help')
    expect(applyPrediction('I ', 'want').trim()).toBe('I want')
  })
})

describe('dual-mode strip chips', () => {
  it('hides symbols for typed chips and text-only ids', () => {
    const typed = typedWordChip('hello')
    expect(shouldShowSymbol(typed, true, [])).toBe(false)
    const core = { ...typed, id: 'want', emoji: '🙏' }
    expect(shouldShowSymbol(core, true, [])).toBe(true)
    expect(shouldShowSymbol(core, true, ['want'])).toBe(false)
    expect(shouldShowSymbol(core, false, [])).toBe(false)
  })
})
