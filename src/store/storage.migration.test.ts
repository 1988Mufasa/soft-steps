/**
 * Existing-user migration fixtures — older Soft Steps saves must load without
 * crashing and keep child 3–21 progression + fixed core slots.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { AAC_MASTER_COLS, mergeAacLibrary, type AacButton } from '../data/aacPresets'
import { loadSettings } from './storage'

const SETTINGS_KEY = 'soft-steps-settings'

function coreSlots(buttons: AacButton[]) {
  return buttons
    .filter((b) => b.categoryId === 'core')
    .map((b) => ({ id: b.id, row: b.row, col: b.col }))
    .sort((a, b) => a.row! * AAC_MASTER_COLS + a.col! - (b.row! * AAC_MASTER_COLS + b.col!))
}

const EXPECTED_CORE = [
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

afterEach(() => {
  localStorage.clear()
})

describe('loadSettings migration from older saved data', () => {
  it('loads a pre-adult / pre-mood / pre-theme library (layout v4)', () => {
    const legacy = {
      pinHash: 'x',
      pinSalt: 'y',
      pinIsDefault: false,
      ageBand: '7-8',
      aacLibrary: {
        categories: [],
        buttons: [
          // Attempt to relocate a core word — merge must ignore the move.
          {
            id: 'want',
            label: 'Want',
            emoji: '🙋',
            categoryId: 'core',
            partOfSpeech: 'verb',
            row: 3,
            col: 3,
            order: 99,
            source: 'preset',
          },
        ],
        prefs: {
          setupComplete: true,
          layoutVersion: 4,
          ageRange: '7-8',
          stage: 'developing',
          gridLayout: '4x4',
          showFolders: true,
          // Missing: userProfile, talkSurface, mood fields, themes, contextualPrompts
        },
        voiceBank: {},
        gestalts: [],
      },
    }
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(legacy))

    const settings = loadSettings()
    expect(settings.aacLibrary.prefs.setupComplete).toBe(true)
    expect(settings.aacLibrary.prefs.userProfile).toBe('child')
    expect(settings.aacLibrary.prefs.ageRange).toBe('7-8')
    expect(settings.aacLibrary.prefs.talkSurface).toBe('symbols')
    expect(settings.aacLibrary.prefs.activeMoodBoardId).toBeNull()
    expect(settings.aacLibrary.prefs.moodMaskSnapshot).toBeNull()
    expect(settings.aacLibrary.prefs.moodBoardPrefsSnapshot).toBeNull()
    expect(settings.aacLibrary.prefs.symbolDisplay).toBe('cartoon')
    expect(settings.aacLibrary.prefs.spokenSentenceCount).toBe(0)
    expect(settings.aacLibrary.prefs.layoutVersion).toBe(7)
    expect(coreSlots(settings.aacLibrary.buttons)).toEqual(EXPECTED_CORE)
    // Global theme / prompts seed each profile's talkChrome once.
    expect(settings.profiles.every((p) => p.talkChrome?.sensoryTheme)).toBe(true)
    expect(settings.profiles[0]?.talkChrome?.spokenSentenceCount).toBe(0)
  })

  it('migrates global theme + symbolDisplay + contextual prompts onto profiles lacking talkChrome', () => {
    const legacy = {
      pinIsDefault: false,
      ageBand: '5-6',
      activeProfileId: 'kid-1',
      profiles: [
        {
          id: 'kid-1',
          name: 'Sam',
          emoji: '🧒',
          ageBand: '5-6',
          home: { todayPractice: 'abc', favorites: ['talk'] },
          interestTheme: 'dinosaurs',
        },
        {
          id: 'adult-1',
          name: 'Alex',
          emoji: '🧑',
          ageBand: 'adult',
          communicationLevel: 'established',
          home: { todayPractice: 'abc', favorites: ['talk'] },
          interestTheme: 'patterns',
          // Legacy chrome without symbolDisplay — should pick up global "text".
          talkChrome: {
            sensoryTheme: 'playful-bright',
            spokenSentenceCount: 2,
            contextualPrompts: {
              guidedAccessDismissed: false,
              personalizationDismissed: false,
              tuningAccessDismissed: false,
              guidedAccessShown: false,
            },
          },
        },
      ],
      aacLibrary: {
        version: 1,
        prefs: {
          setupComplete: true,
          layoutVersion: 7,
          sensoryTheme: 'minimalist-dark',
          symbolDisplay: 'text',
          spokenSentenceCount: 6,
          contextualPrompts: {
            guidedAccessDismissed: true,
            personalizationDismissed: false,
            tuningAccessDismissed: true,
            guidedAccessShown: true,
          },
        },
        buttons: [],
        categories: [],
        voiceBank: {},
        gestalts: [],
      },
    }
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(legacy))
    const settings = loadSettings()
    expect(settings.profiles).toHaveLength(2)
    const kid = settings.profiles.find((p) => p.id === 'kid-1')
    const adult = settings.profiles.find((p) => p.id === 'adult-1')
    expect(kid?.talkChrome?.sensoryTheme).toBe('minimalist-dark')
    expect(kid?.talkChrome?.symbolDisplay).toBe('text')
    expect(kid?.talkChrome?.spokenSentenceCount).toBe(6)
    expect(kid?.talkChrome?.contextualPrompts.guidedAccessDismissed).toBe(true)
    expect(adult?.talkChrome?.sensoryTheme).toBe('playful-bright')
    expect(adult?.talkChrome?.symbolDisplay).toBe('text')
    expect(adult?.talkChrome?.spokenSentenceCount).toBe(2)
    // Active profile chrome applied onto shared library prefs.
    expect(settings.aacLibrary.prefs.sensoryTheme).toBe('minimalist-dark')
    expect(settings.aacLibrary.prefs.symbolDisplay).toBe('text')
    expect(settings.aacLibrary.prefs.spokenSentenceCount).toBe(6)
  })

  it('migrates legacy coarse AAC age ranges without flipping to adult', () => {
    const lib = mergeAacLibrary({
      prefs: {
        setupComplete: true,
        layoutVersion: 2,
        ageRange: '5-7' as unknown as '5-6',
        stage: 'starter',
      } as never,
    })
    expect(lib.prefs.ageRange).toBe('7-8')
    expect(lib.prefs.userProfile).toBe('child')
    expect(lib.prefs.communicationLevel).toBeNull()
    expect(coreSlots(lib.buttons)).toEqual(EXPECTED_CORE)
  })

  it('demotes corrupt adult userProfile when ageRange is a child band', () => {
    const lib = mergeAacLibrary({
      prefs: {
        setupComplete: true,
        layoutVersion: 7,
        ageRange: '5-6',
        userProfile: 'adult',
        communicationLevel: 'established',
        quickPhraseBanksEnabled: true,
        talkSurface: 'keyboard',
      } as never,
    })
    expect(lib.prefs.userProfile).toBe('child')
    expect(lib.prefs.communicationLevel).toBeNull()
    expect(lib.prefs.ageRange).toBe('5-6')
  })

  it('survives empty, truncated, and garbage localStorage', () => {
    expect(loadSettings().aacLibrary.prefs.userProfile).toBe('child')

    localStorage.setItem(SETTINGS_KEY, '{')
    expect(loadSettings().aacLibrary.buttons.length).toBeGreaterThan(0)

    localStorage.setItem(SETTINGS_KEY, 'null')
    expect(coreSlots(loadSettings().aacLibrary.buttons)).toEqual(EXPECTED_CORE)

    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ aacLibrary: { prefs: null, buttons: 'nope', categories: 3 } }),
    )
    const recovered = loadSettings()
    expect(recovered.aacLibrary.prefs.talkSurface).toBe('symbols')
    expect(coreSlots(recovered.aacLibrary.buttons)).toEqual(EXPECTED_CORE)
  })

  it('keeps child 3–21 progression fields intact across a v0 → current merge', () => {
    for (const band of ['3-4', '5-6', '7-8', '9-10', '11-17', '18-21'] as const) {
      const lib = mergeAacLibrary({
        prefs: {
          setupComplete: true,
          layoutVersion: 0,
          ageRange: band,
          stage: band === '3-4' || band === '5-6' ? 'starter' : 'developing',
          showFolders: band !== '3-4',
        } as never,
      })
      expect(lib.prefs.userProfile).toBe('child')
      expect(lib.prefs.ageRange).toBe(band)
      expect(lib.prefs.communicationLevel).toBeNull()
      expect(coreSlots(lib.buttons)).toEqual(EXPECTED_CORE)
    }
  })
})
