import { describe, expect, it } from 'vitest'
import {
  AAC_MASTER_COLS,
  createDefaultAacLibrary,
  type AacButton,
} from './aacPresets'
import {
  AAC_MOOD_BOARDS,
  applyMoodBoardToLibrary,
  clearMoodBoard,
} from './aacMoodBoards'

function coreSlots(buttons: AacButton[]) {
  return buttons
    .filter((b) => b.categoryId === 'core')
    .map((b) => ({ id: b.id, row: b.row, col: b.col }))
    .sort((a, b) => a.row! * AAC_MASTER_COLS + a.col! - (b.row! * AAC_MASTER_COLS + b.col!))
}

describe('mood / environment quick-switch', () => {
  it('keeps core slots stable across every mood', () => {
    const baseline = coreSlots(createDefaultAacLibrary().buttons)
    for (const mood of AAC_MOOD_BOARDS) {
      const { library } = applyMoodBoardToLibrary(createDefaultAacLibrary(), mood.id)
      expect(coreSlots(library.buttons)).toEqual(baseline)
      expect(library.prefs.activeMoodBoardId).toBe(mood.id)
    }
  })

  it('simplifies tired board and restores masks when cleared', () => {
    const start = createDefaultAacLibrary()
    // Pretend one fringe-like mask state on a core id
    start.buttons = start.buttons.map((b) =>
      b.id === 'chewy' ? { ...b, masked: true } : b,
    )
    const { library, maskSnapshot, prefsSnapshot } = applyMoodBoardToLibrary(
      start,
      'tired-sensory',
    )
    expect(library.prefs.activeBoardContext).toBe('home')
    const visible = library.buttons.filter((b) => b.categoryId === 'core' && !b.masked)
    expect(visible.length).toBeLessThan(10)

    const restored = clearMoodBoard(
      {
        ...library,
        prefs: {
          ...library.prefs,
          moodMaskSnapshot: maskSnapshot,
          moodBoardPrefsSnapshot: prefsSnapshot,
        },
      },
      maskSnapshot,
      prefsSnapshot,
    )
    expect(restored.prefs.activeMoodBoardId).toBeNull()
    expect(restored.buttons.find((b) => b.id === 'chewy')?.masked).toBe(true)
  })

  it('restores theme and board context when Everyday clears a mood', () => {
    const start = createDefaultAacLibrary()
    start.prefs.sensoryTheme = 'playful-bright'
    start.prefs.highContrast = false
    start.prefs.activeBoardContext = 'home'
    start.prefs.showFolders = true
    const { library, maskSnapshot, prefsSnapshot } = applyMoodBoardToLibrary(
      start,
      'medical-emergency',
    )
    expect(library.prefs.sensoryTheme).toBe('high-contrast')
    expect(library.prefs.highContrast).toBe(true)

    const restored = clearMoodBoard(library, maskSnapshot, prefsSnapshot)
    expect(restored.prefs.activeMoodBoardId).toBeNull()
    expect(restored.prefs.moodBoardPrefsSnapshot).toBeNull()
    expect(restored.prefs.sensoryTheme).toBe('playful-bright')
    expect(restored.prefs.highContrast).toBe(false)
    expect(restored.prefs.activeBoardContext).toBe('home')
    expect(restored.prefs.showFolders).toBe(true)
    expect(coreSlots(restored.buttons)).toEqual(coreSlots(start.buttons))
  })

  it('marks medical mood as emergency card surface', () => {
    const { library } = applyMoodBoardToLibrary(createDefaultAacLibrary(), 'medical-emergency')
    expect(library.prefs.sensoryTheme).toBe('high-contrast')
    expect(AAC_MOOD_BOARDS.find((m) => m.id === 'medical-emergency')?.showEmergencyCard).toBe(
      true,
    )
  })
})
