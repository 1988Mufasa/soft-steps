import { describe, expect, it } from 'vitest'
import { createDefaultAacLibrary } from '../data/aacPresets'
import { redactUsageLogForExport, sanitizeAacLibraryForExport } from './aacExportSanitize'
import { buildAacBoardExport } from './aacBoardTransfer'
import { buildDevicePackage } from './aacDevicePackage'

describe('aac export sanitize', () => {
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
    }
    const board = buildAacBoardExport(dirty)
    expect(JSON.stringify(board)).not.toContain('board-label')
    expect(JSON.stringify(board)).not.toContain('1.23')

    const device = buildDevicePackage(dirty)
    expect(device.messageHistoryByProfile).toBeUndefined()
    expect(JSON.stringify(device)).not.toContain('board-label')
    expect(JSON.stringify(device)).not.toContain('1.23')
  })
})
