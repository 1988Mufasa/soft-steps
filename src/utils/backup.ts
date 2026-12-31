import { expectSystemDialog } from '../security/backgroundSession'
import { loadCheckInHistory, replaceCheckInHistory, type SavedCheckIn } from '../data/checkIn'
import {
  emptyDailyUseState,
  loadDailyUseState,
  mergeDailyUseForBackup,
  saveDailyUseState,
  type AacDailyUseState,
} from '../data/aacDailyUse'
import {
  loadAllAacProgress,
  saveAllAacProgress,
  type AacProgressState,
} from '../data/aacProgress'
import {
  loadAllMessageHistory,
  saveAllMessageHistory,
  type AacMessageHistoryState,
} from '../data/aacMessageHistory'
import {
  loadAllPartnerModelLogs,
  saveAllPartnerModelLogs,
  type AacPartnerModelLogState,
} from '../data/aacPartnerModelLog'
import { migrateFavoritePlacesOffSettings } from '../data/aacFavoritePlaceCoords'
import { mergeAacLibrary } from '../data/aacPresets'
import {
  base64ToBuffer,
  bufferToBase64,
  deriveBackupKey,
  fromHex,
  PIN_ITERATIONS_CURRENT,
  randomSaltHex,
} from '../security/pinCrypto'
import { backupPassphraseProblem } from '../security/backupPassphrase'
import {
  captureProtectedRecords,
  flushSecureStorage,
  getDeviceKey,
  isSecureStorageLocked,
  restoreProtectedRecords,
} from '../security/secureStorage'
import { clearBoardDraft } from './aacBoardAutosave'
import { loadAllProgress, saveAllProgress, saveSettings } from '../store/storage'
import type { ParentSettings, ProgressState } from '../types'
import { DEFAULT_SETTINGS, emptyProgress } from '../types'
import {
  keepLocalRecentPhrases,
  keepLocalSpokenPhrases,
  redactCheckInsForExport,
  redactSpokenPhrasesForExport,
  redactPartnerModelLogsForExport,
  redactUsageLogForExport,
} from './aacExportSanitize'
import { sanitizeMessageHistoryByProfile } from '../data/aacMessageHistory'
import {
  PROFILE_BIRTHDATE_STORAGE_KEY,
  stripBirthDateFieldsFromProfile,
} from '../data/profileBirthDate'

/** Custom offline backup extension — open with Soft Steps Grown-ups → Backup. */
export const BACKUP_FILE_EXTENSION = '.softsteps-backup'
export const BACKUP_MIME = 'application/vnd.softsteps.backup+json'
export const BACKUP_FORMAT_ID = 'softsteps-backup' as const

/** Passphrase KDF iterations (v3+). Higher than PIN hashes — offline backup, not interactive unlock. */
export const BACKUP_PASSPHRASE_ITERATIONS = 600_000
/** Reject pathological KDF iteration counts that would hang decrypt (DoS). */
export const BACKUP_MAX_KDF_ITERATIONS = 2_000_000
/** New exports require this many passphrase characters (UI + encryptBackup). Decrypt never checks it. */
export { BACKUP_MIN_PASSPHRASE_LEN } from '../security/backupPassphrase'
/** Refuse huge imports before JSON.parse / decrypt (~40 MiB of UTF-16-ish text). */
export const BACKUP_MAX_RAW_CHARS = 40 * 1024 * 1024
/** AES-GCM standard IV length in bytes. */
export const BACKUP_IV_BYTES = 12
/** PBKDF2 salt length in bytes for new envelopes (hex length = 2×). */
export const BACKUP_SALT_BYTES = 16

/** Current on-wire encrypted envelope. */
export const BACKUP_ENVELOPE_VERSION = 3 as const
/** Current decrypted payload shape. */
export const BACKUP_PAYLOAD_VERSION = 3 as const

export type BackupScope = 'active-profile' | 'all-profiles'

export type SoftStepsBackupPayload = {
  version: 2 | 3
  exportedAt: string
  settings: ParentSettings
  progressByProfile: Record<string, ProgressState>
  checkIns: SavedCheckIn[]
  /** Daily usage log (sessions / sentences / active ms) — counts only, no content */
  dailyUse?: AacDailyUseState
  /** AAC mastery / streaks by profile (v3) */
  aacProgressByProfile?: Record<string, AacProgressState>
  /**
   * Partner message history by profile (v3).
   * Omitted from new caregiver exports (no utterance text). Older backups may still include it;
   * restore applies it only when the field is present.
   */
  messageHistoryByProfile?: Record<string, AacMessageHistoryState>
  /** Partner modeling replay logs by profile (v3) */
  partnerModelByProfile?: Record<string, AacPartnerModelLogState>
  /** What the caregiver chose to include */
  scope?: BackupScope
  activeProfileId?: string
}

