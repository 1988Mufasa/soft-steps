/**
 * Synchronous localStorage-shaped access to the protected stores.
 *
 * `initSecureStorage()` decrypts into memory before the app renders. Writes
 * update memory at once and are encrypted and persisted right after.
 * Until init runs (unit tests), calls pass straight through to localStorage.
 */
import {
  extractSensitiveFields,
  formatEnvelope,
  parseEnvelope,
  parseObject,
  PROTECTED_KEYS,
  restoreSensitiveFields,
  SEALED_FIELD,
  SEALED_PREFIX,
  sealModeFor,
} from './secureCodec'
import { defaultKeyProvider, type KeyStoreKind, type SecureKeyProvider } from './secureKeys'

/** Non-secret id of the active key. */
export const ACTIVE_KEY_ID_STORAGE = 'soft-steps-secure-key-id'
const FIRST_KEY_ID = 'k1'
const IV_BYTES = 12
export const SECURE_INIT_TIMEOUT_MS = 5000

export type SecureStorageStatus =
  /** init has not run (unit tests). */
  | { mode: 'off' }
  | { mode: 'encrypted'; keyStore: KeyStoreKind; writeFailed: boolean }
  /** No WebCrypto / key store here and nothing encrypted yet: data stays as before. */
  | { mode: 'unavailable' }
  /** Encrypted data exists but cannot be opened. Disk is left untouched; changes stay in memory. */
  | { mode: 'locked'; reason: 'missing-key' | 'unreadable' | 'keystore-error' }

type DeviceKey = { id: string; key: CryptoKey }
type Sealed = { plain: string; envelope: string }

let status: SecureStorageStatus = { mode: 'off' }
let deviceKey: DeviceKey | null = null
let provider: SecureKeyProvider | null = null
let cache = new Map<string, string>()
let sealedCache = new Map<string, Sealed>()
let generation = new Map<string, number>()
let pending = new Map<string, string>()
let inflight = new Map<string, Promise<void>>()
let failed = new Set<string>()
let epoch = 0
const listeners = new Set<() => void>()

function setStatus(next: SecureStorageStatus) {
  status = next
  for (const fn of listeners) fn()
}

export function getSecureStorageStatus(): SecureStorageStatus {
  return status
}

export function subscribeSecureStorage(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getDeviceKey(): DeviceKey | null {
  return status.mode === 'encrypted' ? deviceKey : null
}

export function isSecureStorageLocked(): boolean {
  return status.mode === 'locked'
}

function aad(name: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(`soft-steps:${name}`) as Uint8Array<ArrayBuffer>
}

async function seal(dk: DeviceKey, name: string, plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: aad(name) },
      dk.key,
      new TextEncoder().encode(plain),
    ),
  )
  const bytes = new Uint8Array(IV_BYTES + cipher.length)
  bytes.set(iv)
  bytes.set(cipher, IV_BYTES)
  return formatEnvelope(dk.id, bytes)
}

async function open(key: CryptoKey, name: string, bytes: Uint8Array): Promise<string> {
  if (bytes.length < IV_BYTES + 16) throw new Error('Truncated')
  const plain = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: bytes.slice(0, IV_BYTES),
      additionalData: aad(name),
    },
    key,
    bytes.slice(IV_BYTES),
  )
  return new TextDecoder('utf-8', { fatal: true }).decode(plain)
}

function envelopeIn(name: string, raw: string): string | null {
  if (raw.startsWith(SEALED_PREFIX)) return raw
  if (sealModeFor(name) !== 'fields' || !raw.includes(SEALED_FIELD)) return null
  const obj = parseObject(raw)
  if (!obj) return raw // damaged envelope: treat as unreadable
  if (!(SEALED_FIELD in obj)) return null
  const env = obj[SEALED_FIELD]
  return typeof env === 'string' ? env : ''
}

/** What can be shown without the key. */
function publicPart(name: string, raw: string): string | null {
  if (envelopeIn(name, raw) === null) return raw
  if (sealModeFor(name) !== 'fields') return null
  const obj = parseObject(raw)
  if (!obj) return null
  delete obj[SEALED_FIELD]
  return JSON.stringify(obj)
}

type Prepared = { obj: Record<string, unknown>; secret: string | null }

function prepare(name: string, value: string): Prepared | null {
  if (sealModeFor(name) !== 'fields') return null
  const obj = parseObject(value)
  if (!obj) return null
  delete obj[SEALED_FIELD]
  const fields = extractSensitiveFields(obj)
  return { obj, secret: fields.length ? JSON.stringify(fields) : null }
}

