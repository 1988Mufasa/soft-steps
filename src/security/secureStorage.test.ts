import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeKeyProvider } from '../test/fakeKeyProvider'
import {
  extractSensitiveFields,
  formatEnvelope,
  packBytes,
  parseEnvelope,
  restoreSensitiveFields,
  SEALED_FIELD,
  SEALED_PREFIX,
  unpackBytes,
  WHOLE_SEALED_KEYS,
} from './secureCodec'
import {
  ACTIVE_KEY_ID_STORAGE,
  captureProtectedRecords,
  discardLockedSecureData,
  flushSecureStorage,
  getDeviceKey,
  getSecureStorageStatus,
  initSecureStorage,
  resetSecureStorageForTests,
  restoreProtectedRecords,
  secureStorage,
} from './secureStorage'
import { secureStorageSummary } from './secureStorageCopy'

const HISTORY = 'soft-steps-aac-message-history-by-profile'
const SETTINGS = 'soft-steps-settings'
const DRAFT = 'soft-steps-aac-board-draft'

const settings = {
  pinHash: 'hash',
  profiles: [{ id: 'kid-1', name: 'Sam' }],
  aacLibrary: {
    buttons: [
      { id: 'a', label: 'Grandma', photoDataUrl: 'data:image/png;base64,PHOTO', audioDataUrl: 'data:audio/webm;base64,CLIP' },
      { id: 'b', label: 'want', photoDataUrl: '/symbols/want.svg' },
    ],
    vsdScenes: [{ id: 'v', photoDataUrl: 'data:image/jpeg;base64,SCENE' }],
    sessionNotes: [{ id: 'n', text: 'NOTE-TEXT' }],
    speechMap: [{ id: 's', hear: 'HEAR', say: 'SAY' }],
    voiceBank: { a: { dataUrl: 'data:audio/webm;base64,BANK' } },
    recentPhrases: [{ speak: 'RECENT' }],
    lastPartnerUtterance: 'PARTNER',
    usageLog: [{ label: 'USAGE' }],
  },
}

afterEach(() => {
  vi.restoreAllMocks()
  resetSecureStorageForTests()
  localStorage.clear()
})

describe('secure codec', () => {
  it('round-trips arbitrary bytes', () => {
    for (const n of [0, 1, 2, 3, 15, 16, 255, 40_000]) {
      const bytes = new Uint8Array(n).map((_, i) => (i * 131 + 255) % 256)
      const packed = packBytes(bytes)
      expect(JSON.stringify(packed)).toBe(`"${packed}"`)
      expect(unpackBytes(packed, n)).toEqual(bytes)
    }
    const env = parseEnvelope(formatEnvelope('k1', new Uint8Array([1, 2, 3])))
    expect(env.keyId).toBe('k1')
    expect([...env.bytes]).toEqual([1, 2, 3])
    expect(() => parseEnvelope(`${SEALED_PREFIX}nope`)).toThrow()
    expect(() => unpackBytes('abc', 1)).toThrow()
  })

  it('extracts and restores sensitive fields, including legacy ones', () => {
    const original = {
      pin: '9999',
      profiles: [{ birthDate: '2018-01-02' }],
      aacLibrary: { ...settings.aacLibrary, favoritePlaces: [{ id: 'h', lat: 1.5, lng: 2.5 }] },
      media: ['data:image/png;base64,X', 'plain'],
    }
    const copy = structuredClone(original)
    const fields = extractSensitiveFields(copy)
    const pub = JSON.stringify(copy)
    for (const s of ['9999', '2018-01-02', '1.5', 'data:']) expect(pub).not.toContain(s)
    restoreSensitiveFields(copy, JSON.parse(JSON.stringify(fields)))
    expect(copy).toEqual(original)
    expect(() => restoreSensitiveFields({}, [[['__proto__'], 1]])).toThrow()
  })
})

