import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyDailyUseState, loadDailyUseState, recordAppSession, saveDailyUseState } from '../data/aacDailyUse'
import { loadFavoritePlaceCoords, saveFavoritePlaceCoords } from '../data/aacFavoritePlaceCoords'
import { markGuidedSetupCustomized } from '../data/aacGuidedSetup'
import { loadAllMessageHistory, saveMessageHistory } from '../data/aacMessageHistory'
import { appendPartnerModel, loadAllPartnerModelLogs } from '../data/aacPartnerModelLog'
import { emptyAacProgress, loadAllAacProgress, saveAacProgress } from '../data/aacProgress'
import type { AacFavoritePlace } from '../data/aacTherapist'
import { loadCheckInHistory, saveCheckIn } from '../data/checkIn'
import { loadProfileBirthDate, saveProfileBirthDate } from '../data/profileBirthDate'
import { bufferToBase64 } from '../security/pinCrypto'
import {
  flushSecureStorage,
  initSecureStorage,
  resetSecureStorageForTests,
} from '../security/secureStorage'
import { loadSettings, saveSettings } from '../store/storage'
import { fakeKeyProvider } from '../test/fakeKeyProvider'
import { DEFAULT_SETTINGS } from '../types'
import { loadBoardDraft, saveBoardDraft } from './aacBoardAutosave'
import {
  buildBackupPayload,
  commitBackupRestore,
  migrateLegacySafetySnapshot,
  readPreRestoreSafetySnapshot,
  writePreRestoreSafetySnapshot,
} from './backup'
import { cleanupAfterLibraryEdit, purgeBoardSideData, purgeProfileData } from './localDataCleanup'

const SNAP = 'soft-steps-pre-restore-snapshot'
const LEGACY_KEY = 'soft-steps-snapshot-device-key'
const lib = {
  ...DEFAULT_SETTINGS.aacLibrary,
  sessionNotes: [{ id: 'n1', at: 1, text: 'private note', author: 'SLP' }],
}
const settings = { ...DEFAULT_SETTINGS, aacLibrary: lib }
let provider = fakeKeyProvider()

beforeEach(async () => {
  provider = fakeKeyProvider()
  await initSecureStorage({ provider })
})
afterEach(() => {
  vi.restoreAllMocks()
  resetSecureStorageForTests()
  localStorage.clear()
})

function seedProfile(id: string) {
  saveProfileBirthDate(id, '2018-05-06')
  markGuidedSetupCustomized(id)
  saveMessageHistory({ profileId: id, paused: false, entries: [{ id: 'm', at: 1, text: `msg-${id}` }] })
  appendPartnerModel(id, ['I', 'want'], ['i', 'want'])
  saveAacProgress(emptyAacProgress(id))
  saveDailyUseState(recordAppSession(loadDailyUseState(), { profileId: id, ageSetting: '3-4', at: Date.now() }))
}

describe('deletes and resets', () => {
  it('removes every side store of a deleted profile', async () => {
    saveDailyUseState(emptyDailyUseState())
    seedProfile('kid-a')
    seedProfile('kid-b')
    saveBoardDraft('kid-a', lib)
    await writePreRestoreSafetySnapshot(buildBackupPayload(settings, {}))
    purgeProfileData('kid-a')
    await flushSecureStorage()
    await initSecureStorage({ provider })
    expect(loadProfileBirthDate('kid-a')).toBeNull()
    for (const map of [loadAllMessageHistory(), loadAllPartnerModelLogs(), loadAllAacProgress(), loadDailyUseState().byProfile]) {
      expect(Object.keys(map)).toEqual(['kid-b'])
    }
    expect(localStorage.getItem('soft-steps-guided-setup-by-profile')).not.toContain('kid-a')
    expect(loadBoardDraft()).toBeNull()
    expect(localStorage.getItem(SNAP)).toBeNull()
  })

  it('clears side data on board reset and on deletes inside the board', async () => {
    saveFavoritePlaceCoords('home', { lat: 1, lng: 2 })
    saveBoardDraft('kid-1', lib)
    await writePreRestoreSafetySnapshot(buildBackupPayload(settings, {}))
    purgeBoardSideData()
    expect(loadFavoritePlaceCoords('home')).toBeNull()
    expect(loadBoardDraft()).toBeNull()
    expect(localStorage.getItem(SNAP)).toBeNull()

    const place = { id: 'home', placeId: 'home', label: 'Home' } as AacFavoritePlace
    const prev = { ...lib, favoritePlaces: [place] }
    saveFavoritePlaceCoords('home', { lat: 1, lng: 2 })
    saveBoardDraft('kid-1', prev)
    cleanupAfterLibraryEdit(prev, { ...prev, lastPartnerUtterance: 'hi' })
    expect(loadBoardDraft()).not.toBeNull()
    cleanupAfterLibraryEdit(prev, { ...prev, favoritePlaces: [] })
    expect(loadFavoritePlaceCoords('home')).toBeNull()
    expect(loadBoardDraft()).toBeNull()
  })
})