/** Returns the on-disk form synchronously when no new encryption is needed. */
function encodeSync(name: string, value: string): string | null {
  const prep = prepare(name, value)
  if (!prep) return null
  if (prep.secret === null) return JSON.stringify(prep.obj)
  const prev = sealedCache.get(name)
  if (prev && prev.plain === prep.secret) {
    prep.obj[SEALED_FIELD] = prev.envelope
    return JSON.stringify(prep.obj)
  }
  return null
}

async function encode(
  dk: DeviceKey,
  name: string,
  value: string,
): Promise<{ raw: string; sealed: Sealed | null }> {
  const prep = prepare(name, value)
  if (!prep) return { raw: await seal(dk, name, value), sealed: null }
  if (prep.secret === null) return { raw: JSON.stringify(prep.obj), sealed: null }
  const envelope = await seal(dk, name, prep.secret)
  prep.obj[SEALED_FIELD] = envelope
  return { raw: JSON.stringify(prep.obj), sealed: { plain: prep.secret, envelope } }
}

async function decode(
  key: CryptoKey,
  name: string,
  raw: string,
  envelope: string,
): Promise<{ value: string; sealed: Sealed | null }> {
  const plain = await open(key, name, parseEnvelope(envelope).bytes)
  if (envelope === raw) return { value: plain, sealed: null }
  const obj = parseObject(raw)
  if (!obj) throw new Error('Bad record')
  delete obj[SEALED_FIELD]
  restoreSensitiveFields(obj, JSON.parse(plain))
  return { value: JSON.stringify(obj), sealed: { plain, envelope } }
}

function writeVerified(name: string, raw: string) {
  localStorage.setItem(name, raw)
  if (localStorage.getItem(name) !== raw) throw new Error('Storage write did not persist')
}

function markWrite(name: string, ok: boolean) {
  if (ok) failed.delete(name)
  else failed.add(name)
  const writeFailed = failed.size > 0
  if (status.mode === 'encrypted' && status.writeFailed !== writeFailed) {
    setStatus({ ...status, writeFailed })
  }
}

function bump(name: string): number {
  const g = (generation.get(name) ?? 0) + 1
  generation.set(name, g)
  return g
}

function pump(name: string) {
  if (inflight.has(name) || !deviceKey) return
  const dk = deviceKey
  const myEpoch = epoch
  const run = (async () => {
    while (pending.has(name) && myEpoch === epoch) {
      const value = pending.get(name)!
      pending.delete(name)
      const g = generation.get(name)
      try {
        const { raw, sealed } = await encode(dk, name, value)
        if (myEpoch !== epoch) return
        if (g !== generation.get(name)) continue // removed or superseded synchronously
        writeVerified(name, raw)
        if (sealed) sealedCache.set(name, sealed)
        else sealedCache.delete(name)
        markWrite(name, true)
      } catch {
        if (myEpoch === epoch && g === generation.get(name)) markWrite(name, false)
      }
    }
  })().finally(() => {
    if (myEpoch !== epoch) return
    inflight.delete(name)
    if (pending.has(name)) pump(name)
  })
  inflight.set(name, run)
}

function passthrough(name: string): boolean {
  return (status.mode !== 'encrypted' && status.mode !== 'locked') || !sealModeFor(name)
}

export const secureStorage = {
  getItem(name: string): string | null {
    if (passthrough(name)) return localStorage.getItem(name)
    return cache.get(name) ?? null
  },
  setItem(name: string, value: string) {
    if (passthrough(name)) {
      localStorage.setItem(name, value)
      return
    }
    const unchanged = cache.get(name) === value && !failed.has(name)
    cache.set(name, value)
    if (status.mode === 'locked' || unchanged) return
    const raw = encodeSync(name, value)
    if (raw !== null) {
      bump(name)
      pending.delete(name)
      try {
        writeVerified(name, raw)
        if (!raw.includes(SEALED_FIELD)) sealedCache.delete(name)
        markWrite(name, true)
      } catch (err) {
        markWrite(name, false)
        throw err
      }
      return
    }
    pending.set(name, value)
    pump(name)
  },
  removeItem(name: string) {
    if (passthrough(name)) {
      localStorage.removeItem(name)
      return
    }
    cache.delete(name)
    if (status.mode === 'locked') return
    bump(name)
    pending.delete(name)
    sealedCache.delete(name)
    localStorage.removeItem(name)
    markWrite(name, true)
  },
}

/** Wait for queued writes. Resolves false if any write failed to persist. */
export async function flushSecureStorage(opts: { retryFailed?: boolean } = {}): Promise<boolean> {
  if (opts.retryFailed && status.mode === 'encrypted') {
    for (const name of failed) {
      const value = cache.get(name)
      if (value !== undefined && !pending.has(name)) {
        pending.set(name, value)
        pump(name)
      }
    }
  }
  while (inflight.size) await Promise.all([...inflight.values()])
  return failed.size === 0
}

