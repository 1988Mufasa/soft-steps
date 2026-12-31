/** Keeps deletes and resets consistent across every local store and leftover copy. */
import { clearProfileDailyUse, loadDailyUseState, saveDailyUseState } from '../data/aacDailyUse'
import { removeFavoritePlaceCoords, clearAllFavoritePlaceCoords } from '../data/aacFavoritePlaceCoords'
import { removeGuidedSetup } from '../data/aacGuidedSetup'
import { loadAllMessageHistory, saveAllMessageHistory } from '../data/aacMessageHistory'
import { loadAllPartnerModelLogs, saveAllPartnerModelLogs } from '../data/aacPartnerModelLog'
import type { AacLibrary } from '../data/aacPresets'
import { loadAllAacProgress, saveAllAacProgress } from '../data/aacProgress'
import { removeProfileBirthDate } from '../data/profileBirthDate'
import { DEFAULT_PROFILE_ID } from '../types'
import { clearBoardDraft, loadBoardDraft } from './aacBoardAutosave'
import { clearPreRestoreSafetySnapshot } from './backup'

/** Drop the pre-restore rollback copy so deleted content does not linger there. */
export function forgetRollbackCopy() {
  clearPreRestoreSafetySnapshot()
}

function without<T>(map: Record<string, T>, id: string): Record<string, T> | null {
  if (!(id in map)) return null
  const next = { ...map }
  delete next[id]
  return next
}

/** Remove every per-profile side store for a deleted profile. */
export function purgeProfileData(profileId: string) {
  removeProfileBirthDate(profileId)
  removeGuidedSetup(profileId)
  const history = without(loadAllMessageHistory(), profileId)
  if (history) saveAllMessageHistory(history)
  const models = without(loadAllPartnerModelLogs(), profileId)
  if (models) saveAllPartnerModelLogs(models)
  const progress = without(loadAllAacProgress(), profileId)
  if (progress) saveAllAacProgress(progress)
  const daily = loadDailyUseState()
  if (daily.byProfile[profileId]) saveDailyUseState(clearProfileDailyUse(daily, profileId))
  if (loadBoardDraft()?.profileId === profileId) clearBoardDraft()
  if (profileId === DEFAULT_PROFILE_ID) {
    try {
      localStorage.removeItem('soft-steps-progress')
    } catch {
      /* ignore */
    }
  }
  forgetRollbackCopy()
}

/** Side stores tied to the board that a vocabulary reset replaces. */
export function purgeBoardSideData() {
  clearBoardDraft()
  clearAllFavoritePlaceCoords()
  forgetRollbackCopy()
}

function mediaCount(lib: AacLibrary): number {
  let n = Object.keys(lib.voiceBank ?? {}).length
  for (const b of lib.buttons ?? []) {
    if (b.photoDataUrl) n += 1
    if (b.audioDataUrl) n += 1
    if (b.signPhotoDataUrl) n += 1
  }
  for (const g of lib.gestalts ?? []) {
    if (g.audioDataUrl) n += 1
    if (g.videoDataUrl) n += 1
  }
  for (const v of lib.vsdScenes ?? []) if (v.photoDataUrl?.startsWith('data:')) n += 1
  return n
}

function lostIds(prev: { id: string }[] | undefined, next: { id: string }[] | undefined) {
  if (!prev?.length || prev === next) return false
  const kept = new Set((next ?? []).map((x) => x.id))
  return prev.some((x) => !kept.has(x.id))
}

/** After a board edit, remove leftover copies of anything the caregiver deleted. */
export function cleanupAfterLibraryEdit(prev: AacLibrary, next: AacLibrary) {
  if (!prev || !next || prev === next) return
  let removed = false
  if (prev.favoritePlaces !== next.favoritePlaces) {
    const kept = new Set((next.favoritePlaces ?? []).map((p) => p.id))
    for (const p of prev.favoritePlaces ?? []) {
      if (!kept.has(p.id)) {
        removeFavoritePlaceCoords(p.id)
        removed = true
      }
    }
  }
  removed ||=
    lostIds(prev.sessionNotes, next.sessionNotes) ||
    lostIds(prev.speechMap, next.speechMap) ||
    lostIds(prev.buttons, next.buttons) ||
    lostIds(prev.gestalts, next.gestalts) ||
    lostIds(prev.vsdScenes, next.vsdScenes) ||
    mediaCount(next) < mediaCount(prev)
  if (removed) {
    clearBoardDraft()
    forgetRollbackCopy()
  }
}
