import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, emptyProgress } from '../types'
import {
  BACKUP_ENVELOPE_VERSION,
  BACKUP_FILE_EXTENSION,
  BACKUP_FORMAT_ID,
  BACKUP_PASSPHRASE_ITERATIONS,
  assertEncryptedBackupIntegrity,
  backupFilename,
  buildBackupPayload,
  daysSinceLastBackup,
  decryptBackup,
  encryptBackup,
  getLastBackupAt,
  markBackupExported,
  markEditsSinceBackup,
  migrateLegacyPayload,
  parseBackupFile,
  previewBackupPayload,
  setBackupNudgeOptIn,
  shouldNudgeBackup,
  sanitizeSettingsForBackup,
  validateProgressMap,
  validateRestoredSettings,
  mergeRestoredSettings,
  writePreRestoreSafetySnapshot,
  readPreRestoreSafetySnapshot,
  type SoftStepsEncryptedBackup,
} from './backup'

afterEach(() => {
  localStorage.clear()
})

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

  it('merges profiles without dropping the device PIN', () => {
    const current = {
      ...DEFAULT_SETTINGS,
      pinHash: 'keep',
      pinSalt: 'keep-salt',
      pinIsDefault: false,
      profiles: [{ ...DEFAULT_SETTINGS.profiles[0]!, id: 'kid-1', name: 'A' }],
    }
    const incoming = {
      ...DEFAULT_SETTINGS,
      profiles: [
        { ...DEFAULT_SETTINGS.profiles[0]!, id: 'kid-2', name: 'B' },
        { ...DEFAULT_SETTINGS.profiles[0]!, id: 'kid-1', name: 'A-updated' },
      ],
    }
    const merged = mergeRestoredSettings(incoming, current)
    expect(merged.pinHash).toBe('keep')
    expect(merged.profiles.map((p) => p.id).sort()).toEqual(['kid-1', 'kid-2'])
    expect(merged.profiles.find((p) => p.id === 'kid-1')?.name).toBe('A-updated')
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

describe('backup encrypt / decrypt round trip (v3 passphrase)', () => {
  it('round-trips with a caregiver passphrase and rejects wrong passphrase', async () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      pin: '1234',
      pinHash: 'should-not-ship',
      pinSalt: 'should-not-ship',
      ageBand: '7-8' as const,
      aacLibrary: {
        ...DEFAULT_SETTINGS.aacLibrary,
        buttons: DEFAULT_SETTINGS.aacLibrary.buttons.map((b, i) =>
          i === 0
            ? {
                ...b,
                photoDataUrl: `data:image/png;base64,${'A'.repeat(1200)}`,
                audioDataUrl: `data:audio/wav;base64,${'B'.repeat(2400)}`,
              }
            : b,
        ),
      },
    }
    const progress = { 'kid-1': emptyProgress() }
    progress['kid-1'].abc.attempts = 4
    const payload = buildBackupPayload(settings, progress, { scope: 'all-profiles' })
    expect(payload.version).toBe(3)
    expect(payload.settings.pinHash).toBe('')
    expect(payload.scope).toBe('all-profiles')

    const preview = previewBackupPayload(payload)
    expect(preview.photoCount).toBeGreaterThanOrEqual(1)
    expect(preview.voiceClipCount).toBeGreaterThanOrEqual(1)
    expect(preview.approxBytes).toBeGreaterThan(3000)

    const encrypted = await encryptBackup(payload, 'correct horse battery')
    expect(encrypted.encrypted).toBe(true)
    expect(encrypted.version).toBe(BACKUP_ENVELOPE_VERSION)
    expect(encrypted.format).toBe(BACKUP_FORMAT_ID)
    expect(encrypted.iterations).toBe(BACKUP_PASSPHRASE_ITERATIONS)
    expect(encrypted.keyHint).toBe('passphrase')
    expect(encrypted.ciphertext).toBeTruthy()

    const raw = JSON.stringify(encrypted)
    const parsed = parseBackupFile(raw)
    expect(parsed).toMatchObject({ version: 3, encrypted: true, format: BACKUP_FORMAT_ID })
    expect(assertEncryptedBackupIntegrity(parsed as SoftStepsEncryptedBackup)).toEqual({ ok: true })

    const wrong = await decryptBackup(encrypted, 'wrong passphrase')
    expect(wrong).toBeNull()

    const plain = await decryptBackup(encrypted, 'correct horse battery')
    expect(plain).not.toBeNull()
    expect(plain!.settings.ageBand).toBe('7-8')
    expect(plain!.settings.pinHash).toBe('')
    expect(plain!.progressByProfile['kid-1'].abc.attempts).toBe(4)
    expect(plain!.settings.aacLibrary.buttons[0]?.photoDataUrl?.startsWith('data:image')).toBe(true)
  }, 60_000)

  it('rejects tampered ciphertext via AES-GCM integrity', async () => {
    const payload = buildBackupPayload(DEFAULT_SETTINGS, { 'kid-1': emptyProgress() })
    const encrypted = await encryptBackup(payload, 'tamper-test-pass', { iterations: 50_000 })
    const bytes = Uint8Array.from(atob(encrypted.ciphertext), (c) => c.charCodeAt(0))
    bytes[0] = (bytes[0]! + 1) % 256
    let binary = ''
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!)
    const tampered: SoftStepsEncryptedBackup = {
      ...encrypted,
      ciphertext: btoa(binary),
    }
    expect(await decryptBackup(tampered, 'tamper-test-pass')).toBeNull()
  })

  it('still decrypts legacy v2 PIN-iteration envelopes (version migration)', async () => {
    const payload = buildBackupPayload(DEFAULT_SETTINGS, {})
    // Simulate a v2 file: lower iterations, no format id, keyHint pin
    const v2 = await encryptBackup(payload, '2468', { iterations: 50_000, keyHint: 'pin' })
    const legacyEnvelope: SoftStepsEncryptedBackup = {
      ...v2,
      version: 2,
      format: undefined,
    }
    const plain = await decryptBackup(legacyEnvelope, '2468')
    expect(plain).not.toBeNull()
    expect(plain!.settings.aacLibrary).toBeTruthy()
  })

  it('defaults new exports to high passphrase iterations', async () => {
    const encrypted = await encryptBackup(
      buildBackupPayload(DEFAULT_SETTINGS, {}),
      'iteration-check-passphrase',
    )
    expect(encrypted.iterations).toBe(BACKUP_PASSPHRASE_ITERATIONS)
  }, 60_000)

  it('migrates legacy v1 plaintext into v3 payload shape', () => {
    const legacy = {
      version: 1 as const,
      exportedAt: '2024-01-01T00:00:00.000Z',
      settings: sanitizeSettingsForBackup(DEFAULT_SETTINGS),
      progressByProfile: { 'kid-1': emptyProgress() },
      checkIns: [],
    }
    const migrated = migrateLegacyPayload(legacy)
    expect(migrated.version).toBe(3)
    expect(migrated.aacProgressByProfile).toEqual({})
  })

  it('rejects malformed backup JSON and bad integrity', () => {
    expect(parseBackupFile('not-json')).toBeNull()
    expect(parseBackupFile('{"version":9}')).toBeNull()
    expect(
      assertEncryptedBackupIntegrity({
        version: 3,
        encrypted: true,
        format: 'nope' as never,
        exportedAt: '',
        kdf: 'PBKDF2-SHA256',
        iterations: 600_000,
        salt: 'abcd',
        iv: 'YQ==',
        ciphertext: 'YQ==',
      }).ok,
    ).toBe(false)
  })

  it('names files with the custom extension', () => {
    expect(backupFilename('2026-12-10')).toBe(`soft-steps-backup-2026-12-10${BACKUP_FILE_EXTENSION}`)
  })
})

describe('backup meta + safety snapshot', () => {
  it('tracks last backup and opt-in nudge', () => {
    expect(getLastBackupAt()).toBeNull()
    expect(daysSinceLastBackup()).toBeNull()
    markBackupExported('2026-12-01T12:00:00.000Z')
    expect(getLastBackupAt()).toBe('2026-12-01T12:00:00.000Z')
    expect(daysSinceLastBackup(Date.parse('2026-12-10T12:00:00.000Z'))).toBe(9)

    setBackupNudgeOptIn(true)
    markEditsSinceBackup()
    expect(shouldNudgeBackup()).toBe(true)
  })

  it('writes and reads a pre-restore safety snapshot', () => {
    const payload = buildBackupPayload(DEFAULT_SETTINGS, { 'kid-1': emptyProgress() })
    writePreRestoreSafetySnapshot(payload)
    const snap = readPreRestoreSafetySnapshot()
    expect(snap?.settings.activeProfileId).toBe(DEFAULT_SETTINGS.activeProfileId)
  })
})
