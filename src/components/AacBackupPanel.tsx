/**
 * Encrypted full-profile backup export / import (lazy-loaded grown-up chunk).
 * Passphrase never logged or stored. PIN session already required by Parent Dashboard.
 */

import { ENCRYPTED_BACKUP_ANCHOR } from '../security/plaintextExports'
import { isSecureStorageLocked } from '../security/secureStorage'
import { backupPassphraseProblem, backupPassphraseStrengthHint } from '../security/backupPassphrase'
import { useEffect, useRef, useState } from 'react'
import { useDestructiveConfirm } from '../hooks/useDestructiveConfirm'
import type { ParentSettings } from '../types'
import {
  assertEncryptedBackupIntegrity,
  BACKUP_MAX_RAW_CHARS,
  backupFilename,
  buildBackupPayload,
  commitBackupRestore,
  daysSinceLastBackup,
  decryptBackup,
  encryptBackup,
  getLastBackupAt,
  isBackupNudgeOptedIn,
  markBackupExported,
  migrateLegacyPayload,
  parseBackupFile,
  previewBackupPayload,
  setBackupNudgeOptIn,
  shouldNudgeBackup,
  type BackupPreview,
  type BackupScope,
  type RestoreMode,
  type SoftStepsBackupPayload,
  type SoftStepsEncryptedBackup,
  type SoftStepsLegacyBackup,
} from '../utils/backup'
import { toggleGuidedSetupStep } from '../data/aacGuidedSetup'
import { BACKUP_FILE_ACCEPT, shareEncryptedBackupFile } from '../utils/backupIo'
import { loadAllProgress } from '../store/storage'

type Props = {
  settings: ParentSettings
  /** Verify caregiver still has the device PIN before export/import (never used as crypto key). */
  checkPin: (pin: string) => Promise<boolean>
  onStatus: (msg: string) => void
  /** After a successful restore that wrote settings. */
  onRestored?: (next: ParentSettings) => void
}

type Phase =
  | 'idle'
  | 'exporting'
  | 'picking'
  | 'decrypting'
  | 'preview'
  | 'restoring'

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

function lastBackupLabel(): string {
  const days = daysSinceLastBackup()
  const at = getLastBackupAt()
  if (days === null || !at) return 'No encrypted backup recorded on this device yet.'
  if (days === 0) return 'Last encrypted backup: today.'
  if (days === 1) return 'Last encrypted backup: 1 day ago.'
  return `Last encrypted backup: ${days} days ago.`
}