describe('backups over encrypted storage', () => {
  it('includes decrypted data and restores it encrypted', async () => {
    saveSettings(settings)
    saveCheckIn({
      at: '2026-12-01T12:00:00.000Z',
      feelingId: 'sad',
      feelingLabel: 'Sad',
      bodyId: 'tummy',
      bodyLabel: 'Tummy',
      bodyLevel: 3,
      needId: 'hug',
      needLabel: 'Hug',
      sentence: 's',
    })
    saveAacProgress(emptyAacProgress('kid-1'))
    saveBoardDraft('kid-1', lib)
    const payload = buildBackupPayload(loadSettings(), {})
    expect(payload.checkIns).toHaveLength(1)
    expect(payload.aacProgressByProfile?.['kid-1']).toBeTruthy()

    const res = await commitBackupRestore(payload, loadSettings(), 'replace')
    expect(res.ok).toBe(true)
    expect(loadBoardDraft()).toBeNull()
    expect(JSON.parse(localStorage.getItem(SNAP)!).keyId).toBe('k1')
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull()
    expect(localStorage.getItem('soft-steps-checkin-history')).toMatch(/^ssenc1:/)

    await initSecureStorage({ provider })
    expect(loadCheckInHistory()).toHaveLength(1)
    const snap = await readPreRestoreSafetySnapshot()
    expect(snap?.settings.aacLibrary.sessionNotes[0]?.text).toBe('private note')
  })

  it('rolls back exact records when an encrypted write fails', async () => {
    saveSettings(settings)
    await flushSecureStorage()
    const before = localStorage.getItem('soft-steps-settings')
    const payload = buildBackupPayload(
      { ...settings, aacLibrary: { ...lib, sessionNotes: [{ id: 'n2', at: 2, text: 'x', author: 'SLP' }] } },
      {},
    )
    const real = Storage.prototype.setItem
    let failures = 0
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
      if (k === 'soft-steps-settings' && v !== before && failures < 2) {
        failures += 1
        throw new DOMException('full', 'QuotaExceededError')
      }
      real.call(this, k, v)
    })
    const res = await commitBackupRestore(payload, loadSettings(), 'replace')
    expect(res).toMatchObject({ ok: false, rolledBack: true })
    expect(localStorage.getItem('soft-steps-settings')).toBe(before)
    expect(loadSettings().aacLibrary.sessionNotes[0]?.text).toBe('private note')
  })

  it('refuses restore while storage is locked', async () => {
    saveSettings(settings)
    await flushSecureStorage()
    await initSecureStorage({ provider: fakeKeyProvider() })
    const res = await commitBackupRestore(buildBackupPayload(settings, {}), loadSettings(), 'replace')
    expect(res.ok).toBe(false)
  })

  it('migrates a legacy hex-keyed snapshot', async () => {
    const raw = new Uint8Array(32).fill(0xab)
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
    const iv = new Uint8Array(12)
    const cipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(buildBackupPayload(settings, {}))),
    )
    localStorage.setItem(LEGACY_KEY, 'ab'.repeat(32))
    localStorage.setItem(
      SNAP,
      JSON.stringify({
        version: 1,
        encrypted: true,
        format: 'softsteps-safety-snapshot',
        savedAt: new Date().toISOString(),
        iv: bufferToBase64(iv.buffer),
        ciphertext: bufferToBase64(cipher),
      }),
    )
    await migrateLegacySafetySnapshot()
    expect(localStorage.getItem(LEGACY_KEY)).toBeNull()
    expect(JSON.parse(localStorage.getItem(SNAP)!).keyId).toBe('k1')
    expect(await readPreRestoreSafetySnapshot()).not.toBeNull()
  })
})
