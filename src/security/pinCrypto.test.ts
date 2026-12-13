import { describe, expect, it } from 'vitest'
import {
  PIN_ITERATIONS_CURRENT,
  base64ToBuffer,
  bufferToBase64,
  deriveBackupKey,
  fromHex,
  hashPin,
  toHex,
  verifyPin,
} from './pinCrypto'

describe('pinCrypto', () => {
  it('hashes with current iterations and never returns the plaintext PIN', async () => {
    const secrets = await hashPin('4821')
    expect(secrets.pinHash).toMatch(/^[0-9a-f]+$/i)
    expect(secrets.pinSalt).toMatch(/^[0-9a-f]+$/i)
    expect(secrets.pinSalt).toHaveLength(32)
    expect(secrets.pinIterations).toBe(PIN_ITERATIONS_CURRENT)
    expect(secrets.pinIsDefault).toBe(false)
    expect(secrets.pinHash).not.toContain('4821')
    expect(secrets.pinSalt).not.toContain('4821')
  })

  it('verifies the correct PIN and rejects wrong / empty secrets', async () => {
    const secrets = await hashPin('9900', true)
    expect(secrets.pinIsDefault).toBe(true)
    expect(await verifyPin('9900', secrets)).toBe(true)
    expect(await verifyPin('9901', secrets)).toBe(false)
    expect(await verifyPin('9900', { pinHash: '', pinSalt: secrets.pinSalt })).toBe(false)
    expect(await verifyPin('9900', { pinHash: secrets.pinHash, pinSalt: '' })).toBe(false)
  })

  it('accepts legacy hashes that omit pinIterations (120k)', async () => {
    // Build a legacy-shaped secret by hashing at 120k via derive path used by verifyPin.
    const salt = 'aabbccddeeff00112233445566778899'
    const enc = new TextEncoder()
    const baseKey = await crypto.subtle.importKey('raw', enc.encode('2468'), 'PBKDF2', false, [
      'deriveBits',
    ])
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: fromHex(salt) as BufferSource,
        iterations: 120_000,
        hash: 'SHA-256',
      },
      baseKey,
      256,
    )
    const pinHash = toHex(bits)
    expect(await verifyPin('2468', { pinHash, pinSalt: salt })).toBe(true)
    expect(await verifyPin('0000', { pinHash, pinSalt: salt })).toBe(false)
  })

  it('derives a non-extractable AES-GCM backup key usable for encrypt/decrypt', async () => {
    const salt = '00112233445566778899aabbccddeeff'
    const key = await deriveBackupKey('caregiver-pass', salt)
    expect(key.type).toBe('secret')
    expect(key.extractable).toBe(false)
    expect(key.algorithm.name).toBe('AES-GCM')

    const iv = crypto.getRandomValues(new Uint8Array(12))
    const cipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      new TextEncoder().encode('soft-steps'),
    )
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher)
    expect(new TextDecoder().decode(plain)).toBe('soft-steps')
  })

  it('round-trips ArrayBuffer ↔ base64 helpers', () => {
    const raw = new TextEncoder().encode('aac-offline').buffer
    const b64 = bufferToBase64(raw)
    expect(b64).toMatch(/^[A-Za-z0-9+/=]+$/)
    expect(new TextDecoder().decode(base64ToBuffer(b64))).toBe('aac-offline')
  })
})
