/**
 * Rules for the passphrase on NEW encrypted backups.
 * Never applied when opening a backup, so older files keep restoring.
 */
import { DEFAULT_PIN } from '../types'

export const BACKUP_MIN_PASSPHRASE_LEN = 12

export const BACKUP_PASSPHRASE_HINT = `Use at least ${BACKUP_MIN_PASSPHRASE_LEN} characters. Three or four unrelated words work well. Do not reuse your Grown-ups PIN.`

function isRepeated(value: string, unit: string): boolean {
  if (!unit || value.length % unit.length !== 0) return false
  return value === unit.repeat(value.length / unit.length)
}

/** Returns a caregiver-facing problem, or null when the passphrase is acceptable. */
export function backupPassphraseProblem(passphrase: string, pin?: string): string | null {
  const value = passphrase ?? ''
  const compact = value.replace(/[\s\-_.]/g, '')
  if (compact && isRepeated(compact, DEFAULT_PIN)) {
    return `Do not use the starter PIN ${DEFAULT_PIN} as a backup passphrase.`
  }
  if (pin && compact && (value === pin || isRepeated(compact, pin))) {
    return 'Do not use your Grown-ups PIN as a backup passphrase.'
  }
  if (value.trim().length < BACKUP_MIN_PASSPHRASE_LEN) {
    return `Passphrase must be at least ${BACKUP_MIN_PASSPHRASE_LEN} characters.`
  }
  return null
}

/** Short, plain-language hint shown while typing. */
export function backupPassphraseStrengthHint(passphrase: string, pin?: string): string {
  if (!passphrase) return BACKUP_PASSPHRASE_HINT
  const problem = backupPassphraseProblem(passphrase, pin)
  if (problem) return `${problem} ${BACKUP_PASSPHRASE_HINT}`
  const words = passphrase.trim().split(/[\s\-_.]+/).filter(Boolean).length
  if (passphrase.trim().length >= 16 || words >= 4) return 'Looks strong. Keep it somewhere safe.'
  return 'Long enough. A few more words make it harder to guess.'
}
