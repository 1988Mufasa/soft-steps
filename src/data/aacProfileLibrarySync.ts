/**
 * Shared-device profile switch — one aacLibrary follows the active profile.
 * Applies age / adult vocabulary without rearranging core 4×4 slots.
 */

import { applyUserAgeSettingToLibrary } from './aacLevels'
import { clearMoodBoard } from './aacMoodBoards'
import {
  profileKindFromAge,
  sensoryDefaultsForProfile,
  type UserProfileKind,
} from './aacProfileChrome'
import { isAdultAgeSetting } from './ageBands'
import type { AacLibrary } from './aacPresets'
import type { AacCommLevel } from './aacCommunicationLevels'
import type { AgeSetting } from './ageBands'
import type { SensoryPrefs } from '../types'

export type ProfileLibrarySyncResult = {
  library: AacLibrary
  sensoryPatch: Partial<SensoryPrefs>
  kind: UserProfileKind
}

/**
 * Re-apply the active profile's age/adult level onto the shared board.
 * Clears an in-flight mood so Everyday theme/masks match the new profile.
 * Child profiles force Symbols surface (adult keyboard/phrase banks stay adult-only).
 */
export function syncSharedLibraryToProfile(
  library: AacLibrary,
  ageBand: AgeSetting,
  communicationLevel?: AacCommLevel | null,
): ProfileLibrarySyncResult {
  const kind = profileKindFromAge(ageBand)
  let next = applyUserAgeSettingToLibrary(library, ageBand, communicationLevel ?? undefined)
  if (next.prefs.activeMoodBoardId) {
    next = clearMoodBoard(
      next,
      next.prefs.moodMaskSnapshot,
      next.prefs.moodBoardPrefsSnapshot,
    )
  }
  if (!isAdultAgeSetting(ageBand)) {
    next = {
      ...next,
      prefs: {
        ...next.prefs,
        talkSurface: 'symbols',
        quickPhraseBanksEnabled: false,
      },
    }
  }
  return {
    library: next,
    sensoryPatch: sensoryDefaultsForProfile(kind),
    kind,
  }
}
