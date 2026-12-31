/**
 * Where the at-rest AES-GCM key lives.
 * - iOS: Keychain (this device only), via the SecureStore plugin.
 * - Android: wrapped by a non-exportable Android Keystore key, via the SecureStore plugin.
 * - Web: a non-extractable WebCrypto key in IndexedDB.
 * Key material is never written to localStorage.
 */
import { Capacitor, registerPlugin } from '@capacitor/core'
import { base64ToBuffer } from './pinCrypto'

export type KeyStoreKind = 'ios-keychain' | 'android-keystore' | 'web-crypto' | 'test'

export type SecureKeyProvider = {
  kind: KeyStoreKind
  /** Resolves null only when the key is definitely absent. Throws on any other failure. */
  get(id: string): Promise<CryptoKey | null>
  /** Returns the existing key for `id` if there is one; never overwrites. */
  getOrCreate(id: string): Promise<CryptoKey>
}

const ALGO = { name: 'AES-GCM', length: 256 }
const USAGE: KeyUsage[] = ['encrypt', 'decrypt']

type SecureStorePlugin = {
  getKey(o: { id: string }): Promise<{ key?: string | null }>
  getOrCreateKey(o: { id: string }): Promise<{ key: string }>
  setPrivacyScreen(o: { enabled: boolean }): Promise<{ applied: boolean }>
}

const SecureStore = registerPlugin<SecureStorePlugin>('SecureStore')

async function importRaw(b64: string): Promise<CryptoKey> {
  const raw = new Uint8Array(base64ToBuffer(b64))
  if (raw.byteLength !== 32) throw new Error('Bad key length')
  try {
    return await crypto.subtle.importKey('raw', raw, ALGO, false, USAGE)
  } finally {
    raw.fill(0)
  }
}

function nativeProvider(kind: KeyStoreKind): SecureKeyProvider {
  return {
    kind,
    async get(id) {
      const { key } = await SecureStore.getKey({ id })
      return key ? importRaw(key) : null
    },
    async getOrCreate(id) {
      const { key } = await SecureStore.getOrCreateKey({ id })
      return importRaw(key)
    },
  }
}

export const WEB_KEY_DB = 'soft-steps-keys'
const WEB_KEY_STORE = 'keys'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(WEB_KEY_DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(WEB_KEY_STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'))
    req.onblocked = () => reject(new Error('IndexedDB blocked'))
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore, done: (v: T) => void) => void,
): Promise<T> {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      let result: T
      const tx = db.transaction(WEB_KEY_STORE, mode)
      tx.oncomplete = () => resolve(result)
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB error'))
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB aborted'))
      run(tx.objectStore(WEB_KEY_STORE), (v) => {
        result = v
      })
    })
  } finally {
    db.close()
  }
}

const webProvider: SecureKeyProvider = {
  kind: 'web-crypto',
  get(id) {
    return withStore<CryptoKey | null>('readonly', (store, done) => {
      const req = store.get(id)
      req.onsuccess = () => done((req.result as CryptoKey | undefined) ?? null)
    })
  },
  async getOrCreate(id) {
    const fresh = await crypto.subtle.generateKey(ALGO, false, USAGE)
    // Read and insert in one transaction so two tabs cannot replace each other's key.
    return withStore<CryptoKey>('readwrite', (store, done) => {
      const req = store.get(id)
      req.onsuccess = () => {
        if (req.result) {
          done(req.result as CryptoKey)
          return
        }
        store.add(fresh, id)
        done(fresh)
      }
    })
  },
}

/** Null when this environment has no WebCrypto or no place to keep a key. */
export function defaultKeyProvider(): SecureKeyProvider | null {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null
  if (Capacitor.isNativePlatform()) {
    return nativeProvider(Capacitor.getPlatform() === 'ios' ? 'ios-keychain' : 'android-keystore')
  }
  if (typeof indexedDB === 'undefined' || !indexedDB) return null
  return webProvider
}

/** Older Android versions hide recents previews only while a grown-up session is open. */
export function setNativePrivacyScreen(enabled: boolean) {
  if (Capacitor.getPlatform() !== 'android') return
  SecureStore.setPrivacyScreen({ enabled }).catch(() => undefined)
}
