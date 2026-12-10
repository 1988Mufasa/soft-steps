import { describe, expect, it } from 'vitest'
import { applyMaskPreset } from '../data/aacMaskPresets'
import { createDefaultAacLibrary } from '../data/aacPresets'

/**
 * Row/col scanning must follow absolute Fitzgerald rows even when masks hide
 * some tiles — compacted-list indexing was selecting the wrong cell.
 */
describe('scan row/col absolute grid invariant', () => {
  it('keeps absolute row groups after ages-3-4 masking', () => {
    const lib = createDefaultAacLibrary()
    const masked = applyMaskPreset(lib, 'ages-3-4').filter(
      (b) => b.categoryId === 'core' && !b.masked,
    )
    const byRow = new Map<number, string[]>()
    for (const b of masked) {
      const row = b.row ?? -1
      const list = byRow.get(row) ?? []
      list.push(b.id)
      byRow.set(row, list)
    }
    // Visible essentials still sit on their true rows (not compacted 0..n).
    expect(byRow.get(0)?.sort()).toEqual(['alldone', 'want'].sort())
    expect(byRow.get(1)?.sort()).toEqual(['help', 'more'].sort())
    expect(byRow.get(2)?.sort()).toEqual(['eat', 'no'].sort())
    expect(byRow.get(3)?.sort()).toEqual(['play', 'stop'].sort())
  })
})
