import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ENCRYPTED_ALTERNATIVE_COPY,
  ENCRYPTED_BACKUP_ANCHOR,
  ENCRYPTED_BACKUP_PATH,
  PLAINTEXT_EXPORTS,
  type PlaintextExportKind,
} from '../security/plaintextExports'

type Props = {
  kind: PlaintextExportKind
  onConfirm: () => void
  onCancel: () => void
}

export function PlaintextExportWarning({ kind, onConfirm, onCancel }: Props) {
  const spec = PLAINTEXT_EXPORTS[kind]
  const navigate = useNavigate()
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelRef.current?.focus({ preventScroll: true })
  }, [])

  const useEncrypted = () => {
    onCancel()
    const here = document.getElementById(ENCRYPTED_BACKUP_ANCHOR)
    if (here) {
      here.scrollIntoView({ block: 'start' })
      here.querySelector<HTMLInputElement>('[data-testid="aac-backup-pin"]')?.focus({
        preventScroll: true,
      })
      return
    }
    navigate(ENCRYPTED_BACKUP_PATH)
  }

  return createPortal(
    <div
      className="adult-gate-backdrop plaintext-export-backdrop"
      role="presentation"
      data-testid="plaintext-export-warning"
      data-export-kind={kind}
      onClick={onCancel}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
      }}
    >
      <div
        className="adult-gate-modal dash-card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="plaintext-export-title"
        aria-describedby="plaintext-export-body"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="plaintext-export-title">{spec.title}</h2>
        <p id="plaintext-export-body">{spec.contents}</p>
        <p className="fine-print">{ENCRYPTED_ALTERNATIVE_COPY}</p>
        <p className="fine-print">
          In a clinic or school, follow that organization’s rules for sharing.
        </p>
        <div className="confirm-row plaintext-export-actions">
          <button
            type="button"
            className="btn btn-primary"
            data-testid="plaintext-export-use-encrypted"
            onClick={useEncrypted}
          >
            Use encrypted backup
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            data-testid="plaintext-export-confirm"
            onClick={onConfirm}
          >
            {spec.confirmLabel}
          </button>
          <button
            ref={cancelRef}
            type="button"
            className="btn btn-ghost"
            data-testid="plaintext-export-cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
