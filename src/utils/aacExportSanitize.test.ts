import { describe, expect, it } from 'vitest'
import { createDefaultAacLibrary } from '../data/aacPresets'
import {
  keepLocalRecentPhrases,
  redactCheckInsForExport,
  redactPartnerModelLogsForExport,
  redactUsageLogForExport,
  sanitizeAacLibraryForExport,
} from './aacExportSanitize'
import { buildAacBoardExport } from './aacBoardTransfer'
import { buildDevicePackage } from './aacDevicePackage'

describe('aac export sanitize', () => {
  it('strips recent phrases from every board export and keeps local ones on import', () => {
    const recent = [{ id: 'r1', label: 'secretrecent', speak: 'secretrecent', words: ['secretrecent'], savedAt: 1 }]
    const saved = [{ id: 's1', label: 'kept', speak: 'kept', words: ['kept'], savedAt: 1 }]
    const dirty = { ...createDefaultAacLibrary(), recentPhrases: recent, savedPhrases: saved }
    for (const out of [
      sanitizeAacLibraryForExport(dirty),
      buildAacBoardExport(dirty).library,
      buildDevicePackage(dirty).library,
    ]) {
      expect(out.recentPhrases).toEqual([])
      expect(JSON.stringify(out)).not.toContain('secretrecent')
      expect(out.savedPhrases).toEqual(saved)
      expect(keepLocalRecentPhrases(out, dirty).recentPhrases).toEqual(recent)
    }
    expect(dirty.recentPhrases).toEqual(recent)
    const other = { ...dirty, recentPhrases: saved }
    expect(keepLocalRecentPhrases(other, dirty).recentPhrases).toEqual(saved)
  })

  it('redacts usageLog labels but keeps metadata', () => {
    const redacted = redactUsageLogForExport([
      {
        id: 'u1',
        at: 1,
        kind: 'single',
        actor: 'child',
        label: 'want eat',
        buttonId: 'want',
        hour: 12,
      },
    ])
    expect(redacted[0]?.label).toBe('')
    expect(redacted[0]?.buttonId).toBe('want')
    expect(redacted[0]?.kind).toBe('single')
    expect(redacted[0]?.actor).toBe('child')
  })

  it('sanitizes library for board / Admin JSON (no labels, no GPS)', () => {
    const dirty = {
      ...createDefaultAacLibrary(),
      usageLog: [
        {
          id: 'u1',
          at: 1,
          kind: 'single' as const,
          actor: 'child' as const,
          label: 'secret phrase',
          buttonId: 'i',
        },
      ],
      favoritePlaces: [
        {
          id: 'f1',
          placeId: 'home' as const,
          label: 'Home',
          lat: 39.77,
          lng: -86.15,
          radiusM: 150,
        },
      ],
    }
    const safe = sanitizeAacLibraryForExport(dirty)
    expect(safe.usageLog[0]?.label).toBe('')
    expect(JSON.stringify(safe)).not.toContain('secret phrase')
    expect(safe.favoritePlaces[0]?.lat).toBeUndefined()
    expect(safe.favoritePlaces[0]?.lng).toBeUndefined()
    expect(JSON.stringify(safe)).not.toContain('39.77')
  })

  it('board export and device package use the sanitize path', () => {
    const dirty = {
      ...createDefaultAacLibrary(),
      usageLog: [
        {
          id: 'u1',
          at: 1,
          kind: 'single' as const,
          actor: 'child' as const,
          label: 'board-label',
        },
      ],
      favoritePlaces: [
        { id: 'f1', placeId: 'home' as const, label: 'Home', lat: 1.23, lng: 4.56, radiusM: 100 },
      ],
      lastPartnerUtterance: 'admin partner text',
      sessionNotes: [{ id: 'n-admin', at: 1, text: 'admin session text', author: 'SLP' }],
    }
    const board = buildAacBoardExport(dirty)
    expect(JSON.stringify(board)).not.toContain('board-label')
    expect(JSON.stringify(board)).not.toContain('1.23')
    expect(board.library.lastPartnerUtterance).toBe('')
    expect(board.library.sessionNotes[0]?.text).toBe('')
    expect(JSON.stringify(board)).not.toContain('admin partner text')
    expect(JSON.stringify(board)).not.toContain('admin session text')

    const device = buildDevicePackage(dirty)
    expect(device.messageHistoryByProfile).toBeUndefined()
    expect(JSON.stringify(device)).not.toContain('board-label')
    expect(JSON.stringify(device)).not.toContain('1.23')
    expect(device.library.lastPartnerUtterance).toBe('')
    expect(device.library.sessionNotes[0]?.text).toBe('')
    expect(JSON.stringify(device)).not.toContain('admin partner text')
    expect(JSON.stringify(device)).not.toContain('admin session text')
  })

  it('scrubs last partner utterance and session-note text from library export', () => {
    const dirty = {
      ...createDefaultAacLibrary(),
      lastPartnerUtterance: 'partner said juice please',
      sessionNotes: [
        { id: 'n1', at: 1, text: 'modeled I want more', author: 'SLP' },
      ],
    }
    const safe = sanitizeAacLibraryForExport(dirty)
    expect(safe.lastPartnerUtterance).toBe('')
    expect(safe.sessionNotes[0]?.id).toBe('n1')
    expect(safe.sessionNotes[0]?.author).toBe('SLP')
    expect(safe.sessionNotes[0]?.text).toBe('')
    expect(JSON.stringify(safe)).not.toContain('partner said juice please')
    expect(JSON.stringify(safe)).not.toContain('modeled I want more')
  })

  it('scrubs Speech Map hear/say text from library export', () => {
    const dirty = {
      ...createDefaultAacLibrary(),
      speechMap: [
        {
          id: 'sm-1',
          hear: 'nana',
          say: 'I want a banana',
          emoji: '🗣️',
        },
      ],
    }
    const safe = sanitizeAacLibraryForExport(dirty)
    expect(safe.speechMap[0]?.id).toBe('sm-1')
    expect(safe.speechMap[0]?.hear).toBe('')
    expect(safe.speechMap[0]?.say).toBe('')
    expect(JSON.stringify(safe)).not.toContain('nana')
    expect(JSON.stringify(safe)).not.toContain('I want a banana')
  })

  it('redacts check-in sentences and partner-model labels while keeping ids', () => {
    const checkIns = redactCheckInsForExport([
      {
        at: '2026-12-01T00:00:00.000Z',
        feelingId: 'happy',
        feelingLabel: 'Happy',
        bodyId: 'ok',
        bodyLabel: 'OK',
        bodyLevel: 1,
        needId: 'break',
        needLabel: 'Break',
        sentence: 'I feel happy. I need a break.',
      },
    ])
    expect(checkIns[0]?.feelingId).toBe('happy')
    expect(checkIns[0]?.sentence).toBe('')

    const logs = redactPartnerModelLogsForExport({
      'kid-1': {
        entries: [
          {
            id: 'pm-1',
            at: 1,
            labels: ['I', 'want', 'help'],
            buttonIds: ['i', 'want', 'help'],
            profileId: 'kid-1',
          },
        ],
      },
    })
    expect(logs['kid-1']?.entries[0]?.id).toBe('pm-1')
    expect(logs['kid-1']?.entries[0]?.buttonIds).toEqual(['i', 'want', 'help'])
    expect(logs['kid-1']?.entries[0]?.labels).toEqual([])
  })
})

