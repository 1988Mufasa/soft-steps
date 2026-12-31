import { afterEach, describe, expect, it } from 'vitest'
import { createDefaultAacLibrary } from '../data/aacPresets'
import { emptyAacProgress, loadAllAacProgress, saveAllAacProgress } from '../data/aacProgress'
import { loadAllMessageHistory, saveAllMessageHistory } from '../data/aacMessageHistory'
import {
  AAC_DEVICE_PACKAGE_KIND,
  applyFlexibleAacImport,
  buildDevicePackage,
  parseFlexibleAacImport,
} from './aacDevicePackage'
import { AAC_BOARD_IMPORT_MAX_CHARS } from './aacImportValidate'

afterEach(() => {
  localStorage.clear()
})

function samplePackage() {
  const library = createDefaultAacLibrary()
  return {
    kind: AAC_DEVICE_PACKAGE_KIND,
    version: 1 as const,
    exportedAt: '2026-12-01T00:00:00.000Z',
    library,
    progressByProfile: {
      'kid-1': {
        profileId: 'kid-1',
        level: '5-6',
        masteredWords: {},
        masteredPhrases: {},
        sessions: [],
        streakDays: 1,
        bestStreakDays: 1,
        lastActiveDayKey: '2026-12-01',
        totalTaps: 4,
        totalSpeakPresses: 1,
        encouragementSeenAt: null,
      },
    },
    messageHistoryByProfile: {
      'kid-1': {
        profileId: 'kid-1',
        paused: false,
        entries: [{ id: 'm1', at: 1, text: 'imported utterance' }],
      },
    },
  }
}

describe('device package parse vs apply', () => {
  it('omits spoken phrases from progress and keeps local ones on import', () => {
    const phrases = { 'typed:secret': { id: 'typed:secret', label: 'secret', taps: 3, firstAt: 1, lastAt: 1 } }
    saveAllAacProgress({ 'kid-1': { ...emptyAacProgress('kid-1'), totalTaps: 2, masteredPhrases: phrases } })
    const pkg = buildDevicePackage(createDefaultAacLibrary())
    expect(pkg.progressByProfile['kid-1']?.masteredPhrases).toEqual({})
    expect(pkg.progressByProfile['kid-1']?.totalTaps).toBe(2)
    expect(JSON.stringify(pkg)).not.toContain('secret')
    applyFlexibleAacImport(parseFlexibleAacImport(JSON.stringify(pkg))!)
    expect(loadAllAacProgress()['kid-1']?.masteredPhrases).toEqual(phrases)
  })

  it('does not write progress or message history during parse', () => {
    saveAllAacProgress({})
    saveAllMessageHistory({})
    const parsed = parseFlexibleAacImport(JSON.stringify(samplePackage()))
    expect(parsed?.hasProgress).toBe(true)
    expect(loadAllAacProgress()).toEqual({})
    expect(loadAllMessageHistory()).toEqual({})
  })

  it('writes progress and history only after apply', () => {
    const parsed = parseFlexibleAacImport(JSON.stringify(samplePackage()))
    expect(parsed).toBeTruthy()
    applyFlexibleAacImport(parsed!)
    expect(loadAllAacProgress()['kid-1']?.totalTaps).toBe(4)
    expect(loadAllMessageHistory()['kid-1']?.entries[0]?.text).toBe('imported utterance')
  })

  it('caps and type-checks history entries on parse', () => {
    const dirty = samplePackage()
    dirty.messageHistoryByProfile['kid-1']!.entries = [
      { id: 'ok', at: 1, text: 'kept' },
      { id: 2 as unknown as string, at: 1, text: 'bad-id' },
      { id: 'long', at: 1, text: 'x'.repeat(500) },
    ]
    const parsed = parseFlexibleAacImport(JSON.stringify(dirty))
    const entries = parsed?.devicePackage?.messageHistoryByProfile?.['kid-1']?.entries ?? []
    expect(entries.map((e) => e.id)).toEqual(['ok', 'long'])
    expect(entries[1]?.text.length).toBe(200)
  })

  it('rejects oversized import text before parse', () => {
    expect(parseFlexibleAacImport('x'.repeat(AAC_BOARD_IMPORT_MAX_CHARS + 1))).toBeNull()
  })

  it('rejects libraries missing buttons arrays', () => {
    const raw = JSON.stringify({
      kind: AAC_DEVICE_PACKAGE_KIND,
      version: 1,
      library: { prefs: {}, categories: [] },
      progressByProfile: {},
    })
    expect(parseFlexibleAacImport(raw)).toBeNull()
  })
})
