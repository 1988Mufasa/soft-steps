import { describe, expect, it } from 'vitest'
import {
  AAC_MASTER_COLS,
  createDefaultAacLibrary,
  type AacButton,
} from './aacPresets'
import {
  AAC_MASK_PRESETS,
  applyMaskPreset,
  maskPresetsForDirection,
} from './aacMaskPresets'

function coreSlots(buttons: AacButton[]) {
  return buttons
    .filter((b) => b.categoryId === 'core')
    .map((b) => ({ id: b.id, row: b.row, col: b.col }))
    .sort((a, b) => a.row! * AAC_MASTER_COLS + a.col! - (b.row! * AAC_MASTER_COLS + b.col!))
}

describe('progressive masking + motor lock', () => {
  it('never moves core slots for grow or simplify presets', () => {
    const baseline = coreSlots(createDefaultAacLibrary().buttons)
    for (const preset of AAC_MASK_PRESETS) {
      const next = applyMaskPreset(createDefaultAacLibrary(), preset.id)
      expect(coreSlots(next)).toEqual(baseline)
    }
  })

  it('exposes simplify presets for adult fatigue / essential needs', () => {
    const simplify = maskPresetsForDirection('simplify').map((p) => p.id)
    expect(simplify).toEqual(
      expect.arrayContaining(['essential-needs', 'fatigue-simplify', 'sensory-meltdown']),
    )
    const lib = applyMaskPreset(createDefaultAacLibrary(), 'fatigue-simplify')
    const visible = lib.filter((b) => b.categoryId === 'core' && !b.masked).map((b) => b.id)
    expect(visible).toEqual(
      expect.arrayContaining(['help', 'stop', 'more', 'want', 'potty', 'alldone']),
    )
    expect(visible.length).toBeLessThan(12)
  })
})
