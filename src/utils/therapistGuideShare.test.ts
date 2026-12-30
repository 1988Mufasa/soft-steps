import { describe, expect, it } from 'vitest'
import { SOFT_STEPS_APP_LINK, buildTherapistEducatorGuideText } from './therapistGuideShare'

describe('therapist educator guide text', () => {
  it('describes AAC-only Soft Steps with a fixed 4×4 and offline-first copy', () => {
    const text = buildTherapistEducatorGuideText()
    expect(text).toMatch(/AAC-only/)
    expect(text).toMatch(/4×4/)
    expect(text).toMatch(/ages 3–18/)
    expect(text).toMatch(/adults who use AAC/)
    expect(text).toMatch(/Offline-first after install/)
    expect(text).toMatch(/no Soft Steps cloud/i)
    expect(text).toContain(SOFT_STEPS_APP_LINK)
    expect(text).not.toMatch(/learning games/i)
    expect(text).not.toMatch(/ages 3–12/)
    expect(text).not.toMatch(/100% Offline/)
    expect(text).not.toMatch(/2×2/)
    expect(text).not.toMatch(/3×4/)
    expect(text).not.toMatch(/4×6/)
    expect(text).not.toMatch(/videos stay on-device/)
  })
})
