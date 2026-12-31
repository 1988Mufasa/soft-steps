import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { useDestructiveConfirm } from '../hooks/useDestructiveConfirm'
import {
  discardLockedSecureData,
  getSecureStorageStatus,
  subscribeSecureStorage,
} from '../security/secureStorage'
import {
  AT_REST_LIMITS,
  NOT_ENCRYPTED_AT_REST_LIST,
  secureStorageSummary,
} from '../security/secureStorageCopy'
import { forgetRollbackCopy } from '../utils/localDataCleanup'

function useSecureStorageStatus() {
  return useSyncExternalStore(subscribeSecureStorage, getSecureStorageStatus)
}

/** Small, dismissible notice. Never covers or blocks Talk. */
export function SecureStorageNotice() {
  const status = useSecureStorageStatus()
  const { pathname } = useLocation()
  const [dismissed, setDismissed] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setDismissed(true), 12_000)
    return () => window.clearTimeout(t)
  }, [])
  if (status.mode !== 'locked' || dismissed || pathname !== '/') return null
  return (
    <div className="secure-storage-notice" role="status" data-testid="secure-storage-notice">
      <span>Some saved data is locked. Talk still works. Grown-ups: see Security &amp; privacy.</span>
      <button type="button" className="btn btn-ghost" onClick={() => setDismissed(true)}>
        Hide
      </button>
    </div>
  )
}

export function SecureStorageSummary() {
  const status = useSecureStorageStatus()
  return (
    <p data-testid="secure-storage-summary" data-mode={status.mode}>
      {secureStorageSummary(status)}
    </p>
  )
}

/** Status and recovery controls for the PIN-protected dashboard. */
export function SecureStoragePanel() {
  const status = useSecureStorageStatus()
  const { requestDestructive, destructiveModal } = useDestructiveConfirm()
  const [error, setError] = useState('')

  const discard = () => {
    const gate = requestDestructive(
      'erase-data',
      () => {
        try {
          discardLockedSecureData()
          forgetRollbackCopy()
          window.location.reload()
        } catch {
          setError('Could not reset encrypted storage. Restart Soft Steps and try again.')
        }
      },
      {
        detail:
          'Only the locked encrypted items are erased. Board words, layout, and your PIN stay. You can restore an encrypted backup afterwards.',
        confirmLabel: 'Erase locked data',
      },
    )
    if (!gate.ok) setError(gate.reason)
  }

  return (
    <div className="secure-storage-panel" data-testid="secure-storage-panel">
      <h3>Storage on this device</h3>
      <SecureStorageSummary />
      {status.mode === 'locked' ? (
        <>
          <p>
            Nothing was deleted. Talk still works, but photos, voice clips, history, and notes are
            hidden, and changes made now are not saved.
          </p>
          <p className="fine-print">
            Unlock the device and try again first. Erase locked data only if the key is gone for
            good, for example after moving to a new device.
          </p>
          <div className="confirm-row">
            <button
              type="button"
              className="btn btn-primary"
              data-testid="secure-storage-retry"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="secure-storage-discard"
              onClick={discard}
            >
              Erase locked data…
            </button>
          </div>
        </>
      ) : status.mode === 'encrypted' ? (
        <p className="fine-print">
          Not encrypted by the app: {NOT_ENCRYPTED_AT_REST_LIST}. {AT_REST_LIMITS}
        </p>
      ) : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {destructiveModal}
    </div>
  )
}
