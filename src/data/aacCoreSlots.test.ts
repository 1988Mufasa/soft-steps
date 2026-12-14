import { describe, expect, it } from 'vitest'
import { applyAgeLevelToLibrary } from './aacLevels'
import { applyMaskPreset } from './aacMaskPresets'
import {
  AAC_MASTER_COLS,
  AAC_MASTER_ROWS,
  coreButtonsInViewport,
  createDefaultAacLibrary,
  coreButtonsForStage,
  mergeAacLibrary,
  PRESET_BUTTONS,
  type AacButton,
} from './aacPresets'

/** Canonical motor-planning map — order and (row, col) must never drift. */
const EXPECTED_CORE_SLOTS: Array<{ id: string; row: number; col: number }> = [
  { id: 'i', row: 0, col: 0 },
  { id: 'want', row: 0, col: 1 },
  { id: 'alldone', row: 0, col: 2 },
  { id: 'lists-folder', row: 0, col: 3 },
  { id: 'help', row: 1, col: 0 },
  { id: 'open', row: 1, col: 1 },
  { id: 'more', row: 1, col: 2 },
  { id: 'personal-folder', row: 1, col: 3 },
  { id: 'potty', row: 2, col: 0 },
  { id: 'go', row: 2, col: 1 },
  { id: 'eat', row: 2, col: 2 },
  { id: 'no', row: 2, col: 3 },
  { id: 'stop', row: 3, col: 0 },
  { id: 'play', row: 3, col: 1 },
  { id: 'actions-folder', row: 3, col: 2 },
  { id: 'chewy', row: 3, col: 3 },
]

function coreSlotMap(buttons: AacButton[]) {
  return buttons
    .filter((b) => b.categoryId === 'core')
    .map((b) => ({ id: b.id, row: b.row, col: b.col, order: b.order }))
    .sort((a, b) => (a.row! - b.row!) * AAC_MASTER_COLS + (a.col! - b.col!))
}

describe('fixed 4×4 core slots', () => {
  it('ships exactly 16 core buttons on a 4×4 map', () => {
    const core = PRESET_BUTTONS.filter((b) => b.categoryId === 'core')
    expect(core).toHaveLength(16)
    expect(AAC_MASTER_COLS).toBe(4)
    expect(AAC_MASTER_ROWS).toBe(4)
  })

  it('keeps permanent row/col positions in preset order', () => {
    const core = coreSlotMap(PRESET_BUTTONS)
    expect(core.map(({ id, row, col }) => ({ id, row, col }))).toEqual(EXPECTED_CORE_SLOTS)
    for (const slot of core) {
      expect(slot.order).toBe(slot.row! * AAC_MASTER_COLS + slot.col!)
    }
  })

  it('never rearranges core slots when age levels or masks change', () => {
    const baseline = coreSlotMap(createDefaultAacLibrary().buttons)
    const bands = ['3-4', '5-6', '7-8', '9-10', '11-17', '18-21'] as const
    for (const band of bands) {
      const leveled = applyAgeLevelToLibrary(createDefaultAacLibrary(), band)
      expect(coreSlotMap(leveled.buttons)).toEqual(baseline)
    }

    const masked = applyMaskPreset(createDefaultAacLibrary(), 'ages-3-4')
    expect(coreSlotMap(masked)).toEqual(baseline)
    expect(masked.find((b) => b.id === 'want')?.masked).toBe(false)
    expect(masked.find((b) => b.id === 'i')?.masked).toBe(true)
  })

  it('preserves preset motor-planning slots across merge / save round trips', () => {
    const saved = createDefaultAacLibrary()
    // Attempt to relocate a core word — merge must ignore the move.
    saved.buttons = saved.buttons.map((b) =>
      b.id === 'want' ? { ...b, row: 3, col: 3, order: 99, label: 'Want!' } : b,
    )
    const merged = mergeAacLibrary(saved)
    const want = merged.buttons.find((b) => b.id === 'want')
    expect(want?.row).toBe(0)
    expect(want?.col).toBe(1)
    expect(want?.order).toBe(1)
    expect(want?.label).toBe('Want!')
    expect(coreSlotMap(merged.buttons).map(({ id, row, col }) => ({ id, row, col }))).toEqual(
      EXPECTED_CORE_SLOTS,
    )
  })

  it('keeps stage unlocks at the same coordinates', () => {
    const lib = createDefaultAacLibrary()
    lib.prefs.stage = 'expanded'
    const core = coreButtonsForStage(lib)
    expect(core).toHaveLength(16)
    expect(core.map((b) => ({ id: b.id, row: b.row, col: b.col }))).toEqual(EXPECTED_CORE_SLOTS)
  })

  it('never hides core cells when a legacy non-4×4 gridLayout is still stored', () => {
    const lib = createDefaultAacLibrary()
    lib.prefs.gridLayout = '2x3'
    const viewport = coreButtonsInViewport(lib)
    expect(viewport).toHaveLength(16)
    expect(viewport.map((b) => ({ id: b.id, row: b.row, col: b.col }))).toEqual(EXPECTED_CORE_SLOTS)
  })
})