export function AacBackupPanel({ settings, checkPin, onStatus, onRestored }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const { requestDestructive, destructiveModal } = useDestructiveConfirm()
  const [phase, setPhase] = useState<Phase>('idle')
  const [pin, setPin] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [passphraseConfirm, setPassphraseConfirm] = useState('')
  const [scope, setScope] = useState<BackupScope>('all-profiles')
  const [restoreMode, setRestoreMode] = useState<RestoreMode>('replace')
  const [preview, setPreview] = useState<BackupPreview | null>(null)
  const [pendingPayload, setPendingPayload] = useState<SoftStepsBackupPayload | null>(null)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [nudgeOptIn, setNudgeOptIn] = useState(() => isBackupNudgeOptedIn())
  const showNudge = shouldNudgeBackup()

  const rootRef = useRef<HTMLDivElement>(null)
  const storageLocked = isSecureStorageLocked()

  useEffect(() => {
    if (window.location.hash === `#${ENCRYPTED_BACKUP_ANCHOR}`) {
      rootRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [])

  const clearSecrets = () => {
    setPin('')
    setPassphrase('')
    setPassphraseConfirm('')
  }

  const exportBackup = async () => {
    if (pin.length < 4) {
      onStatus('Enter your Grown-ups PIN first (authorizes export — not the encryption key).')
      return
    }
    const problem = backupPassphraseProblem(passphrase, pin)
    if (problem) {
      onStatus(`${problem} Soft Steps cannot recover a lost passphrase.`)
      return
    }
    if (passphrase !== passphraseConfirm) {
      onStatus('Passphrase and confirm do not match.')
      return
    }
    setPhase('exporting')
    try {
      const pinOk = await checkPin(pin)
      if (!pinOk) {
        onStatus('That PIN does not match this device.')
        setPhase('idle')
        return
      }
      const payload = buildBackupPayload(settings, loadAllProgress(), { scope })
      // Passphrase is the AES key material — never the PIN, never logged.
      const encrypted = await encryptBackup(payload, passphrase, { keyHint: 'passphrase', pin })
      const contents = JSON.stringify(encrypted, null, 2)
      const filename = backupFilename()
      const result = await shareEncryptedBackupFile(contents, filename)
      if (!result.ok) {
        onStatus(result.error)
        setPhase('idle')
        return
      }
      markBackupExported()
      // Checklist step completes only after a successful encrypted export.
      if (settings.activeProfileId) {
        toggleGuidedSetupStep(settings.activeProfileId, 'export-backup', true)
      }
      clearSecrets()
      onStatus(
        result.method === 'share'
          ? `Encrypted backup ready in the share sheet (${filename}). Save to Files, AirDrop, USB, iCloud Drive, or Google Drive — the file is encrypted before it leaves this device. Soft Steps never uploads it.`
          : `Encrypted backup downloaded (${filename}). Keep your passphrase — a lost passphrase cannot be recovered.`,
      )
    } catch (err) {
      onStatus(err instanceof Error ? err.message : 'Export failed.')
    } finally {
      setPhase('idle')
    }
  }

  const beginRestorePicker = async () => {
    if (pin.length < 4) {
      onStatus('Enter your Grown-ups PIN first, then pick a backup file.')
      return
    }
    if (passphrase.length < 4) {
      onStatus('Enter the backup passphrase (the one used when exporting), then pick the file.')
      return
    }
    const pinOk = await checkPin(pin)
    if (!pinOk) {
      onStatus('That PIN does not match this device.')
      return
    }
    const gate = requestDestructive(
      'restore-backup',
      () => {
        setPhase('picking')
        fileRef.current?.click()
      },
      { confirmLabel: 'Pick backup file…' },
    )
    if (!gate.ok) onStatus(gate.reason)
  }

  const onPickFile = (file: File | null) => {
    if (!file) {
      setPhase('idle')
      return
    }
    // Cap before FileReader allocates a giant string (approx UTF-16 bytes ≈ 2× chars).
    if (file.size > BACKUP_MAX_RAW_CHARS) {
      onStatus(
        'That backup file is too large to import safely on this device. Try an active-profile export or remove large photos first.',
      )
      setPhase('idle')
      return
    }
    const pass = passphrase
    setPhase('decrypting')
    const reader = new FileReader()
    reader.onload = () => {
      void (async () => {
        try {
          const raw = String(reader.result ?? '')
          if (raw.length > BACKUP_MAX_RAW_CHARS) {
            onStatus('That backup file is too large to import safely on this device.')
            setPhase('idle')
            return
          }
          const parsed = parseBackupFile(raw)
          if (!parsed) {
            onStatus('That file is not a Soft Steps backup.')
            setPhase('idle')
            return
          }

          let payload: SoftStepsBackupPayload | null = null

          if ('encrypted' in parsed && parsed.encrypted) {
            const integrity = assertEncryptedBackupIntegrity(parsed as SoftStepsEncryptedBackup)
            if (!integrity.ok) {
              onStatus(`Backup rejected: ${integrity.reason}`)
              setPhase('idle')
              return
            }
            payload = await decryptBackup(parsed as SoftStepsEncryptedBackup, pass)
            if (!payload) {
              onStatus(
                'Could not decrypt — wrong passphrase or tampered file. Soft Steps never stores the passphrase.',
              )
              setPhase('idle')
              return
            }
          } else {
            // Legacy v1 plaintext still requires PIN authorize + passphrase field unused for crypto.
            payload = migrateLegacyPayload(parsed as SoftStepsLegacyBackup)
          }

          // Drop passphrase from React state once plaintext is in memory for preview.
          setPassphrase('')
          setPassphraseConfirm('')
          setPendingPayload(payload)
          setPreview(previewBackupPayload(payload))
          setConfirmRestore(false)
          setPhase('preview')
        } catch {
          onStatus('Could not read that backup file.')
          setPhase('idle')
        }
      })()
    }
    reader.onerror = () => {
      onStatus('Could not read that backup file.')
      setPhase('idle')
    }
    reader.readAsText(file)
  }

  const runRestore = () => {
    if (!pendingPayload || !confirmRestore) {
      onStatus('Check the confirmation box to restore.')
      return
    }
    setPhase('restoring')
    void (async () => {
      const result = await commitBackupRestore(pendingPayload, settings, restoreMode)
      if (!result.ok) {
        onStatus(
          result.rolledBack
            ? `${result.reason} Soft Steps restored the encrypted pre-restore safety snapshot.`
            : result.reason,
        )
        setPhase('preview')
        return
      }
      clearSecrets()
      setPendingPayload(null)
      setPreview(null)
      setConfirmRestore(false)
      onRestored?.(result.settings)
      onStatus(
        restoreMode === 'replace'
          ? 'Backup restored (replace). Reloading… An encrypted safety snapshot was saved on this device before overwrite.'
          : 'Backup merged. Reloading… An encrypted safety snapshot was saved on this device before merge.',
      )
      window.setTimeout(() => window.location.reload(), 700)
    })()
  }

  const confirmAndRestore = async () => {
    if (!pendingPayload || !confirmRestore) {
      onStatus('Check the confirmation box to restore.')
      return
    }
    const gate = requestDestructive('restore-backup', runRestore, {
      confirmLabel: 'Restore now',
    })
    if (!gate.ok) onStatus(gate.reason)
  }

  if (storageLocked) {
    return (
      <div className="aac-backup-panel" id={ENCRYPTED_BACKUP_ANCHOR} ref={rootRef} data-testid="aac-backup-panel">
        <h2>Encrypted backup</h2>
        <p className="form-error" role="status" data-testid="aac-backup-unavailable">
          Backup and restore are paused because encrypted data on this device could not be opened.
          See Security &amp; privacy below.
        </p>
      </div>
    )
  }

  return (
    <div className="aac-backup-panel" id={ENCRYPTED_BACKUP_ANCHOR} ref={rootRef} data-testid="aac-backup-panel">
      <h2>Encrypted backup</h2>
      <p className="fine-print" data-testid="aac-backup-last">
        {lastBackupLabel()}
      </p>
      {showNudge ? (
        <p className="form-error" role="status" data-testid="aac-backup-nudge">
          Backup recommended — edits since your last encrypted export, or it has been a while.
        </p>
      ) : null}

      <p className="fine-print">
        Exports the active AAC profile data (custom grids, motor-planning masks, photos, recorded
        voice clips, settings, and usage prefs). Choose <strong>all profiles</strong> to include
        every profile on this device. The file uses AES‑GCM with a passphrase you choose
        (PBKDF2). Soft Steps never logs or stores that passphrase — if you lose it, the file cannot
        be opened.
      </p>
      <p className="fine-print">
        Left out of new backups: message history, recent and other spoken phrases, session note text, Speech Map phrases, check-in
        sentences, birth dates, and exact place locations.
      </p>
      <p className="fine-print" data-testid="aac-backup-cloud-copy">
        Optional cloud copy: after encryption, use the share sheet / Files / AirDrop / USB, or save
        into <strong>your</strong> iCloud Drive or Google Drive folder. Soft Steps does not embed
        Drive or iCloud SDKs, does not hold OAuth tokens, and makes no network calls for backup.
        The app stays fully usable offline.
      </p>

      <label className="check-line">
        <input
          type="checkbox"
          checked={nudgeOptIn}
          data-testid="aac-backup-nudge-opt-in"
          onChange={(e) => {
            const on = e.target.checked
            setNudgeOptIn(on)
            setBackupNudgeOptIn(on)
          }}
        />
        Remind me after edits when a backup is overdue (opt-in)
      </label>

      <fieldset className="aac-backup-scope" data-testid="aac-backup-scope">
        <legend className="field-label">What to include</legend>
        <label className="check-line">
          <input
            type="radio"
            name="backup-scope"
            checked={scope === 'all-profiles'}
            onChange={() => setScope('all-profiles')}
          />
          All profiles on this device
        </label>
        <label className="check-line">
          <input
            type="radio"
            name="backup-scope"
            checked={scope === 'active-profile'}
            onChange={() => setScope('active-profile')}
          />
          Active profile only ({settings.profiles.find((p) => p.id === settings.activeProfileId)?.name ?? 'current'})
        </label>
      </fieldset>

      <label className="field-label">
        Grown-ups PIN (authorize only)
        <input
          className="pin-input"
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          autoComplete="off"
          data-testid="aac-backup-pin"
          aria-label="Grown-ups PIN to authorize backup"
        />
      </label>
      <label className="field-label">
        Backup passphrase (encryption key)
        <input
          className="pin-input"
          type="password"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          autoComplete="new-password"
          data-testid="aac-backup-passphrase"
          aria-label="Backup passphrase"
          aria-describedby="aac-backup-passphrase-hint"
        />
      </label>
      <p
        className="fine-print"
        id="aac-backup-passphrase-hint"
        data-testid="aac-backup-passphrase-hint"
        aria-live="polite"
      >
        {backupPassphraseStrengthHint(passphrase, pin)}
      </p>
      <p className="fine-print">
        Restoring an older backup? Enter the passphrase or PIN it was made with. The new rules apply
        only to new backups.
      </p>
      <label className="field-label">
        Confirm passphrase
        <input
          className="pin-input"
          type="password"
          value={passphraseConfirm}
          onChange={(e) => setPassphraseConfirm(e.target.value)}
          autoComplete="new-password"
          data-testid="aac-backup-passphrase-confirm"
          aria-label="Confirm backup passphrase"
        />
      </label>
      <p className="fine-print">
        Warning: Soft Steps cannot recover a lost passphrase. Write it down somewhere safe offline.
      </p>

      <div className="confirm-row">
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="aac-backup-export"
          disabled={phase === 'exporting'}
          onClick={() => void exportBackup()}
        >
          {phase === 'exporting' ? 'Encrypting…' : 'Export encrypted backup…'}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          data-testid="aac-backup-import"
          disabled={phase === 'decrypting' || phase === 'restoring'}
          onClick={() => void beginRestorePicker()}
        >
          Import backup file…
        </button>
        <input
          ref={fileRef}
          type="file"
          accept={BACKUP_FILE_ACCEPT}
          hidden
          data-testid="aac-backup-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null
            e.target.value = ''
            onPickFile(file)
          }}
        />
      </div>

      {(phase === 'preview' || phase === 'restoring') && preview && pendingPayload ? (
        <div className="aac-backup-preview dash-card" data-testid="aac-backup-preview">
          <h3>Restore preview</h3>
          <ul className="progress-list">
            <li>
              <strong>{preview.profileCount}</strong>
              <span>profiles ({preview.profileNames.join(', ') || '—'})</span>
            </li>
            <li>
              <strong>{preview.buttonCount}</strong>
              <span>board buttons ({preview.customButtonCount} custom)</span>
            </li>
            <li>
              <strong>{preview.photoCount}</strong>
              <span>photos · {preview.voiceClipCount} voice clips</span>
            </li>
            <li>
              <strong>{preview.checkInCount}</strong>
              <span>check-ins · ~{formatBytes(preview.approxBytes)}</span>
            </li>
            <li>
              <strong>v{preview.payloadVersion}</strong>
              <span>
                exported {new Date(preview.exportedAt).toLocaleString()} · scope {preview.scope}
              </span>
            </li>
          </ul>

          <fieldset data-testid="aac-backup-restore-mode">
            <legend className="field-label">Restore mode</legend>
            <label className="check-line">
              <input
                type="radio"
                name="restore-mode"
                checked={restoreMode === 'replace'}
                onChange={() => setRestoreMode('replace')}
              />
              Replace — overwrite settings and AAC data on this device (device PIN kept)
            </label>
            <label className="check-line">
              <input
                type="radio"
                name="restore-mode"
                checked={restoreMode === 'merge'}
                onChange={() => setRestoreMode('merge')}
              />
              Merge — keep existing profiles/words and add from the backup
            </label>
          </fieldset>

          <label className="check-line">
            <input
              type="checkbox"
              checked={confirmRestore}
              data-testid="aac-backup-confirm-restore"
              onChange={(e) => setConfirmRestore(e.target.checked)}
            />
            I understand this changes local AAC data. Soft Steps will save a safety snapshot on this
            device first.
          </label>

          <div className="confirm-row">
            <button
              type="button"
              className="btn btn-primary"
              data-testid="aac-backup-do-restore"
              disabled={!confirmRestore || phase === 'restoring'}
              onClick={() => void confirmAndRestore()}
            >
              {phase === 'restoring' ? 'Restoring…' : 'Restore now'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={phase === 'restoring'}
              onClick={() => {
                setPendingPayload(null)
                setPreview(null)
                setConfirmRestore(false)
                setPhase('idle')
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {destructiveModal}
    </div>
  )
}

