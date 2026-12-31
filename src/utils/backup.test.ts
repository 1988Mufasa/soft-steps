import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyDailyUseState, saveDailyUseState } from '../data/aacDailyUse'
import { DEFAULT_SETTINGS, emptyProgress } from '../types'
import { emptyAacProgress, loadAllAacProgress, saveAacProgress } from '../data/aacProgress'
import { saveMessageHistory, loadAllMessageHistory } from '../data/aacMessageHistory'
import {
  BACKUP_ENVELOPE_VERSION,
  BACKUP_FILE_EXTENSION,
  BACKUP_FORMAT_ID,
  BACKUP_IV_BYTES,
  BACKUP_MAX_KDF_ITERATIONS,
  BACKUP_MAX_RAW_CHARS,
  BACKUP_MIN_PASSPHRASE_LEN,
  BACKUP_PASSPHRASE_ITERATIONS,
  BACKUP_SALT_BYTES,
  assertEncryptedBackupIntegrity,
  applyBackupPayload,
  backupFilename,
  backupPayloadOmitsBirthDates,
  backupPayloadOmitsStrictLockSecrets,
  buildBackupPayload,
  commitBackupRestore,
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
  type SoftStepsBackupPayload,
  type SoftStepsEncryptedBackup,
} from './backup'
import {
  enableStrictLockMode,
  generateRecoveryCode,
  loadStrictLockState,
  resetStrictLockStateForTests,
  STRICT_LOCK_GUARD,
} from '../security/strictLockMode'
import { loadSettings, saveSettings } from '../store/storage'
import { bufferToBase64, deriveBackupKey } from '../security/pinCrypto'
import { saveCheckIn, loadCheckInHistory } from '../data/checkIn'
import {
  appendPartnerModel,
  loadAllPartnerModelLogs,
  saveAllPartnerModelLogs,
} from '../data/aacPartnerModelLog'
import { loadProfileBirthDate } from '../data/profileBirthDate'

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

  it('redacts usageLog labels and strips favorite lat/lng from export settings', () => {
    const dirty = {
      ...DEFAULT_SETTINGS,
      aacLibrary: {
        ...DEFAULT_SETTINGS.aacLibrary,
        usageLog: [
          {
            id: 'u1',
            at: 1,
            kind: 'single' as const,
            actor: 'child' as const,
            label: 'I want juice',
            buttonId: 'want',
          },
        ],
        favoritePlaces: [
          {
            id: 'f1',
            placeId: 'home' as const,
            label: 'Home',
            lat: 39.768,
            lng: -86.158,
            radiusM: 150,
          },
        ],
      },
    }
    const clean = sanitizeSettingsForBackup(dirty, { redactUsageLabels: true })
    expect(clean.aacLibrary.usageLog[0]?.label).toBe('')
    expect(clean.aacLibrary.usageLog[0]?.buttonId).toBe('want')
    expect(clean.aacLibrary.favoritePlaces[0]?.lat).toBeUndefined()
    expect(clean.aacLibrary.favoritePlaces[0]?.lng).toBeUndefined()
    expect(clean.aacLibrary.favoritePlaces[0]?.label).toBe('Home')
    expect(JSON.stringify(clean)).not.toContain('I want juice')
    expect(JSON.stringify(clean)).not.toContain('39.768')
  })

  it('redacts check-in sentences, partner-model labels, last utterance, and session notes', () => {
    saveCheckIn({
      at: '2026-12-01T12:00:00.000Z',
      feelingId: 'sad',
      feelingLabel: 'Sad',
      bodyId: 'tummy',
      bodyLabel: 'Tummy',
      bodyLevel: 3,
      needId: 'hug',
      needLabel: 'Hug',
      sentence: 'secret check-in sentence',
    })
    appendPartnerModel('kid-1', ['I', 'need', 'help'], ['i', 'need', 'help'])
    const dirty = {
      ...DEFAULT_SETTINGS,
      aacLibrary: {
        ...DEFAULT_SETTINGS.aacLibrary,
        lastPartnerUtterance: 'secret partner utterance',
        sessionNotes: [{ id: 'n1', at: 1, text: 'secret session note', author: 'SLP' }],
      },
    }
    const payload = buildBackupPayload(dirty, { 'kid-1': emptyProgress() })
    expect(payload.checkIns[0]?.feelingId).toBe('sad')
    expect(payload.checkIns[0]?.sentence).toBe('')
    expect(payload.partnerModelByProfile?.['kid-1']?.entries[0]?.id).toBeTruthy()
    expect(payload.partnerModelByProfile?.['kid-1']?.entries[0]?.labels).toEqual([])
    expect(payload.partnerModelByProfile?.['kid-1']?.entries[0]?.buttonIds).toEqual([
      'i',
      'need',
      'help',
    ])
    expect(payload.settings.aacLibrary.lastPartnerUtterance).toBe('')
    expect(payload.settings.aacLibrary.sessionNotes[0]?.text).toBe('')
    const raw = JSON.stringify(payload)
    expect(raw).not.toContain('secret check-in sentence')
    expect(raw).not.toContain('secret partner utterance')
    expect(raw).not.toContain('secret session note')
  })

  it('redacts Speech Map hear/say from caregiver backup export', () => {
    const dirty = {
      ...DEFAULT_SETTINGS,
      aacLibrary: {
        ...DEFAULT_SETTINGS.aacLibrary,
        speechMap: [{ id: 'sm-1', hear: 'secret-hear', say: 'secret-say', emoji: '🗣️' }],
      },
    }
    const payload = buildBackupPayload(dirty, { 'kid-1': emptyProgress() })
    expect(payload.settings.aacLibrary.speechMap[0]?.id).toBe('sm-1')
    expect(payload.settings.aacLibrary.speechMap[0]?.hear).toBe('')
    expect(payload.settings.aacLibrary.speechMap[0]?.say).toBe('')
    expect(JSON.stringify(payload)).not.toContain('secret-hear')
    expect(JSON.stringify(payload)).not.toContain('secret-say')
  })

  it('omits recent phrases from backups without wiping them on restore', async () => {
    const recent = [{ id: 'r1', label: 'secretrecent', speak: 'secretrecent', words: ['secretrecent'], savedAt: 1 }]
    const pid = DEFAULT_SETTINGS.activeProfileId
    const phrases = { 'typed:secretrecent': { id: 'typed:secretrecent', label: 'secretrecent', taps: 3, firstAt: 1, lastAt: 1 } }
    const words = { want: { id: 'want', label: 'want', taps: 5, firstAt: 1, lastAt: 1 } }
    saveAacProgress({ ...emptyAacProgress(pid), masteredWords: words, masteredPhrases: phrases })
    const local = {
      ...DEFAULT_SETTINGS,
      aacLibrary: { ...DEFAULT_SETTINGS.aacLibrary, recentPhrases: recent },
    }
    for (const scope of ['all-profiles', 'active-profile'] as const) {
      const payload = buildBackupPayload(local, {}, { scope })
      expect(payload.settings.aacLibrary.recentPhrases).toEqual([])
      expect(payload.aacProgressByProfile?.[pid]?.masteredPhrases).toEqual({})
      expect(payload.aacProgressByProfile?.[pid]?.masteredWords).toEqual(words)
      expect(JSON.stringify(payload)).not.toContain('secretrecent')
    }
    const payload = buildBackupPayload(local, {})
    for (const mode of ['replace', 'merge'] as const) {
      expect(applyBackupPayload(payload, local, mode).aacLibrary.recentPhrases).toEqual(recent)
      expect(loadAllAacProgress()[pid]?.masteredPhrases).toEqual(phrases)
    }
    expect(
      applyBackupPayload(payload, DEFAULT_SETTINGS, 'replace').aacLibrary.recentPhrases,
    ).toEqual([])

    // Same shape as an older backup and as the device-local rollback snapshot.
    const older = buildBackupPayload(local, {}, {
      redactUsageLabels: false,
      includeCommunicationText: true,
    })
    expect(older.settings.aacLibrary.recentPhrases).toEqual(recent)
    localStorage.clear()
    const file = await encryptBackup(older, 'older-backup-pass', { iterations: 10_000 })
    const opened = await decryptBackup(file, 'older-backup-pass')
    expect(
      applyBackupPayload(opened!, DEFAULT_SETTINGS, 'replace').aacLibrary.recentPhrases,
    ).toEqual(recent)
    expect(loadAllAacProgress()[pid]?.masteredPhrases).toEqual(phrases)
  })

  it('keeps check-in sentences on a device-local safety snapshot', () => {
    saveCheckIn({
      at: '2026-12-01T12:00:00.000Z',
      feelingId: 'sad',
      feelingLabel: 'Sad',
      bodyId: 'tummy',
      bodyLabel: 'Tummy',
      bodyLevel: 3,
      needId: 'hug',
      needLabel: 'Hug',
      sentence: 'keep this sentence locally',
    })
    const snap = buildBackupPayload(DEFAULT_SETTINGS, { 'kid-1': emptyProgress() }, {
      includeMessageHistory: true,
      redactUsageLabels: false,
      includeCommunicationText: true,
    })
    expect(snap.checkIns[0]?.sentence).toBe('keep this sentence locally')
  })

  it('restores older backups that still contain check-in sentences and partner labels', () => {
    const older: SoftStepsBackupPayload = {
      version: 3,
      exportedAt: new Date().toISOString(),
      settings: sanitizeSettingsForBackup(DEFAULT_SETTINGS, { redactUsageLabels: false }),
      progressByProfile: { 'kid-1': emptyProgress() },
      checkIns: [
        {
          at: '2026-11-01T00:00:00.000Z',
          feelingId: 'happy',
          feelingLabel: 'Happy',
          bodyId: 'ok',
          bodyLabel: 'OK',
          bodyLevel: 1,
          needId: 'break',
          needLabel: 'Break',
          sentence: 'legacy check-in sentence',
        },
      ],
      partnerModelByProfile: {
        'kid-1': {
          entries: [
            {
              id: 'pm-old',
              at: 2,
              labels: ['want', 'more'],
              buttonIds: ['want', 'more'],
              profileId: 'kid-1',
            },
          ],
        },
      },
    }
    applyBackupPayload(older, DEFAULT_SETTINGS, 'replace')
    expect(loadCheckInHistory()[0]?.sentence).toBe('legacy check-in sentence')
    expect(loadAllPartnerModelLogs()['kid-1']?.entries[0]?.labels).toEqual(['want', 'more'])
  })

  it('restores redacted partner-model entries that kept ids and button ids', () => {
    saveAllPartnerModelLogs({})
    const redacted: SoftStepsBackupPayload = {
      version: 3,
      exportedAt: new Date().toISOString(),
      settings: sanitizeSettingsForBackup(DEFAULT_SETTINGS, { redactUsageLabels: false }),
      progressByProfile: { 'kid-1': emptyProgress() },
      checkIns: [],
      partnerModelByProfile: {
        'kid-1': {
          entries: [
            {
              id: 'pm-redacted',
              at: 3,
              labels: [],
              buttonIds: ['i', 'want'],
              profileId: 'kid-1',
            },
          ],
        },
      },
    }
    applyBackupPayload(redacted, DEFAULT_SETTINGS, 'replace')
    expect(loadAllPartnerModelLogs()['kid-1']?.entries[0]?.id).toBe('pm-redacted')
    expect(loadAllPartnerModelLogs()['kid-1']?.entries[0]?.buttonIds).toEqual(['i', 'want'])
  })

  it('keeps autoAgeEnabled after restore without writing a birth date', () => {
    const incoming = {
      ...DEFAULT_SETTINGS,
      profiles: [
        {
          ...DEFAULT_SETTINGS.profiles[0]!,
          autoAgeEnabled: true,
        },
      ],
    }
    const restored = applyBackupPayload(
      {
        version: 3,
        exportedAt: new Date().toISOString(),
        settings: sanitizeSettingsForBackup(incoming),
        progressByProfile: {},
        checkIns: [],
      },
      DEFAULT_SETTINGS,
      'replace',
    )
    expect(restored.profiles[0]?.autoAgeEnabled).toBe(true)
    expect(loadProfileBirthDate(restored.profiles[0]!.id)).toBeNull()
  })

  it('omits message history text from caregiver backup export', () => {
    saveMessageHistory({
      profileId: 'kid-1',
      paused: false,
      entries: [{ id: 'm1', at: 1, text: 'secret utterance' }],
    })
    const payload = buildBackupPayload(DEFAULT_SETTINGS, { 'kid-1': emptyProgress() })
    expect(payload.messageHistoryByProfile).toBeUndefined()
    expect(JSON.stringify(payload)).not.toContain('secret utterance')
  })

  it('keeps message history when restoring an older backup that included it', () => {
    saveMessageHistory({
      profileId: 'kid-1',
      paused: false,
      entries: [{ id: 'local', at: 1, text: 'keep-me-local' }],
    })

    const older: SoftStepsBackupPayload = {
      version: 3,
      exportedAt: new Date().toISOString(),
      settings: sanitizeSettingsForBackup(DEFAULT_SETTINGS, { redactUsageLabels: false }),
      progressByProfile: { 'kid-1': emptyProgress() },
      checkIns: [],
      messageHistoryByProfile: {
        'kid-1': {
          profileId: 'kid-1',
          paused: false,
          entries: [{ id: 'old', at: 2, text: 'from-old-backup' }],
        },
      },
    }
    applyBackupPayload(older, DEFAULT_SETTINGS, 'replace')
    expect(loadAllMessageHistory()['kid-1']?.entries[0]?.text).toBe('from-old-backup')

    // New-style export without the field must not wipe device history on replace.
    saveMessageHistory({
      profileId: 'kid-1',
      paused: false,
      entries: [{ id: 'local2', at: 3, text: 'still-here' }],
    })
    const newer = buildBackupPayload(DEFAULT_SETTINGS, { 'kid-1': emptyProgress() })
    expect(newer.messageHistoryByProfile).toBeUndefined()
    applyBackupPayload(newer, DEFAULT_SETTINGS, 'replace')
    expect(loadAllMessageHistory()['kid-1']?.entries[0]?.text).toBe('still-here')
  })

  it('sanitizes restored message history so text is a bounded string', () => {
    const older: SoftStepsBackupPayload = {
      version: 3,
      exportedAt: new Date().toISOString(),
      settings: sanitizeSettingsForBackup(DEFAULT_SETTINGS, { redactUsageLabels: false }),
      progressByProfile: { 'kid-1': emptyProgress() },
      checkIns: [],
      messageHistoryByProfile: {
        'kid-1': {
          profileId: 'kid-1',
          paused: false,
          entries: [
            { id: 'bad', at: 1, text: 42 as unknown as string },
            { id: 'ok', at: 2, text: 'kept utterance' },
          ],
        },
      },
    }
    applyBackupPayload(older, DEFAULT_SETTINGS, 'replace')
    const entries = loadAllMessageHistory()['kid-1']?.entries ?? []
    expect(entries).toHaveLength(1)
    expect(entries[0]?.text).toBe('kept utterance')
  })

  it('excludes exact birth dates from backup payloads (keeps autoAgeEnabled flag)', () => {
    const dirty = {
      ...DEFAULT_SETTINGS,
      profiles: [
        {
          ...DEFAULT_SETTINGS.profiles[0]!,
          autoAgeEnabled: true,
          birthDate: '2018-06-15',
          dateOfBirth: '2018-06-15',
          dob: '2018-06-15',
          birthIsoDate: '2018-06-15',
        } as (typeof DEFAULT_SETTINGS.profiles)[0] & {
          birthDate: string
          dateOfBirth: string
          dob: string
          birthIsoDate: string
        },
      ],
    }
    const clean = sanitizeSettingsForBackup(dirty)
    expect(clean.profiles[0]?.autoAgeEnabled).toBe(true)
    const raw = JSON.stringify(clean)
    expect(raw).not.toContain('2018-06-15')
    expect(raw).not.toMatch(/"birthDate"/)
    expect(raw).not.toMatch(/"dateOfBirth"/)
    expect(raw).not.toMatch(/"birthIsoDate"/)
    expect(backupPayloadOmitsBirthDates(buildBackupPayload(dirty, { 'kid-1': emptyProgress() }))).toBe(
      true,
    )
  })

  it('keeps strict-lock recovery hash device-local — never in backup/export payload', async () => {
    resetStrictLockStateForTests()
    const code = generateRecoveryCode()
    await enableStrictLockMode(code)
    const secrets = loadStrictLockState().secrets
    expect(secrets?.recoveryHash).toBeTruthy()

    const settings = {
      ...DEFAULT_SETTINGS,
      aacLibrary: {
        ...DEFAULT_SETTINGS.aacLibrary,
        prefs: {
          ...DEFAULT_SETTINGS.aacLibrary.prefs,
          strictLockMode: true,
          boardLocked: true,
        },
      },
    }
    const clean = sanitizeSettingsForBackup(settings)
    expect(clean.aacLibrary.prefs.strictLockMode).toBe(false)

    const payload = buildBackupPayload(settings, { 'kid-1': emptyProgress() })
    expect(backupPayloadOmitsStrictLockSecrets(payload)).toBe(true)
    const raw = JSON.stringify(payload)
    expect(raw).not.toContain(STRICT_LOCK_GUARD.STATE_KEY)
    expect(raw).not.toContain(secrets!.recoveryHash)
    expect(raw).not.toContain(secrets!.recoverySalt)
    expect(raw).not.toContain(code)
    expect(raw).not.toMatch(/"strictLockMode"\s*:\s*true/)

    // Encrypted envelope still omits recovery material in the clear file fields.
    const file = await encryptBackup(payload, 'passphrase-ok')
    const fileRaw = JSON.stringify(file)
    expect(fileRaw).not.toContain(secrets!.recoveryHash)
    expect(fileRaw).not.toContain(STRICT_LOCK_GUARD.STATE_KEY)

    const restored = validateRestoredSettings(
      {
        ...settings,
        aacLibrary: {
          ...settings.aacLibrary,
          prefs: { ...settings.aacLibrary.prefs, strictLockMode: true },
        },
      },
      DEFAULT_SETTINGS,
    )
    expect(restored.aacLibrary.prefs.strictLockMode).toBe(false)
    // Device-local lock store untouched by backup sanitize/build
    expect(loadStrictLockState().enabled).toBe(true)
    resetStrictLockStateForTests()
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

    const capped = await decryptBackup(
      { ...encrypted, iterations: BACKUP_MAX_KDF_ITERATIONS + 1 },
      'correct horse battery',
    )
    expect(capped).toBeNull()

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
    // Built by hand: new exports refuse this passphrase, but old files must still open.
    const salt = 'ab'.repeat(16)
    const iv = new Uint8Array(12).fill(7)
    const key = await deriveBackupKey('24681234', salt, 50_000)
    const cipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode(JSON.stringify(payload)),
    )
    const v2: SoftStepsEncryptedBackup = {
      version: 3,
      encrypted: true,
      format: BACKUP_FORMAT_ID,
      exportedAt: payload.exportedAt,
      kdf: 'PBKDF2-SHA256',
      iterations: 50_000,
      salt,
      iv: bufferToBase64(iv.buffer),
      ciphertext: bufferToBase64(cipher),
      keyHint: 'pin',
    }
    expect(await decryptBackup(v2, '24681234')).not.toBeNull()
    const legacyEnvelope: SoftStepsEncryptedBackup = {
      ...v2,
      version: 2,
      format: undefined,
    }
    const plain = await decryptBackup(legacyEnvelope, '24681234')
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

  it('rejects short passphrases and uses unique salt/IV per encrypt', async () => {
    const payload = buildBackupPayload(DEFAULT_SETTINGS, {})
    await expect(encryptBackup(payload, 'short')).rejects.toThrow(/at least/)
    expect(BACKUP_MIN_PASSPHRASE_LEN).toBe(12)
    await expect(encryptBackup(payload, 'elevenchars')).rejects.toThrow(/at least 12/)
    await expect(encryptBackup(payload, '246824682468', { pin: '2468' })).rejects.toThrow(/PIN/)
    const a = await encryptBackup(payload, 'unique-iv-pass-a', { iterations: 50_000 })
    const b = await encryptBackup(payload, 'unique-iv-pass-a', { iterations: 50_000 })
    expect(a.salt).not.toBe(b.salt)
    expect(a.iv).not.toBe(b.iv)
    expect(a.salt).toHaveLength(BACKUP_SALT_BYTES * 2)
    expect(new Uint8Array(Uint8Array.from(atob(a.iv), (c) => c.charCodeAt(0))).length).toBe(
      BACKUP_IV_BYTES,
    )
  })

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
    expect(parseBackupFile('x'.repeat(BACKUP_MAX_RAW_CHARS + 1))).toBeNull()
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
    // Weak salt (<16 bytes) rejected
    expect(
      assertEncryptedBackupIntegrity({
        version: 3,
        encrypted: true,
        format: BACKUP_FORMAT_ID,
        exportedAt: '',
        kdf: 'PBKDF2-SHA256',
        iterations: 600_000,
        salt: 'aabbccddeeff0011', // 8 bytes
        iv: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12)))),
        ciphertext: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))),
      }).ok,
    ).toBe(false)
    // Pathological KDF iterations rejected
    expect(
      assertEncryptedBackupIntegrity({
        version: 3,
        encrypted: true,
        format: BACKUP_FORMAT_ID,
        exportedAt: '',
        kdf: 'PBKDF2-SHA256',
        iterations: BACKUP_MAX_KDF_ITERATIONS + 1,
        salt: 'a'.repeat(32),
        iv: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(12)))),
        ciphertext: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))),
      }).ok,
    ).toBe(false)
    // Wrong IV length rejected
    expect(
      assertEncryptedBackupIntegrity({
        version: 3,
        encrypted: true,
        format: BACKUP_FORMAT_ID,
        exportedAt: '',
        kdf: 'PBKDF2-SHA256',
        iterations: 600_000,
        salt: 'a'.repeat(32),
        iv: btoa('short'),
        ciphertext: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))),
      }).ok,
    ).toBe(false)
  })

  it('scopes daily-use counts to the active profile when requested', () => {
    const state = emptyDailyUseState()
    state.byProfile['kid-1'] = {
      profileId: 'kid-1',
      ageSetting: '5-6',
      days: [{ dayKey: '2026-12-10', sessions: 2, sentences: 3, activeMs: 1000 }],
      lastSessionAt: null,
      lastHiddenAt: null,
      activeSegmentStartedAt: null,
    }
    state.byProfile['adult-1'] = {
      profileId: 'adult-1',
      ageSetting: 'adult',
      days: [{ dayKey: '2026-12-10', sessions: 9, sentences: 9, activeMs: 9000 }],
      lastSessionAt: null,
      lastHiddenAt: null,
      activeSegmentStartedAt: null,
    }
    saveDailyUseState(state)
    const settings = {
      ...DEFAULT_SETTINGS,
      activeProfileId: 'kid-1',
      profiles: [
        { ...DEFAULT_SETTINGS.profiles[0]!, id: 'kid-1', name: 'Kid' },
        { ...DEFAULT_SETTINGS.profiles[0]!, id: 'adult-1', name: 'Adult' },
      ],
    }
    const activeOnly = buildBackupPayload(settings, {}, { scope: 'active-profile' })
    expect(Object.keys(activeOnly.dailyUse?.byProfile ?? {})).toEqual(['kid-1'])
    const all = buildBackupPayload(settings, {}, { scope: 'all-profiles' })
    expect(Object.keys(all.dailyUse?.byProfile ?? {}).sort()).toEqual(['adult-1', 'kid-1'])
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

  it('writes and reads an encrypted pre-restore safety snapshot (no passphrase)', async () => {
    const payload = buildBackupPayload(DEFAULT_SETTINGS, { 'kid-1': emptyProgress() })
    expect(await writePreRestoreSafetySnapshot(payload)).toBe(true)
    const raw = localStorage.getItem('soft-steps-pre-restore-snapshot')
    expect(raw).toBeTruthy()
    expect(raw).not.toContain('"pinHash"')
    expect(JSON.parse(raw!).encrypted).toBe(true)
    expect(JSON.parse(raw!).format).toBe('softsteps-safety-snapshot')
    // Ciphertext must not embed plaintext profile labels from the payload.
    expect(raw).not.toContain(DEFAULT_SETTINGS.profiles[0]!.name)
    const snap = await readPreRestoreSafetySnapshot()
    expect(snap?.settings.activeProfileId).toBe(DEFAULT_SETTINGS.activeProfileId)
    // No key material in localStorage.
    expect(localStorage.getItem('soft-steps-snapshot-device-key')).toBeNull()
  })

  it('still reads legacy plaintext safety snapshots for one rollback', async () => {
    const payload = buildBackupPayload(DEFAULT_SETTINGS, { 'kid-1': emptyProgress() })
    localStorage.setItem(
      'soft-steps-pre-restore-snapshot',
      JSON.stringify({ savedAt: new Date().toISOString(), payload }),
    )
    const snap = await readPreRestoreSafetySnapshot()
    expect(snap?.settings.activeProfileId).toBe(DEFAULT_SETTINGS.activeProfileId)
  })

  it('refuses restore when the safety snapshot cannot be written', async () => {
    saveSettings(DEFAULT_SETTINGS)
    const payload = buildBackupPayload(
      { ...DEFAULT_SETTINGS, ageBand: '9-10' },
      { 'kid-1': emptyProgress() },
    )
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key: string) => {
      if (key === 'soft-steps-pre-restore-snapshot') {
        throw new DOMException('QuotaExceededError')
      }
    })
    const result = await commitBackupRestore(payload, loadSettings(), 'replace')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.rolledBack).toBe(false)
      expect(result.reason).toMatch(/safety snapshot/i)
    }
    setItem.mockRestore()
  })
})
