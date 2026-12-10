import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, emptyProgress } from '../types'
import {
  buildBackupPayload,
  decryptBackup,
  encryptBackup,
  parseBackupFile,
  sanitizeSettingsForBackup,
  validateProgressMap,
  validateRestoredSettings,
} from './backup'

describe('backup sanitize + validate', () => {
  it('strips PIN secrets from exported settings', () => {
    const dirty = {
      ...DEFAULT_SETTINGS,
      pin: '1234',
      pinHash: 'abc',
      pinSalt: 'def',
      pinIterations: 210_000,
    }
    const clean = sanitizeSettingsForBackup(dirty)
    expect(clean.pin).toBe('')
    expect(clean.pinHash).toBe('')
    expect(clean.pinSalt).toBe('')
    expect(clean.pinIterations).toBeUndefined()
    expect(clean.pinIsDefault).toBe(dirty.pinIsDefault)
  })

  it('keeps the device PIN when restoring settings', () => {
    const current = {
      ...DEFAULT_SETTINGS,
      pinHash: 'device-hash',
      pinSalt: 'device-salt',
      pinIterations: 210_000,
      pinIsDefault: false,
      ageBand: '5-6' as const,
    }
    const incoming = {
      ...DEFAULT_SETTINGS,
      pin: '9999',
      pinHash: 'evil',
      pinSalt: 'evil',
      ageBand: '9-10' as const,
      sensory: { ...DEFAULT_SETTINGS.sensory, softAudio: true },
    }
    const next = validateRestoredSettings(incoming, current)
    expect(next.pin).toBe('')
    expect(next.pinHash).toBe('device-hash')
    expect(next.pinSalt).toBe('device-salt')
    expect(next.pinIterations).toBe(210_000)
    expect(next.pinIsDefault).toBe(false)
    expect(next.ageBand).toBe('9-10')
    expect(next.sensory.softAudio).toBe(true)
  })

  it('coerces progress maps safely', () => {
    expect(validateProgressMap(undefined)).toEqual({})
    const map = validateProgressMap({
      kid: { ...emptyProgress(), abc: { attempts: 2, correct: 1, bestStreak: 1, lastPlayedAt: null } },
    })
    expect(map.kid.abc.attempts).toBe(2)
    expect(map.kid.shapes.attempts).toBe(0)
  })
})

describe('backup encrypt / decrypt round trip', () => {
  it('round-trips an encrypted backup with the grown-up PIN', async () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      pin: '1234',
      pinHash: 'should-not-ship',
      pinSalt: 'should-not-ship',
      ageBand: '7-8' as const,
    }
    const progress = { 'kid-1': emptyProgress() }
    progress['kid-1'].abc.attempts = 4
    const payload = buildBackupPayload(settings, progress)
    expect(payload.version).toBe(2)
    expect(payload.settings.pinHash).toBe('')

    const encrypted = await encryptBackup(payload, '2468')
    expect(encrypted.encrypted).toBe(true)
    expect(encrypted.ciphertext).toBeTruthy()

    const raw = JSON.stringify(encrypted)
    const parsed = parseBackupFile(raw)
    expect(parsed).toMatchObject({ version: 2, encrypted: true })

    const wrong = await decryptBackup(encrypted, '0000')
    expect(wrong).toBeNull()

    const plain = await decryptBackup(encrypted, '2468')
    expect(plain).not.toBeNull()
    expect(plain!.settings.ageBand).toBe('7-8')
    expect(plain!.settings.pinHash).toBe('')
    expect(plain!.progressByProfile['kid-1'].abc.attempts).toBe(4)
  })

  it('rejects malformed backup JSON', () => {
    expect(parseBackupFile('not-json')).toBeNull()
    expect(parseBackupFile('{"version":9}')).toBeNull()
  })
})