/** Encrypted on-disk format — never stores plaintext passphrase or PIN. */
export type SoftStepsEncryptedBackup = {
  version: 2 | 3
  encrypted: true
  format?: typeof BACKUP_FORMAT_ID
  exportedAt: string
  kdf: 'PBKDF2-SHA256'
  iterations: number
  salt: string
  iv: string
  ciphertext: string
  /** Human hint only — never used for crypto */
  keyHint?: 'passphrase' | 'pin'
}

export type SoftStepsLegacyBackup = {
  version: 1
  exportedAt: string
  settings: ParentSettings
  progressByProfile: Record<string, ProgressState>
  checkIns: SavedCheckIn[]
}

export type BackupPreview = {
  exportedAt: string
  envelopeVersion: number
  payloadVersion: number
  scope: BackupScope
  profileCount: number
  profileNames: string[]
  activeProfileId: string | null
  buttonCount: number
  customButtonCount: number
  photoCount: number
  voiceClipCount: number
  checkInCount: number
  hasDailyUse: boolean
  approxBytes: number
}

export type RestoreMode = 'replace' | 'merge'

const SAFETY_SNAPSHOT_KEY = 'soft-steps-pre-restore-snapshot'
/** Legacy hex snapshot key from older builds. Read once to migrate, then removed. Never written. */
const SAFETY_SNAPSHOT_DEVICE_KEY = 'soft-steps-snapshot-device-key'
export const SAFETY_SNAPSHOT_FORMAT = 'softsteps-safety-snapshot' as const
const LAST_BACKUP_AT_KEY = 'soft-steps-last-backup-at'
const EDITS_SINCE_BACKUP_KEY = 'soft-steps-edits-since-backup'
const BACKUP_NUDGE_OPTED_IN_KEY = 'soft-steps-backup-nudge-opt-in'

type EncryptedSafetySnapshotBlob = {
  version: 1
  encrypted: true
  format: typeof SAFETY_SNAPSHOT_FORMAT
  savedAt: string
  iv: string
  ciphertext: string
  /** Id of the at-rest device key. Absent on legacy snapshots. */
  keyId?: string
}

/** Fallback when no at-rest key store exists. Lives only in memory for this launch. */
let ephemeralSnapshotKey: Promise<CryptoKey> | null = null

async function snapshotKey(): Promise<{ id: string; key: CryptoKey }> {
  const dk = getDeviceKey()
  if (dk) return dk
  ephemeralSnapshotKey ??= crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ])
  return { id: 'memory', key: await ephemeralSnapshotKey }
}

async function legacySnapshotKey(): Promise<CryptoKey | null> {
  const hex = localStorage.getItem(SAFETY_SNAPSHOT_DEVICE_KEY)
  if (!hex || !/^[0-9a-f]{64}$/i.test(hex)) return null
  return crypto.subtle.importKey('raw', fromHex(hex) as BufferSource, { name: 'AES-GCM' }, false, [
    'decrypt',
  ])
}

export function downloadText(filename: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  expectSystemDialog()
  a.click()
  URL.revokeObjectURL(url)
}

export type SanitizeSettingsForBackupOpts = {
  /**
   * When true (caregiver export / board JSON), blank usageLog labels so share files
   * match SECURITY.md “no message text”. Device-local safety snapshots keep labels.
   */
  redactUsageLabels?: boolean
}

/** Strip secrets / precise GPS / optional usage labels that must not leave the device. */
export function sanitizeSettingsForBackup(
  settings: ParentSettings,
  opts: SanitizeSettingsForBackupOpts = {},
): ParentSettings {
  const library = settings.aacLibrary
  const prefs = library?.prefs
  const redactUsageLabels = opts.redactUsageLabels === true
  const profiles = Array.isArray(settings.profiles)
    ? settings.profiles.map((p) => {
        const cleaned = stripBirthDateFieldsFromProfile({
          ...(p as unknown as Record<string, unknown>),
        }) as typeof p
        // Keep opt-in flag + caregiver notice; never exact DOB.
        return {
          ...cleaned,
          autoAgeEnabled: p.autoAgeEnabled === true ? true : undefined,
          ageAdvanceNotice: p.ageAdvanceNotice,
        }
      })
    : settings.profiles
  return {
    ...settings,
    pin: '',
    pinHash: '',
    pinSalt: '',
    pinIsDefault: settings.pinIsDefault,
    pinIterations: undefined,
    profiles,
    // Strict-lock recovery hash lives only in soft-steps-strict-lock-v1 (never backed up).
    // Exact birth dates live only in soft-steps-profile-birthdates-v1 (never backed up).
    // Also clear the prefs flag so a restore cannot re-arm lock without device-local secrets.
    aacLibrary: library
      ? {
          ...library,
          prefs: prefs ? { ...prefs, strictLockMode: false } : prefs,
          // Precise coords stay in soft-steps-favorite-place-coords-v1 (never in backup settings).
          favoritePlaces: migrateFavoritePlacesOffSettings(library.favoritePlaces),
          usageLog: redactUsageLabels
            ? redactUsageLogForExport(library.usageLog)
            : library.usageLog,
          lastPartnerUtterance: redactUsageLabels ? '' : library.lastPartnerUtterance,
          recentPhrases: redactUsageLabels ? [] : library.recentPhrases,
          sessionNotes: redactUsageLabels
            ? (Array.isArray(library.sessionNotes)
                ? library.sessionNotes.map((note) => ({ ...note, text: '' }))
                : library.sessionNotes)
            : library.sessionNotes,
          speechMap: redactUsageLabels
            ? (Array.isArray(library.speechMap)
                ? library.speechMap.map((entry) => ({ ...entry, hear: '', say: '' }))
                : library.speechMap)
            : library.speechMap,
        }
      : library,
  }
}

