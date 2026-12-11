import { describe, expect, it } from 'vitest'
import {
  FITZGERALD_COLORS,
  FITZGERALD_DARK,
  FITZGERALD_HC,
  FITZGERALD_SOFT,
  fitzgeraldTileStyle,
} from '../data/aacPresets'
import { contrastRatio } from './contrast'

describe('Fitzgerald tile contrast', () => {
  it('sensory-dark keeps white labels ≥ 7:1 on slate fills', () => {
    for (const part of Object.keys(FITZGERALD_DARK) as (keyof typeof FITZGERALD_DARK)[]) {
      const style = fitzgeraldTileStyle(part, 'sensory-dark')
      const ratio = contrastRatio(style.color ?? '#FFFFFF', style.background)
      expect(ratio, part).toBeGreaterThanOrEqual(7)
    }
  })

  it('high-contrast keeps ink ≥ 4.5:1 on bright fills', () => {
    for (const part of Object.keys(FITZGERALD_HC) as (keyof typeof FITZGERALD_HC)[]) {
      const style = fitzgeraldTileStyle(part, 'high-contrast')
      const ink = style.color ?? '#000000'
      const ratio = contrastRatio(ink, style.background)
      expect(ratio, part).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('calm-light and soft-palette keep dark label ink ≥ 4.5:1', () => {
    const ink = '#161616'
    for (const part of Object.keys(FITZGERALD_COLORS) as (keyof typeof FITZGERALD_COLORS)[]) {
      expect(contrastRatio(ink, FITZGERALD_COLORS[part].bg), `calm ${part}`).toBeGreaterThanOrEqual(
        4.5,
      )
      expect(contrastRatio(ink, FITZGERALD_SOFT[part].bg), `soft ${part}`).toBeGreaterThanOrEqual(
        4.5,
      )
    }
  })

  it('soft-palette style exposes dark ink for screen readers / CSS', () => {
    const style = fitzgeraldTileStyle('verb', 'soft-palette')
    expect(style.color).toBe('#161616')
  })

  it('playful-bright and minimalist-dark keep dark label ink ≥ 4.5:1 on Fitzgerald fills', () => {
    const ink = '#161616'
    for (const part of Object.keys(FITZGERALD_COLORS) as (keyof typeof FITZGERALD_COLORS)[]) {
      for (const theme of ['playful-bright', 'minimalist-dark'] as const) {
        const style = fitzgeraldTileStyle(part, theme)
        expect(style.color ?? ink).toBe(ink)
        expect(
          contrastRatio(style.color ?? ink, style.background),
          `${theme} ${part}`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
