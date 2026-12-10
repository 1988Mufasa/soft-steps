import { describe, expect, it } from 'vitest'
import { ADULT_CORE_OVERLAYS } from './aacAdultContent'
import { applyMoodBoardToLibrary } from './aacMoodBoards'
import { applyOnboardingPresetToLibrary } from './aacOnboardingPresets'
import {
  AAC_MASTER_COLS,
  createDefaultAacLibrary,
  type AacButton,
} from './aacPresets'
import { syncSharedLibraryToProfile } from './aacProfileLibrarySync'

function coreSlots(buttons: AacButton[]) {
  return buttons
    .filter((b) => b.categoryId === 'core')
    .map((b) => ({ id: b.id, row: b.row, col: b.col }))
    .sort((a, b) => a.row! * AAC_MASTER_COLS + a.col! - (b.row! * AAC_MASTER_COLS + b.col!))
}

describe('shared-device profile library sync', () => {
  it('strips adult wording when switching to a child profile', () => {
    const { library: adult } = applyOnboardingPresetToLibrary(
      createDefaultAacLibrary(),
      'adult-literate',
    )
    expect(adult.prefs.talkSurface).toBe('keyboard')
    expect(adult.buttons.find((b) => b.id === 'potty')?.label).toBe(
      ADULT_CORE_OVERLAYS.potty?.label,
    )
    const baseline = coreSlots(createDefaultAacLibrary().buttons)

    const { library, kind } = syncSharedLibraryToProfile(adult, '5-6')
    expect(kind).toBe('child')
    expect(library.prefs.userProfile).toBe('child')
    expect(library.prefs.ageRange).toBe('5-6')
    expect(library.prefs.talkSurface).toBe('symbols')
    expect(library.prefs.quickPhraseBanksEnabled).toBe(false)
    expect(library.buttons.find((b) => b.id === 'potty')?.label).toBe('Potty')
    expect(coreSlots(library.buttons)).toEqual(baseline)
  })

  it('applies adult overlays when switching to an adult profile', () => {
    const child = createDefaultAacLibrary()
    const { library, kind } = syncSharedLibraryToProfile(child, 'adult', 'established')
    expect(kind).toBe('adult')
    expect(library.prefs.userProfile).toBe('adult')
    expect(library.buttons.find((b) => b.id === 'potty')?.label).toBe(
      ADULT_CORE_OVERLAYS.potty?.label,
    )
    expect(coreSlots(library.buttons)).toEqual(coreSlots(child.buttons))
  })

  it('clears an active mood when switching profiles', () => {
    const start = createDefaultAacLibrary()
    const { library: moody, maskSnapshot, prefsSnapshot } = applyMoodBoardToLibrary(
      start,
      'school-work',
    )
    moody.prefs.moodMaskSnapshot = maskSnapshot
    moody.prefs.moodBoardPrefsSnapshot = prefsSnapshot
    expect(moody.prefs.activeMoodBoardId).toBe('school-work')

    const { library } = syncSharedLibraryToProfile(moody, '7-8')
    expect(library.prefs.activeMoodBoardId).toBeNull()
    expect(library.prefs.moodMaskSnapshot).toBeNull()
  })
})