/**
 * Backup / export payloads must never include the strict-lock recovery hash store.
 * Prefs may mention strictLockMode only as false after sanitize.
 */
export function backupPayloadOmitsStrictLockSecrets(payload: unknown): boolean {
  const raw = JSON.stringify(payload)
  if (raw.includes('soft-steps-strict-lock-v1')) return false
  if (raw.includes('recoveryHash') || raw.includes('recoverySalt')) return false
  if (/"strictLockMode"\s*:\s*true/.test(raw)) return false
  return true
}

/**
 * Backup / export payloads must never include exact birth dates or the device-local store key.
 * `autoAgeEnabled` on profiles is fine; YYYY-MM-DD birth dates are not.
 */
export function backupPayloadOmitsBirthDates(payload: unknown): boolean {
  const raw = JSON.stringify(payload)
  if (raw.includes(PROFILE_BIRTHDATE_STORAGE_KEY)) return false
  // Common accidental field names on profiles / settings.
  if (/"birthDate"\s*:/.test(raw)) return false
  if (/"birthIsoDate"\s*:/.test(raw)) return false
  if (/"dateOfBirth"\s*:/.test(raw)) return false
  if (/"dob"\s*:/.test(raw)) return false
  return true
}

function countMedia(settings: ParentSettings) {
  let photos = 0
  let voices = 0
  let customButtons = 0
  for (const btn of settings.aacLibrary?.buttons ?? []) {
    if (btn.source === 'custom') customButtons += 1
    if (btn.photoDataUrl) photos += 1
    if (btn.audioDataUrl) voices += 1
  }
  for (const card of settings.customAacCards ?? []) {
    if (card.photoDataUrl) photos += 1
  }
  for (const routine of settings.routines ?? []) {
    for (const step of routine.steps ?? []) {
      if (step.photoDataUrl) photos += 1
      if (step.voiceDataUrl) voices += 1
    }
    if (routine.thenReward?.photoDataUrl) photos += 1
  }
  return { photos, voices, customButtons }
}

function filterSettingsToActiveProfile(
  settings: ParentSettings,
  profileId: string,
): ParentSettings {
  const profiles = (settings.profiles ?? []).filter((p) => p.id === profileId)
  return {
    ...settings,
    profiles: profiles.length ? profiles : settings.profiles,
    activeProfileId: profileId,
  }
}

export function buildBackupPayload(
  settings: ParentSettings,
  progressByProfile: Record<string, ProgressState>,
  opts: {
    scope?: BackupScope
    /** Device-local safety snapshots may keep utterance text; caregiver exports must not. */
    includeMessageHistory?: boolean
    /** When false, keep on-device usageLog labels (safety snapshot only). Default: redact. */
    redactUsageLabels?: boolean
    /**
     * Device-local safety snapshots may keep spoken phrases, check-in sentences, and partner-model labels.
     * Caregiver exports redact that text (same idea as includeMessageHistory).
     */
    includeCommunicationText?: boolean
  } = {},
): SoftStepsBackupPayload {
  const scope = opts.scope ?? 'all-profiles'
  const includeMessageHistory = opts.includeMessageHistory === true
  const redactUsageLabels = opts.redactUsageLabels !== false
  const includeCommunicationText = opts.includeCommunicationText === true
  const activeId = settings.activeProfileId
  const scopedSettings =
    scope === 'active-profile' ? filterSettingsToActiveProfile(settings, activeId) : settings

  const progress =
    scope === 'active-profile' && activeId
      ? { [activeId]: progressByProfile[activeId] ?? emptyProgress() }
      : progressByProfile

  const aacProgress = includeCommunicationText
    ? loadAllAacProgress()
    : redactSpokenPhrasesForExport(loadAllAacProgress())
  const partnerModel = includeCommunicationText
    ? loadAllPartnerModelLogs()
    : redactPartnerModelLogsForExport(loadAllPartnerModelLogs())
  const checkIns = includeCommunicationText
    ? loadCheckInHistory()
    : redactCheckInsForExport(loadCheckInHistory())

  const pickProfileMap = <T,>(map: Record<string, T>): Record<string, T> => {
    if (scope !== 'active-profile' || !activeId) return map
    return map[activeId] !== undefined ? { [activeId]: map[activeId]! } : {}
  }

  const fullDaily = loadDailyUseState()
  const scopedDaily: AacDailyUseState =
    scope === 'active-profile' && activeId
      ? {
          version: 1,
          byProfile: fullDaily.byProfile[activeId]
            ? { [activeId]: fullDaily.byProfile[activeId]! }
            : {},
        }
      : fullDaily

  const payload: SoftStepsBackupPayload = {
    version: BACKUP_PAYLOAD_VERSION,
    exportedAt: new Date().toISOString(),
    settings: sanitizeSettingsForBackup(scopedSettings, { redactUsageLabels }),
    progressByProfile: progress,
    // Check-ins are device-global (not keyed by profile). Caregiver exports redact sentences.
    checkIns,
    dailyUse: scopedDaily,
    aacProgressByProfile: pickProfileMap(aacProgress),
    partnerModelByProfile: pickProfileMap(partnerModel),
    scope,
    activeProfileId: activeId,
  }
  // Caregiver exports omit utterance text. Safety snapshots may include it for rollback.
  if (includeMessageHistory) {
    payload.messageHistoryByProfile = pickProfileMap(loadAllMessageHistory())
  }
  return payload
}

