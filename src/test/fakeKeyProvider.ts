import type { SecureKeyProvider } from '../security/secureKeys'

export function fakeKeyProvider(): SecureKeyProvider & { keys: Map<string, CryptoKey> } {
  const keys = new Map<string, CryptoKey>()
  return {
    kind: 'test',
    keys,
    async get(id) {
      return keys.get(id) ?? null
    },
    async getOrCreate(id) {
      const existing = keys.get(id)
      if (existing) return existing
      const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
        'encrypt',
        'decrypt',
      ])
      keys.set(id, key)
      return key
    },
  }
}
