/**
 * On-disk encoding for encrypted local data.
 *
 * Ciphertext stays in the same localStorage entry it replaces, so every write
 * (including the plaintext → encrypted migration) is a single atomic setItem.
 */

export const SEALED_PREFIX = 'ssenc1:'
export const SEALED_FIELD = '__softStepsSealed'

/** Stores whose whole value is encrypted. */
export const WHOLE_SEALED_KEYS = [
  'soft-steps-aac-message-history-by-profile',
  'soft-steps-checkin-history',
  'soft-steps-profile-birthdates-v1',
  'soft-steps-favorite-place-coords-v1',
  'soft-steps-partner-model-log',
  // Holds mastered spoken phrases.
  'soft-steps-aac-progress-by-profile',
] as const

/** Stores where only sensitive fields are encrypted; the board itself stays readable. */
export const FIELD_SEALED_KEYS = ['soft-steps-settings', 'soft-steps-aac-board-draft'] as const

export type SealMode = 'whole' | 'fields'

export function sealModeFor(key: string): SealMode | null {
  if ((WHOLE_SEALED_KEYS as readonly string[]).includes(key)) return 'whole'
  if ((FIELD_SEALED_KEYS as readonly string[]).includes(key)) return 'fields'
  return null
}

export const PROTECTED_KEYS: readonly string[] = [...FIELD_SEALED_KEYS, ...WHOLE_SEALED_KEYS]

/*
 * 15 bits per UTF-16 unit in U+0100…U+80FF. Avoids control characters,
 * surrogates, quotes and backslashes, and costs ~7% over the raw bytes
 * (base64 would cost 33% of the localStorage quota).
 */
const PACK_BASE = 0x100

export function packBytes(bytes: Uint8Array): string {
  const units: number[] = []
  let out = ''
  let acc = 0
  let bits = 0
  for (let i = 0; i < bytes.length; i += 1) {
    acc = (acc << 8) | bytes[i]!
    bits += 8
    if (bits >= 15) {
      bits -= 15
      units.push(PACK_BASE + ((acc >> bits) & 0x7fff))
      acc &= (1 << bits) - 1
      if (units.length >= 8192) {
        out += String.fromCharCode(...units)
        units.length = 0
      }
    }
  }
  if (bits > 0) units.push(PACK_BASE + ((acc << (15 - bits)) & 0x7fff))
  return out + String.fromCharCode(...units)
}

export function unpackBytes(text: string, byteLength: number): Uint8Array {
  if (!Number.isInteger(byteLength) || byteLength < 0) throw new Error('Bad length')
  if (text.length !== Math.ceil((byteLength * 8) / 15)) throw new Error('Bad packed length')
  const out = new Uint8Array(byteLength)
  let acc = 0
  let bits = 0
  let o = 0
  for (let i = 0; i < text.length; i += 1) {
    const v = text.charCodeAt(i) - PACK_BASE
    if (v < 0 || v > 0x7fff) throw new Error('Bad packed data')
    acc = (acc << 15) | v
    bits += 15
    while (bits >= 8 && o < byteLength) {
      bits -= 8
      out[o++] = (acc >> bits) & 0xff
    }
    acc &= (1 << bits) - 1
  }
  return out
}

export function formatEnvelope(keyId: string, bytes: Uint8Array): string {
  return `${SEALED_PREFIX}${keyId}:${bytes.length}:${packBytes(bytes)}`
}

export function parseEnvelope(raw: string): { keyId: string; bytes: Uint8Array } {
  if (!raw.startsWith(SEALED_PREFIX)) throw new Error('Not sealed')
  const a = raw.indexOf(':', SEALED_PREFIX.length)
  const b = a < 0 ? -1 : raw.indexOf(':', a + 1)
  if (a < 0 || b < 0) throw new Error('Bad envelope')
  const keyId = raw.slice(SEALED_PREFIX.length, a)
  if (!/^[a-z0-9-]{1,64}$/.test(keyId)) throw new Error('Bad key id')
  return { keyId, bytes: unpackBytes(raw.slice(b + 1), Number(raw.slice(a + 1, b))) }
}

type PathPart = string | number
export type SealedField = [PathPart[], unknown]

/** Communication / clinical text and voice recordings, wherever they appear. */
const SENSITIVE_FIELDS = new Set([
  'sessionNotes',
  'speechMap',
  'voiceBank',
  'recentPhrases',
  'lastPartnerUtterance',
  'usageLog',
  // Legacy fields that older builds could embed in settings.
  'birthDate',
  'birthIsoDate',
  'dateOfBirth',
  'dob',
])

function isEmpty(v: unknown): boolean {
  if (v === null || v === undefined || v === '') return true
  if (Array.isArray(v)) return v.length === 0
  if (typeof v === 'object') return Object.keys(v as object).length === 0
  return false
}

function isMediaString(name: string, v: unknown): boolean {
  if (typeof v !== 'string' || !v) return false
  if (/^\s*data:/i.test(v.slice(0, 16))) return true
  return /dataurl$/i.test(name) && !v.startsWith('/')
}

function isObj(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function walk(node: unknown, path: PathPart[], out: SealedField[], parentName: string) {
  if (Array.isArray(node)) {
    node.forEach((child, i) => {
      if (isMediaString('', child)) {
        out.push([[...path, i], child])
        node[i] = ''
      } else walk(child, [...path, i], out, parentName)
    })
    return
  }
  if (!isObj(node)) return
  for (const name of Object.keys(node)) {
    const v = node[name]
    const legacyCoord = parentName === 'favoritePlaces' && (name === 'lat' || name === 'lng')
    const legacyPin = path.length === 0 && name === 'pin'
    if (
      ((SENSITIVE_FIELDS.has(name) || legacyCoord || legacyPin) && !isEmpty(v)) ||
      isMediaString(name, v)
    ) {
      out.push([[...path, name], v])
      delete node[name]
    } else if (v && typeof v === 'object') {
      walk(v, [...path, name], out, name)
    }
  }
}

export function parseObject(raw: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(raw) as unknown
    return isObj(v) ? v : null
  } catch {
    return null
  }
}

/** Mutates `obj`, removing sensitive fields, and returns them with their paths. */
export function extractSensitiveFields(obj: Record<string, unknown>): SealedField[] {
  const out: SealedField[] = []
  walk(obj, [], out, '')
  return out
}

export function restoreSensitiveFields(obj: Record<string, unknown>, fields: unknown) {
  if (!Array.isArray(fields)) throw new Error('Bad sealed fields')
  for (const entry of fields as SealedField[]) {
    if (!Array.isArray(entry) || !Array.isArray(entry[0]) || !entry[0].length) {
      throw new Error('Bad sealed field')
    }
    const [path, value] = entry
    let node: unknown = obj
    for (let i = 0; i < path.length - 1; i += 1) {
      node = node && typeof node === 'object' ? (node as Record<PathPart, unknown>)[path[i]!] : null
    }
    if (!node || typeof node !== 'object') throw new Error('Sealed field path missing')
    const last = path[path.length - 1]!
    if (last === '__proto__') throw new Error('Bad sealed field path')
    ;(node as Record<PathPart, unknown>)[last] = value
  }
}