export function previewBackupPayload(payload: SoftStepsBackupPayload): BackupPreview {
  const media = countMedia(payload.settings)
  const names = (payload.settings.profiles ?? []).map((p) => p.name || p.id)
  const encoded = JSON.stringify(payload)
  return {
    exportedAt: payload.exportedAt,
    envelopeVersion: BACKUP_ENVELOPE_VERSION,
    payloadVersion: payload.version,
    scope: payload.scope ?? 'all-profiles',
    profileCount: payload.settings.profiles?.length ?? 0,
    profileNames: names,
    activeProfileId: payload.activeProfileId ?? payload.settings.activeProfileId ?? null,
    buttonCount: payload.settings.aacLibrary?.buttons?.length ?? 0,
    customButtonCount: media.customButtons,
    photoCount: media.photos,
    voiceClipCount: media.voices,
    checkInCount: Array.isArray(payload.checkIns) ? payload.checkIns.length : 0,
    hasDailyUse: Boolean(payload.dailyUse?.byProfile && Object.keys(payload.dailyUse.byProfile).length),
    approxBytes: encoded.length,
  }
}

export async function encryptBackup(
  payload: SoftStepsBackupPayload,
  passphrase: string,
  opts: { iterations?: number; keyHint?: 'passphrase' | 'pin'; pin?: string } = {},
): Promise<SoftStepsEncryptedBackup> {
  const problem = backupPassphraseProblem(passphrase, opts.pin)
  if (problem) throw new Error(problem)
  const salt = randomSaltHex(BACKUP_SALT_BYTES)
  const iterations = opts.iterations ?? BACKUP_PASSPHRASE_ITERATIONS
  if (iterations < 10_000 || iterations > BACKUP_MAX_KDF_ITERATIONS) {
    throw new Error('Invalid KDF iteration count.')
  }
  const key = await deriveBackupKey(passphrase, salt, iterations)
  const iv = crypto.getRandomValues(new Uint8Array(BACKUP_IV_BYTES))
  const encoded = new TextEncoder().encode(JSON.stringify(payload))
  const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
  return {
    version: BACKUP_ENVELOPE_VERSION,
    encrypted: true,
    format: BACKUP_FORMAT_ID,
    exportedAt: payload.exportedAt,
    kdf: 'PBKDF2-SHA256',
    iterations,
    salt,
    iv: bufferToBase64(iv.buffer),
    ciphertext: bufferToBase64(cipherBuf),
    keyHint: opts.keyHint ?? 'passphrase',
  }
}

function normalizeDecryptedPayload(parsed: SoftStepsBackupPayload): SoftStepsBackupPayload | null {
  if (!parsed?.settings || typeof parsed.settings !== 'object') return null
  const normalized: SoftStepsBackupPayload = {
    ...parsed,
    version: parsed.version === 2 ? 2 : BACKUP_PAYLOAD_VERSION,
    // Import path: migrate GPS off settings, but keep usage labels from older backups.
    settings: sanitizeSettingsForBackup(parsed.settings, { redactUsageLabels: false }),
    progressByProfile: parsed.progressByProfile || {},
    checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
    dailyUse: parsed.dailyUse ?? emptyDailyUseState(),
    aacProgressByProfile: parsed.aacProgressByProfile ?? {},
    partnerModelByProfile: parsed.partnerModelByProfile ?? {},
    scope: parsed.scope === 'active-profile' ? 'active-profile' : 'all-profiles',
    activeProfileId: parsed.activeProfileId ?? parsed.settings.activeProfileId,
  }
  // Preserve presence/absence so restore can leave device history alone when omitted.
  if (parsed.messageHistoryByProfile !== undefined) {
    normalized.messageHistoryByProfile =
      sanitizeMessageHistoryByProfile(parsed.messageHistoryByProfile) ?? {}
  }
  return normalized
}