/** Exact on-disk bytes of every protected store, for rollback. */
export function captureProtectedRecords(): Map<string, { raw: string | null; value: string | null }> {
  const out = new Map<string, { raw: string | null; value: string | null }>()
  for (const name of PROTECTED_KEYS) {
    out.set(name, { raw: localStorage.getItem(name), value: secureStorage.getItem(name) })
  }
  return out
}

export async function restoreProtectedRecords(
  records: Map<string, { raw: string | null; value: string | null }>,
) {
  await flushSecureStorage()
  // Free changed records first so restoring the originals cannot hit quota midway.
  for (const [name, { raw }] of records) {
    if (localStorage.getItem(name) !== raw) localStorage.removeItem(name)
  }
  for (const [name, { raw, value }] of records) {
    bump(name)
    pending.delete(name)
    sealedCache.delete(name)
    failed.delete(name)
    if (raw !== null && localStorage.getItem(name) !== raw) localStorage.setItem(name, raw)
    if (value === null) cache.delete(name)
    else cache.set(name, value)
  }
  markWrite('', true)
}

type Loaded =
  | { ok: true; dk: DeviceKey; values: Map<string, string>; sealed: Map<string, Sealed>; migrate: string[] }
  | { ok: false; reason: 'missing-key' | 'unreadable' | 'keystore-error' | 'unavailable' }

async function load(p: SecureKeyProvider | null, records: Map<string, string>): Promise<Loaded> {
  const envelopes = new Map<string, string>()
  for (const [name, raw] of records) {
    const env = envelopeIn(name, raw)
    if (env !== null) envelopes.set(name, env)
  }
  if (!p) return { ok: false, reason: envelopes.size ? 'keystore-error' : 'unavailable' }

  const keys = new Map<string, CryptoKey>()
  const values = new Map<string, string>()
  const sealed = new Map<string, Sealed>()
  let usedId: string | null = null

  for (const [name, env] of envelopes) {
    let id: string
    try {
      id = parseEnvelope(env).keyId
    } catch {
      return { ok: false, reason: 'unreadable' }
    }
    let key = keys.get(id)
    if (!key) {
      let found: CryptoKey | null
      try {
        found = await p.get(id)
      } catch {
        return { ok: false, reason: 'keystore-error' }
      }
      if (!found) return { ok: false, reason: 'missing-key' }
      key = found
      keys.set(id, key)
    }
    try {
      const d = await decode(key, name, records.get(name)!, env)
      values.set(name, d.value)
      if (d.sealed) sealed.set(name, d.sealed)
    } catch {
      return { ok: false, reason: 'unreadable' }
    }
    usedId ??= id
  }

  let id = usedId ?? localStorage.getItem(ACTIVE_KEY_ID_STORAGE) ?? FIRST_KEY_ID
  if (!/^[a-z0-9-]{1,64}$/.test(id)) id = FIRST_KEY_ID
  let key = keys.get(id)
  try {
    if (!key) {
      try {
        key = await p.getOrCreate(id)
      } catch {
        // Nothing is sealed yet, so a stale key slot can be abandoned for a fresh one.
        id = freshKeyId()
        key = await p.getOrCreate(id)
      }
    }
    // Prove the key works before trusting it with anyone's data.
    const probe = await seal({ id, key }, 'probe', 'ok')
    if ((await open(key, 'probe', parseEnvelope(probe).bytes)) !== 'ok') throw new Error('probe')
  } catch {
    return { ok: false, reason: envelopes.size ? 'keystore-error' : 'unavailable' }
  }

  const migrate: string[] = []
  for (const [name, raw] of records) {
    if (envelopes.has(name)) continue
    values.set(name, raw)
    const prep = prepare(name, raw)
    if (!prep || prep.secret !== null) migrate.push(name)
  }
  return { ok: true, dk: { id, key }, values, sealed, migrate }
}

function readRecords(): Map<string, string> {
  const records = new Map<string, string>()
  for (const name of PROTECTED_KEYS) {
    const raw = localStorage.getItem(name)
    if (raw !== null) records.set(name, raw)
  }
  return records
}

function enterLocked(records: Map<string, string>, reason: 'missing-key' | 'unreadable' | 'keystore-error') {
  deviceKey = null
  cache = new Map()
  for (const [name, raw] of records) {
    const v = publicPart(name, raw)
    if (v !== null) cache.set(name, v)
  }
  setStatus({ mode: 'locked', reason })
}

function resetMemory() {
  epoch += 1
  deviceKey = null
  cache = new Map()
  sealedCache = new Map()
  generation = new Map()
  pending = new Map()
  inflight = new Map()
  failed = new Set()
}

