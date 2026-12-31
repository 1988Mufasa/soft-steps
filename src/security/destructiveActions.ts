/**
 * Destructive caregiver actions — must stay behind the soft parental gate
 * (math / PIN session) plus an explicit confirm. Soft Steps is a deterrent,
 * not MDM; pair with Guided Access / screen pinning.
 */

import {
  isFullParentSessionValid,
  isParentSessionValid,
} from './parentSession'

export type DestructiveActionId =
  | 'edit-mode'
  | 'delete-button'
  | 'hide-button'
  | 'reset-vocabulary'
  | 'import-board'
  | 'restore-backup'
  | 'erase-data'
  | 'remove-profile'
  | 'clear-history'

export type DestructiveSessionLevel = 'talk' | 'full'

export type DestructiveActionSpec = {
  id: DestructiveActionId
  /** Human title for confirm dialog */
  title: string
  /** What will happen */
  consequence: string
  /** Minimum caregiver session */
  session: DestructiveSessionLevel
}

/** Soft-gate honesty — keep copy consistent with Guided Access guide. */
export const SOFT_GATE_HONEST_COPY =
  'The in-app math check, Grown-ups PIN, and strict lock mode are a hardened deterrent for curious kids, not full device security. A web/Capacitor app cannot fully stop leaving Soft Steps without OS Guided Access, Android screen pinning, or MDM. Soft Steps cannot block a factory reset.'

export const DEVICE_LOCK_COPY =
  'Set a passcode on this device, and use Guided Access (iPad/iPhone) or screen pinning (Android) with a passcode to keep it on Talk. The device passcode keeps other people out when the screen is off.'

export const DESTRUCTIVE_ACTIONS: Record<DestructiveActionId, DestructiveActionSpec> = {
  'edit-mode': {
    id: 'edit-mode',
    title: 'Open Edit Mode',
    consequence: 'Themes, masks, Snap & Add, and advanced tools become available for this session.',
    session: 'talk',
  },
  'delete-button': {
    id: 'delete-button',
    title: 'Delete custom button',
    consequence: 'This custom word will be removed from the board. Preset words can only be masked, not deleted.',
    session: 'talk',
  },
  'hide-button': {
    id: 'hide-button',
    title: 'Hide or mask button',
    consequence: 'The word stays in its fixed slot but becomes unavailable on Talk until unmasked.',
    session: 'talk',
  },
  'reset-vocabulary': {
    id: 'reset-vocabulary',
    title: 'Reset vocabulary',
    consequence:
      'Custom words, photos, voice clips, session notes, Speech Map entries, and saved places on the AAC board will be replaced with Soft Steps defaults. Fixed 4×4 core slots stay in place.',
    session: 'full',
  },
  'import-board': {
    id: 'import-board',
    title: 'Import board / package',
    consequence: 'Local AAC board data will change to match the file you picked.',
    session: 'full',
  },
  'restore-backup': {
    id: 'restore-backup',
    title: 'Restore backup',
    consequence: 'Settings and AAC data on this device will be overwritten or merged from the backup file.',
    session: 'full',
  },
  'erase-data': {
    id: 'erase-data',
    title: 'Erase local data',
    consequence: 'Selected local Soft Steps data will be cleared on this device. This cannot be undone without a backup.',
    session: 'full',
  },
  'remove-profile': {
    id: 'remove-profile',
    title: 'Remove profile',
    consequence: 'This profile and its local progress, message history, usage counts, and birth date will be removed from this device.',
    session: 'full',
  },
  'clear-history': {
    id: 'clear-history',
    title: 'Clear message history',
    consequence: 'Saved partner-facing utterances for this profile will be cleared.',
    session: 'full',
  },
}

export function caregiverSessionAllows(level: DestructiveSessionLevel): boolean {
  if (level === 'full') return isFullParentSessionValid()
  return isParentSessionValid()
}

export function assertDestructiveAllowed(
  action: DestructiveActionId,
): { ok: true } | { ok: false; reason: string } {
  const spec = DESTRUCTIVE_ACTIONS[action]
  if (!caregiverSessionAllows(spec.session)) {
    return {
      ok: false,
      reason:
        spec.session === 'full'
          ? 'Grown-ups PIN session required before this action.'
          : 'Grown-up math unlock required before this action.',
    }
  }
  return { ok: true }
}

/** Actions that must never appear as ungated Talk chrome. */
export const TALK_BLOCKED_WITHOUT_GATE: DestructiveActionId[] = [
  'edit-mode',
  'delete-button',
  'hide-button',
  'reset-vocabulary',
  'import-board',
  'restore-backup',
  'erase-data',
  'remove-profile',
]