export async function decryptBackup(
  file: SoftStepsEncryptedBackup,
  passphrase: string,
): Promise<SoftStepsBackupPayload | null> {
  try {
    if (!file?.encrypted || !file.salt || !file.iv || !file.ciphertext) return null
    if (!passphrase) return null
    const iterations =
      file.iterations ||
      (file.version >= 3 ? BACKUP_PASSPHRASE_ITERATIONS : PIN_ITERATIONS_CURRENT)
    if (
      typeof iterations !== 'number' ||
      !Number.isFinite(iterations) ||
      iterations < 10_000 ||
      iterations > BACKUP_MAX_KDF_ITERATIONS
    ) {
      return null
    }
    const key = await deriveBackupKey(passphrase, file.salt, iterations)
    const iv = new Uint8Array(base64ToBuffer(file.iv))
    const cipher = base64ToBuffer(file.ciphertext)
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher)
    const parsed = JSON.parse(new TextDecoder().decode(plainBuf)) as SoftStepsBackupPayload
    return normalizeDecryptedPayload(parsed)
  } catch {
    // Wrong passphrase, tampered ciphertext (AES-GCM integrity), or corrupt JSON.
    return null
  }
}

/** Merge restored daily-use counts into on-device storage (no content). */
export function restoreDailyUseFromBackup(incoming: AacDailyUseState | undefined) {
  const merged = mergeDailyUseForBackup(loadDailyUseState(), incoming)
  saveDailyUseState(merged)
  return merged
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

/** Validate / coerce a restored settings blob before writing localStorage. */
export function validateRestoredSettings(
  incoming: ParentSettings,
  current: ParentSettings,
): ParentSettings {
  if (!isPlainObject(incoming)) return current
  // Keep this device's PIN secrets — backups never carry usable PIN material.
  return {
    ...DEFAULT_SETTINGS,
    ...incoming,
    pin: '',
    pinHash: current.pinHash,
    pinSalt: current.pinSalt,
    pinIterations: current.pinIterations,
    pinIsDefault: current.pinIsDefault,
    enabledModules: {
      ...DEFAULT_SETTINGS.enabledModules,
      ...(incoming.enabledModules || {}),
    },
    enabledCareModules: {
      ...DEFAULT_SETTINGS.enabledCareModules,
      ...(incoming.enabledCareModules || {}),
    },
    enabledOnlineActivities: {
      ...DEFAULT_SETTINGS.enabledOnlineActivities,
      ...(incoming.enabledOnlineActivities || {}),
    },
    sensory: { ...DEFAULT_SETTINGS.sensory, ...(incoming.sensory || {}) },
    routines: Array.isArray(incoming.routines) ? incoming.routines : current.routines,
    stories: Array.isArray(incoming.stories) ? incoming.stories : current.stories,
    customAacCards: Array.isArray(incoming.customAacCards) ? incoming.customAacCards : [],
    customVideos: Array.isArray(incoming.customVideos) ? incoming.customVideos : [],
    profiles: Array.isArray(incoming.profiles) && incoming.profiles.length
      ? incoming.profiles
      : current.profiles,
    interestChecklist: Array.isArray(incoming.interestChecklist)
      ? incoming.interestChecklist
      : current.interestChecklist,
    careStats: { ...DEFAULT_SETTINGS.careStats, ...(incoming.careStats || {}) },
    home: {
      ...DEFAULT_SETTINGS.home,
      ...(incoming.home || {}),
      favorites: incoming.home?.favorites ?? [...DEFAULT_SETTINGS.home.favorites],
    },
    routinePrefs: {
      ...DEFAULT_SETTINGS.routinePrefs,
      ...(incoming.routinePrefs || {}),
      stickers: incoming.routinePrefs?.stickers ?? [],
    },
    aacLibrary: (() => {
      const lib = incoming.aacLibrary
        ? mergeAacLibrary(incoming.aacLibrary)
        : mergeAacLibrary(current.aacLibrary)
      // Never re-arm strict lock from a backup — recovery secrets are device-local only.
      return keepLocalRecentPhrases(
        { ...lib, prefs: { ...lib.prefs, strictLockMode: false } },
        current.aacLibrary,
      )
    })(),
  }
}

/** Merge backup settings into current — union profiles, prefer backup AAC customizations. */
export function mergeRestoredSettings(
  incoming: ParentSettings,
  current: ParentSettings,
): ParentSettings {
  const validated = validateRestoredSettings(incoming, current)
  const byId = new Map(current.profiles.map((p) => [p.id, p]))
  for (const p of validated.profiles) byId.set(p.id, p)
  const profiles = [...byId.values()]
  const customById = new Map(current.customAacCards.map((c) => [c.id, c]))
  for (const c of validated.customAacCards) customById.set(c.id, c)
  return {
    ...current,
    ...validated,
    pin: '',
    pinHash: current.pinHash,
    pinSalt: current.pinSalt,
    pinIterations: current.pinIterations,
    pinIsDefault: current.pinIsDefault,
    profiles,
    customAacCards: [...customById.values()],
    aacLibrary: mergeAacLibrary({
      ...current.aacLibrary,
      ...validated.aacLibrary,
      buttons: [
        ...current.aacLibrary.buttons.filter(
          (b) => !validated.aacLibrary.buttons.some((x) => x.id === b.id),
        ),
        ...validated.aacLibrary.buttons,
      ],
      prefs: { ...current.aacLibrary.prefs, ...validated.aacLibrary.prefs },
    }),
  }
}

export function validateProgressMap(
  map: Record<string, ProgressState> | undefined,
): Record<string, ProgressState> {
  if (!map || typeof map !== 'object') return {}
  const out: Record<string, ProgressState> = {}
  for (const [id, prog] of Object.entries(map)) {
    if (typeof id !== 'string' || id.length > 64) continue
    out[id] = { ...emptyProgress(), ...(prog || {}) }
  }
  return out
}

export function parseBackupFile(raw: string): SoftStepsEncryptedBackup | SoftStepsLegacyBackup | null {
  try {
    if (typeof raw !== 'string' || raw.length > BACKUP_MAX_RAW_CHARS) return null
    const data = JSON.parse(raw) as SoftStepsEncryptedBackup | SoftStepsLegacyBackup
    if (!data || (data.version !== 1 && data.version !== 2 && data.version !== 3)) return null
    if ('encrypted' in data && data.encrypted) {
      if (!data.salt || !data.iv || !data.ciphertext) return null
      if (data.version >= 3 && data.format && data.format !== BACKUP_FORMAT_ID) return null
    }
    return data
  } catch {
    return null
  }
}

/** Detect tampering / truncation before decrypt (structural only; AES-GCM also authenticates). */
export function assertEncryptedBackupIntegrity(
  file: SoftStepsEncryptedBackup,
): { ok: true } | { ok: false; reason: string } {
  if (!file.encrypted) return { ok: false, reason: 'Not an encrypted Soft Steps backup.' }
  if (file.version !== 2 && file.version !== 3) {
    return { ok: false, reason: 'Unsupported backup version.' }
  }
  if (file.version >= 3 && file.format && file.format !== BACKUP_FORMAT_ID) {
    return { ok: false, reason: 'Unrecognized backup format id.' }
  }
  if (file.kdf !== 'PBKDF2-SHA256') return { ok: false, reason: 'Unsupported key derivation.' }
  // Require ≥16-byte salt (32 hex chars). Weaker salts are rejected before decrypt.
  if (
    !file.salt ||
    !/^[0-9a-f]+$/i.test(file.salt) ||
    file.salt.length % 2 !== 0 ||
    file.salt.length < BACKUP_SALT_BYTES * 2
  ) {
    return { ok: false, reason: 'Missing or invalid salt.' }
  }
  if (!file.iv || !file.ciphertext) return { ok: false, reason: 'Missing ciphertext or IV.' }
  try {
    const ivBytes = new Uint8Array(base64ToBuffer(file.iv))
    if (ivBytes.byteLength !== BACKUP_IV_BYTES) {
      return { ok: false, reason: 'Invalid AES-GCM IV length.' }
    }
    const cipherBytes = new Uint8Array(base64ToBuffer(file.ciphertext))
    // Ciphertext must include AES-GCM auth tag (≥16 bytes) plus some payload.
    if (cipherBytes.byteLength < 17) {
      return { ok: false, reason: 'Tampered or truncated ciphertext.' }
    }
  } catch {
    return { ok: false, reason: 'Tampered or corrupt encoding.' }
  }
  if (
    typeof file.iterations !== 'number' ||
    !Number.isFinite(file.iterations) ||
    file.iterations < 10_000 ||
    file.iterations > BACKUP_MAX_KDF_ITERATIONS
  ) {
    return { ok: false, reason: 'Invalid KDF iterations.' }
  }
  return { ok: true }
}

export function backupFilename(stamp = new Date().toISOString().slice(0, 10)): string {
  return `soft-steps-backup-${stamp}${BACKUP_FILE_EXTENSION}`
}

/**
 * Capture current device state before a destructive restore.
 * Encrypts with a device-local AES-GCM key (never the caregiver passphrase).
 * Returns false on quota / write failure.
 */
export async function writePreRestoreSafetySnapshot(
  payload: SoftStepsBackupPayload,
): Promise<boolean> {
  try {
    if (isSecureStorageLocked()) return false
    const { id, key } = await snapshotKey()
    const iv = crypto.getRandomValues(new Uint8Array(BACKUP_IV_BYTES))
    const encoded = new TextEncoder().encode(JSON.stringify(payload))
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
    const blob: EncryptedSafetySnapshotBlob = {
      version: 1,
      encrypted: true,
      format: SAFETY_SNAPSHOT_FORMAT,
      savedAt: new Date().toISOString(),
      iv: bufferToBase64(iv.buffer),
      ciphertext: bufferToBase64(cipherBuf),
      keyId: id,
    }
    const raw = JSON.stringify(blob)
    localStorage.setItem(SAFETY_SNAPSHOT_KEY, raw)
    // Confirm the write stuck (some browsers fail quietly near quota).
    if (localStorage.getItem(SAFETY_SNAPSHOT_KEY) !== raw) return false
    localStorage.removeItem(SAFETY_SNAPSHOT_DEVICE_KEY)
    return true
  } catch {
    return false
  }
}

export async function readPreRestoreSafetySnapshot(): Promise<SoftStepsBackupPayload | null> {
  try {
    const raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as
      | EncryptedSafetySnapshotBlob
      | { payload?: SoftStepsBackupPayload; encrypted?: boolean }

    // Legacy plaintext snapshot (pre-encryption) — still readable for one rollback.
    if (
      parsed &&
      typeof parsed === 'object' &&
      !('encrypted' in parsed && parsed.encrypted) &&
      'payload' in parsed &&
      parsed.payload
    ) {
      return normalizeDecryptedPayload(parsed.payload)
    }

    const enc = parsed as EncryptedSafetySnapshotBlob
    if (
      !enc?.encrypted ||
      enc.format !== SAFETY_SNAPSHOT_FORMAT ||
      !enc.iv ||
      !enc.ciphertext
    ) {
      return null
    }
    let key: CryptoKey | null
    if (enc.keyId) {
      const current = await snapshotKey()
      key = current.id === enc.keyId ? current.key : null
    } else {
      key = await legacySnapshotKey()
    }
    if (!key) return null
    const iv = new Uint8Array(base64ToBuffer(enc.iv))
    if (iv.byteLength !== BACKUP_IV_BYTES) return null
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      base64ToBuffer(enc.ciphertext),
    )
    const payload = JSON.parse(new TextDecoder().decode(plainBuf)) as SoftStepsBackupPayload
    return normalizeDecryptedPayload(payload)
  } catch {
    return null
  }
}

