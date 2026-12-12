import { describe, expect, it } from 'vitest'
import { createDefaultAacLibrary } from './aacPresets'
import {
  applyTalkChromeToPrefs,
  captureTalkChromeFromPrefs,
  DEFAULT_PROFILE_TALK_CHROME,
  migrateProfilesTalkChrome,
  normalizeProfileTalkChrome,
} from './aacProfileTalkChrome'

describe('per-profile talk chrome', () => {
  it('normalizes invalid theme, display, and negative sentence counts', () => {
    expect(
      normalizeProfileTalkChrome({
        sensoryTheme: 'not-a-theme' as never,
        symbolDisplay: 'emoji' as never,
        spokenSentenceCount: -3.7,
        contextualPrompts: { guidedAccessDismissed: true } as never,
      }),
    ).toEqual({
      sensoryTheme: 'calm-light',
      symbolDisplay: 'cartoon',
      spokenSentenceCount: 0,
      contextualPrompts: {
        guidedAccessDismissed: true,
        personalizationDismissed: false,
        tuningAccessDismissed: false,
        guidedAccessShown: false,
      },
    })
  })

  it('round-trips capture → apply without moving core prefs unrelated to chrome', () => {
    const lib = createDefaultAacLibrary()
    lib.prefs.sensoryTheme = 'minimalist-dark'
    lib.prefs.symbolDisplay = 'text'
    lib.prefs.spokenSentenceCount = 5
    lib.prefs.contextualPrompts.personalizationDismissed = true
    lib.prefs.boardLocked = true
    const chrome = captureTalkChromeFromPrefs(lib.prefs)
    expect(chrome.sensoryTheme).toBe('minimalist-dark')
    expect(chrome.symbolDisplay).toBe('text')
    expect(chrome.spokenSentenceCount).toBe(5)
    expect(chrome.contextualPrompts.personalizationDismissed).toBe(true)

    const next = applyTalkChromeToPrefs(
      {
        ...lib.prefs,
        sensoryTheme: 'calm-light',
        symbolDisplay: 'cartoon',
        spokenSentenceCount: 0,
      },
      chrome,
    )
    expect(next.sensoryTheme).toBe('minimalist-dark')
    expect(next.symbolDisplay).toBe('text')
    expect(next.spokenSentenceCount).toBe(5)
    expect(next.contextualPrompts.personalizationDismissed).toBe(true)
    expect(next.boardLocked).toBe(true)
  })

  it('migrates missing talkChrome and missing symbolDisplay from global library prefs', () => {
    const lib = createDefaultAacLibrary()
    lib.prefs.sensoryTheme = 'playful-bright'
    lib.prefs.symbolDisplay = 'photos'
    lib.prefs.spokenSentenceCount = 4
    lib.prefs.contextualPrompts.tuningAccessDismissed = true

    const profiles = migrateProfilesTalkChrome(
      [
        { id: 'a', talkChrome: undefined },
        {
          id: 'b',
          talkChrome: {
            sensoryTheme: 'sensory-dark',
            spokenSentenceCount: 1,
            contextualPrompts: { ...DEFAULT_PROFILE_TALK_CHROME.contextualPrompts },
          },
        },
        {
          id: 'c',
          talkChrome: {
            sensoryTheme: 'calm-light',
            symbolDisplay: 'text',
            spokenSentenceCount: 2,
            contextualPrompts: { ...DEFAULT_PROFILE_TALK_CHROME.contextualPrompts },
          },
        },
      ],
      lib.prefs,
    )

    expect(profiles[0]?.talkChrome?.sensoryTheme).toBe('playful-bright')
    expect(profiles[0]?.talkChrome?.symbolDisplay).toBe('photos')
    expect(profiles[0]?.talkChrome?.spokenSentenceCount).toBe(4)
    expect(profiles[0]?.talkChrome?.contextualPrompts.tuningAccessDismissed).toBe(true)
    // Legacy chrome without symbolDisplay picks up the global seed.
    expect(profiles[1]?.talkChrome?.sensoryTheme).toBe('sensory-dark')
    expect(profiles[1]?.talkChrome?.symbolDisplay).toBe('photos')
    expect(profiles[1]?.talkChrome?.spokenSentenceCount).toBe(1)
    // Explicit per-profile symbolDisplay is preserved.
    expect(profiles[2]?.talkChrome?.symbolDisplay).toBe('text')
  })

  it('keeps adult and child chrome independent across apply', () => {
    const prefs = createDefaultAacLibrary().prefs
    const adult = normalizeProfileTalkChrome({
      sensoryTheme: 'minimalist-dark',
      symbolDisplay: 'text',
      spokenSentenceCount: 12,
      contextualPrompts: {
        ...DEFAULT_PROFILE_TALK_CHROME.contextualPrompts,
        guidedAccessDismissed: true,
        guidedAccessShown: true,
      },
    })
    const child = normalizeProfileTalkChrome({
      sensoryTheme: 'playful-bright',
      symbolDisplay: 'cartoon',
      spokenSentenceCount: 0,
    })
    const asAdult = applyTalkChromeToPrefs(prefs, adult)
    const asChild = applyTalkChromeToPrefs(asAdult, child)
    expect(asChild.sensoryTheme).toBe('playful-bright')
    expect(asChild.symbolDisplay).toBe('cartoon')
    expect(asChild.spokenSentenceCount).toBe(0)
    expect(asChild.contextualPrompts.guidedAccessDismissed).toBe(false)
    expect(asAdult.contextualPrompts.guidedAccessDismissed).toBe(true)
    expect(asAdult.symbolDisplay).toBe('text')
  })
})