async function onStorageEvent(e: StorageEvent) {
  if (status.mode !== 'encrypted' || !deviceKey || !e.key || !sealModeFor(e.key)) return
  const name = e.key
  if (pending.has(name) || inflight.has(name)) return
  const raw = localStorage.getItem(name)
  if (raw === null) {
    cache.delete(name)
    sealedCache.delete(name)
    return
  }
  const env = envelopeIn(name, raw)
  if (env === null) {
    cache.set(name, raw)
    sealedCache.delete(name)
    return
  }
  try {
    const d = await decode(deviceKey.key, name, raw, env)
    if (pending.has(name) || inflight.has(name) || localStorage.getItem(name) !== raw) return
    cache.set(name, d.value)
    if (d.sealed) sealedCache.set(name, d.sealed)
  } catch {
    /* keep the in-memory copy */
  }
}

/** Load and migrate protected stores. Never throws and never blocks Talk indefinitely. */
export async function initSecureStorage(
  opts: { provider?: SecureKeyProvider | null; timeoutMs?: number } = {},
): Promise<SecureStorageStatus> {
  resetMemory()
  let records: Map<string, string>
  try {
    records = readRecords()
  } catch {
    setStatus({ mode: 'unavailable' })
    return status
  }
  try {
    provider = opts.provider !== undefined ? opts.provider : defaultKeyProvider()
  } catch {
    provider = null
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<Loaded>((resolve) => {
    timer = setTimeout(() => {
      const anySealed = [...records].some(([n, r]) => envelopeIn(n, r) !== null)
      resolve({ ok: false, reason: anySealed ? 'keystore-error' : 'unavailable' })
    }, opts.timeoutMs ?? SECURE_INIT_TIMEOUT_MS)
  })
  const loaded = await Promise.race([
    load(provider, records).catch((): Loaded => ({ ok: false, reason: 'keystore-error' })),
    timeout,
  ])
  clearTimeout(timer)

  if (!loaded.ok) {
    if (loaded.reason === 'unavailable') setStatus({ mode: 'unavailable' })
    else enterLocked(records, loaded.reason)
    return status
  }

  deviceKey = loaded.dk
  cache = loaded.values
  sealedCache = loaded.sealed
  try {
    localStorage.setItem(ACTIVE_KEY_ID_STORAGE, loaded.dk.id)
  } catch {
    /* the id is also inside every envelope */
  }
  setStatus({ mode: 'encrypted', keyStore: provider!.kind, writeFailed: false })

  for (const name of loaded.migrate) {
    const original = records.get(name)!
    try {
      const { raw, sealed } = await encode(loaded.dk, name, original)
      const env = envelopeIn(name, raw)
      if (env === null) throw new Error('Not sealed')
      const check = await decode(loaded.dk.key, name, raw, env)
      const same =
        sealed || prepare(name, original)
          ? JSON.stringify(sortDeep(JSON.parse(check.value))) ===
            JSON.stringify(sortDeep(JSON.parse(original)))
          : check.value === original
      if (!same) throw new Error('Migration check failed')
      if (localStorage.getItem(name) !== original) continue
      writeVerified(name, raw)
      if (sealed) sealedCache.set(name, sealed)
    } catch {
      // The original plaintext stays in place; migration retries on the next write or launch.
      markWrite(name, false)
    }
  }

  if (typeof window !== 'undefined') {
    window.removeEventListener('storage', onStorageEvent)
    window.addEventListener('storage', onStorageEvent)
  }
  return status
}

function sortDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortDeep)
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, sortDeep((v as Record<string, unknown>)[k])]),
    )
  }
  return v
}

/**
 * Explicit, caregiver-confirmed recovery from `locked`: drop only the records
 * that are encrypted, keep the readable board, and start with a fresh key id.
 * The old key (if any) is left alone. Caller reloads the app afterwards.
 */
export function discardLockedSecureData() {
  if (status.mode !== 'locked') return
  for (const [name, raw] of readRecords()) {
    if (envelopeIn(name, raw) === null) continue
    const kept = publicPart(name, raw)
    if (kept === null) localStorage.removeItem(name)
    else localStorage.setItem(name, kept)
  }
  localStorage.setItem(ACTIVE_KEY_ID_STORAGE, freshKeyId())
}

function freshKeyId(): string {
  const rand = crypto.getRandomValues(new Uint8Array(8))
  return `k-${[...rand].map((b) => b.toString(16).padStart(2, '0')).join('')}`
}

export function resetSecureStorageForTests() {
  resetMemory()
  provider = null
  if (typeof window !== 'undefined') window.removeEventListener('storage', onStorageEvent)
  setStatus({ mode: 'off' })
}