describe('secure storage', () => {
  it('passes through before init', () => {
    secureStorage.setItem(HISTORY, 'x')
    expect(localStorage.getItem(HISTORY)).toBe('x')
    expect(getDeviceKey()).toBeNull()
  })

  it('migrates existing plaintext in every protected store', async () => {
    for (const k of WHOLE_SEALED_KEYS) localStorage.setItem(k, JSON.stringify({ secret: `S-${k}` }))
    localStorage.setItem(SETTINGS, JSON.stringify(settings))
    localStorage.setItem(DRAFT, JSON.stringify({ savedAt: 1, profileId: 'kid-1', library: settings.aacLibrary }))
    const provider = fakeKeyProvider()

    expect((await initSecureStorage({ provider })).mode).toBe('encrypted')
    for (const k of WHOLE_SEALED_KEYS) {
      expect(localStorage.getItem(k)!.startsWith(SEALED_PREFIX)).toBe(true)
      expect(localStorage.getItem(k)).not.toContain('secret')
    }
    for (const k of [SETTINGS, DRAFT]) {
      const raw = localStorage.getItem(k)!
      expect(raw).toContain(SEALED_FIELD)
      expect(raw).toContain('Grandma')
      expect(raw).toContain('/symbols/want.svg')
      for (const s of ['PHOTO', 'CLIP', 'SCENE', 'NOTE-TEXT', 'HEAR', 'BANK', 'RECENT', 'PARTNER', 'USAGE']) {
        expect(raw).not.toContain(s)
      }
    }

    await initSecureStorage({ provider })
    expect(JSON.parse(secureStorage.getItem(SETTINGS)!)).toEqual(settings)
    expect(secureStorage.getItem(HISTORY)).toContain(`S-${HISTORY}`)
  })

  it('keeps plaintext when migration cannot be written', async () => {
    localStorage.setItem(HISTORY, '{"a":1}')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    await initSecureStorage({ provider: fakeKeyProvider() })
    expect(localStorage.getItem(HISTORY)).toBe('{"a":1}')
    expect(secureStorage.getItem(HISTORY)).toBe('{"a":1}')
    expect(getSecureStorageStatus()).toMatchObject({ mode: 'encrypted', writeFailed: true })
    vi.restoreAllMocks()
    expect(await flushSecureStorage({ retryFailed: true })).toBe(true)
    expect(localStorage.getItem(HISTORY)!.startsWith(SEALED_PREFIX)).toBe(true)
  })

  it('persists the latest write and honors removals during a write', async () => {
    const provider = fakeKeyProvider()
    await initSecureStorage({ provider })
    secureStorage.setItem(HISTORY, 'one')
    secureStorage.setItem(HISTORY, 'two')
    secureStorage.setItem(DRAFT, JSON.stringify(settings))
    secureStorage.removeItem(DRAFT)
    await flushSecureStorage()
    expect(localStorage.getItem(DRAFT)).toBeNull()

    secureStorage.setItem(SETTINGS, JSON.stringify(settings))
    await flushSecureStorage()
    const before = JSON.parse(localStorage.getItem(SETTINGS)!)[SEALED_FIELD]
    secureStorage.setItem(SETTINGS, JSON.stringify({ ...settings, pinHash: 'other' }))
    const after = JSON.parse(localStorage.getItem(SETTINGS)!)
    expect(after.pinHash).toBe('other')
    expect(after[SEALED_FIELD]).toBe(before)

    await initSecureStorage({ provider })
    expect(secureStorage.getItem(HISTORY)).toBe('two')
  })

  async function seedEncrypted() {
    const provider = fakeKeyProvider()
    await initSecureStorage({ provider })
    secureStorage.setItem(HISTORY, 'private')
    secureStorage.setItem(SETTINGS, JSON.stringify(settings))
    await flushSecureStorage()
    return provider
  }

  function expectUntouched() {
    const h = localStorage.getItem(HISTORY)
    const s = localStorage.getItem(SETTINGS)
    expect(secureStorage.getItem(HISTORY)).toBeNull()
    const pub = JSON.parse(secureStorage.getItem(SETTINGS)!)
    expect(pub.pinHash).toBe('hash')
    expect(pub[SEALED_FIELD]).toBeUndefined()
    secureStorage.setItem(HISTORY, 'new')
    secureStorage.removeItem(SETTINGS)
    expect(localStorage.getItem(HISTORY)).toBe(h)
    expect(localStorage.getItem(SETTINGS)).toBe(s)
  }

  it('locks without wiping when the key is missing, and recovers if it returns', async () => {
    const provider = await seedEncrypted()
    const saved = [...provider.keys]
    provider.keys.clear()
    expect(await initSecureStorage({ provider })).toEqual({ mode: 'locked', reason: 'missing-key' })
    expect(provider.keys.size).toBe(0)
    expectUntouched()
    for (const [k, v] of saved) provider.keys.set(k, v)
    await initSecureStorage({ provider })
    expect(secureStorage.getItem(HISTORY)).toBe('private')
  })

  it('locks without wiping when decryption fails or the key store errors', async () => {
    const provider = await seedEncrypted()
    const broken = { ...provider, get: async () => Promise.reject(new Error('down')) }
    expect(await initSecureStorage({ provider: broken })).toEqual({ mode: 'locked', reason: 'keystore-error' })
    expectUntouched()
    expect(await initSecureStorage({ provider: null })).toEqual({ mode: 'locked', reason: 'keystore-error' })
    const hang = { ...provider, get: () => new Promise<CryptoKey>(() => undefined) }
    expect(await initSecureStorage({ provider: hang, timeoutMs: 10 })).toEqual({ mode: 'locked', reason: 'keystore-error' })

    const other = fakeKeyProvider()
    await other.getOrCreate('k1')
    expect(await initSecureStorage({ provider: other })).toEqual({ mode: 'locked', reason: 'unreadable' })
    expectUntouched()
  })

  it('erases only locked data on explicit discard and starts a new key', async () => {
    await seedEncrypted()
    discardLockedSecureData()
    expect(localStorage.getItem(HISTORY)).not.toBeNull()
    const fresh = fakeKeyProvider()
    await initSecureStorage({ provider: fresh })
    discardLockedSecureData()
    expect(localStorage.getItem(HISTORY)).toBeNull()
    expect(JSON.parse(localStorage.getItem(SETTINGS)!).pinHash).toBe('hash')
    expect(localStorage.getItem(ACTIVE_KEY_ID_STORAGE)).not.toBe('k1')
    expect((await initSecureStorage({ provider: fresh })).mode).toBe('encrypted')
  })

  it('falls back to unencrypted storage only when nothing is encrypted yet', async () => {
    localStorage.setItem(HISTORY, 'plain')
    expect(await initSecureStorage({ provider: null })).toEqual({ mode: 'unavailable' })
    const broken = { ...fakeKeyProvider(), getOrCreate: async () => Promise.reject(new Error('x')) }
    expect(await initSecureStorage({ provider: broken })).toEqual({ mode: 'unavailable' })
    expect(secureStorage.getItem(HISTORY)).toBe('plain')
    expect(localStorage.getItem(HISTORY)).toBe('plain')
  })

  it('restores captured records exactly', async () => {
    await seedEncrypted()
    const snap = captureProtectedRecords()
    const raw = localStorage.getItem(HISTORY)
    secureStorage.setItem(HISTORY, 'changed')
    secureStorage.setItem('soft-steps-checkin-history', '[]')
    await restoreProtectedRecords(snap)
    expect(localStorage.getItem(HISTORY)).toBe(raw)
    expect(localStorage.getItem('soft-steps-checkin-history')).toBeNull()
    expect(secureStorage.getItem(HISTORY)).toBe('private')
  })

  it('picks up writes from another tab', async () => {
    const provider = await seedEncrypted()
    const first = localStorage.getItem(HISTORY)!
    secureStorage.setItem(HISTORY, 'second')
    await flushSecureStorage()
    localStorage.setItem(HISTORY, first)
    window.dispatchEvent(new StorageEvent('storage', { key: HISTORY }))
    await vi.waitFor(() => expect(secureStorage.getItem(HISTORY)).toBe('private'))
    expect(provider.keys.size).toBe(1)
  })

  it('describes each key store honestly', () => {
    const s = (keyStore: 'ios-keychain' | 'android-keystore' | 'web-crypto') =>
      secureStorageSummary({ mode: 'encrypted', keyStore, writeFailed: false })
    expect(s('ios-keychain')).toMatch(/Keychain/)
    expect(s('android-keystore')).toMatch(/Keystore/)
    expect(s('web-crypto')).toMatch(/non-extractable.*developer tools/)
    expect(secureStorageSummary({ mode: 'unavailable' })).toMatch(/without app encryption/)
  })
})