export function clearPreRestoreSafetySnapshot() {
  try {
    localStorage.removeItem(SAFETY_SNAPSHOT_KEY)
    localStorage.removeItem(SAFETY_SNAPSHOT_DEVICE_KEY)
  } catch {
    /* ignore */
  }
}

/**
 * Re-encrypt a snapshot left by an older build with the at-rest device key,
 * then drop the legacy hex key. An unreadable legacy snapshot is left as is.
 */
export async function migrateLegacySafetySnapshot(): Promise<void> {
  try {
    if (!getDeviceKey()) return
    const raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY)
    if (!raw) {
      localStorage.removeItem(SAFETY_SNAPSHOT_DEVICE_KEY)
      return
    }
    const parsed = JSON.parse(raw) as { keyId?: string }
    if (parsed?.keyId) {
      localStorage.removeItem(SAFETY_SNAPSHOT_DEVICE_KEY)
      return
    }
    const snap = await readPreRestoreSafetySnapshot()
    if (snap) await writePreRestoreSafetySnapshot(snap)
  } catch {
    /* leave legacy data untouched */
  }
}

export function markBackupExported(at = new Date().toISOString()) {
  try {
    localStorage.setItem(LAST_BACKUP_AT_KEY, at)
    localStorage.setItem(EDITS_SINCE_BACKUP_KEY, '0')
  } catch {
    /* ignore */
  }
}

export function getLastBackupAt(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_AT_KEY)
  } catch {
    return null
  }
}

export function daysSinceLastBackup(now = Date.now()): number | null {
  const at = getLastBackupAt()
  if (!at) return null
  const t = Date.parse(at)
  if (!Number.isFinite(t)) return null
  return Math.floor((now - t) / (24 * 60 * 60_000))
}

export function markEditsSinceBackup() {
  try {
    localStorage.setItem(EDITS_SINCE_BACKUP_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function hasEditsSinceBackup(): boolean {
  try {
    return localStorage.getItem(EDITS_SINCE_BACKUP_KEY) === '1'
  } catch {
    return false
  }
}

export function setBackupNudgeOptIn(on: boolean) {
  try {
    localStorage.setItem(BACKUP_NUDGE_OPTED_IN_KEY, on ? '1' : '0')
  } catch {
    /* ignore */
  }
}

export function isBackupNudgeOptedIn(): boolean {
  try {
    return localStorage.getItem(BACKUP_NUDGE_OPTED_IN_KEY) === '1'
  } catch {
    return false
  }
}

/** Opt-in reminder: edits since backup, or last backup ≥ 7 days ago, or never. */
export function shouldNudgeBackup(now = Date.now()): boolean {
  if (!isBackupNudgeOptedIn()) return false
  if (hasEditsSinceBackup()) return true
  const days = daysSinceLastBackup(now)
  if (days === null) return true
  return days >= 7
}

export function applyBackupPayload(
  payload: SoftStepsBackupPayload,
  currentSettings: ParentSettings,
  mode: RestoreMode,
): ParentSettings {
  const nextSettings =
    mode === 'merge'
      ? mergeRestoredSettings(payload.settings, currentSettings)
      : validateRestoredSettings(payload.settings, currentSettings)

  const incomingProgress = keepLocalSpokenPhrases(
    payload.aacProgressByProfile ?? {},
    loadAllAacProgress(),
  )

  if (mode === 'replace') {
    saveAllAacProgress(incomingProgress)
    // Only replace message history when the backup includes the field (older files).
    // New exports omit it so restore must not wipe on-device utterance history.
    if (payload.messageHistoryByProfile !== undefined) {
      saveAllMessageHistory(sanitizeMessageHistoryByProfile(payload.messageHistoryByProfile) ?? {})
    }
    saveAllPartnerModelLogs(payload.partnerModelByProfile ?? {})
    replaceCheckInHistory(payload.checkIns)
    if (payload.dailyUse) saveDailyUseState(payload.dailyUse)
  } else {
    saveAllAacProgress({ ...loadAllAacProgress(), ...incomingProgress })
    if (payload.messageHistoryByProfile !== undefined) {
      saveAllMessageHistory({
        ...loadAllMessageHistory(),
        ...(sanitizeMessageHistoryByProfile(payload.messageHistoryByProfile) ?? {}),
      })
    }
    saveAllPartnerModelLogs({
      ...loadAllPartnerModelLogs(),
      ...(payload.partnerModelByProfile ?? {}),
    })
    // Check-ins: prepend incoming, keep newest.
    const mergedCheckIns = [...(payload.checkIns ?? []), ...loadCheckInHistory()]
    replaceCheckInHistory(mergedCheckIns)
    if (payload.dailyUse) restoreDailyUseFromBackup(payload.dailyUse)
  }

  return nextSettings
}

function writeProgressForRestore(
  payload: SoftStepsBackupPayload,
  mode: RestoreMode,
) {
  const progressMap = validateProgressMap(payload.progressByProfile)
  if (mode === 'merge') {
    const current = loadAllProgress()
    const merged: Record<string, ProgressState> = { ...current }
    for (const [id, prog] of Object.entries(progressMap)) {
      merged[id] = { ...emptyProgress(), ...(current[id] ?? {}), ...prog }
    }
    saveAllProgress(merged)
  } else {
    saveAllProgress(progressMap)
  }
}

export type BackupRestoreCommit =
  | { ok: true; settings: ParentSettings }
  | { ok: false; reason: string; rolledBack: boolean }

/**
 * Write an encrypted safety snapshot, apply restore (settings + progress + AAC side stores),
 * and roll back from the snapshot if any step throws (e.g. quota mid-write).
 * Uses a device-local key only — never stores or reuses the caregiver passphrase.
 */
export async function commitBackupRestore(
  payload: SoftStepsBackupPayload,
  currentSettings: ParentSettings,
  mode: RestoreMode,
): Promise<BackupRestoreCommit> {
  if (isSecureStorageLocked()) {
    return {
      ok: false,
      reason:
        'Encrypted data on this device could not be opened. Resolve that in Grown-ups → Security & privacy before restoring.',
      rolledBack: false,
    }
  }
  await flushSecureStorage({ retryFailed: true })
  const before = captureProtectedRecords()
  const safety = buildBackupPayload(currentSettings, loadAllProgress(), {
    scope: 'all-profiles',
    // Device-local rollback snapshot may keep utterance text + usage labels.
    includeMessageHistory: true,
    redactUsageLabels: false,
    includeCommunicationText: true,
  })
  if (!(await writePreRestoreSafetySnapshot(safety))) {
    return {
      ok: false,
      reason:
        'Could not write a safety snapshot (storage may be full). Free space or clear old data, then try again.',
      rolledBack: false,
    }
  }

  try {
    const nextSettings = applyBackupPayload(payload, currentSettings, mode)
    writeProgressForRestore(payload, mode)
    saveSettings(nextSettings)
    if (!(await flushSecureStorage({ retryFailed: true }))) {
      throw new Error('Could not save restored data (storage may be full).')
    }
    // A crash draft from before the restore must not bring the old board back.
    clearBoardDraft()
    return { ok: true, settings: nextSettings }
  } catch (err) {
    let rolledBack = false
    try {
      const snap = await readPreRestoreSafetySnapshot()
      if (snap) {
        const restored = applyBackupPayload(snap, currentSettings, 'replace')
        writeProgressForRestore(snap, 'replace')
        saveSettings(restored)
        await restoreProtectedRecords(before)
        rolledBack = true
      }
    } catch {
      /* best-effort rollback */
    }
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'Restore failed.',
      rolledBack,
    }
  }
}

export function migrateLegacyPayload(
  legacy: SoftStepsLegacyBackup,
): SoftStepsBackupPayload {
  return {
    version: BACKUP_PAYLOAD_VERSION,
    exportedAt: legacy.exportedAt,
    settings: sanitizeSettingsForBackup(legacy.settings, { redactUsageLabels: false }),
    progressByProfile: legacy.progressByProfile ?? {},
    checkIns: legacy.checkIns ?? [],
    dailyUse: emptyDailyUseState(),
    aacProgressByProfile: {},
    // Legacy v1 had no message history — omit so restore leaves device history alone.
    partnerModelByProfile: {},
    scope: 'all-profiles',
    activeProfileId: legacy.settings?.activeProfileId,
  }
}
