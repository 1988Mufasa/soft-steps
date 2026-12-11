import { SOFT_GATE_HONEST_COPY, type DestructiveActionSpec } from '../security/destructiveActions'

type Props = {
  spec: DestructiveActionSpec
  /** Extra detail (e.g. profile name) */
  detail?: string
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Explicit confirm step for destructive caregiver actions.
 * Caller must already hold the required math/PIN session.
 */
export function DestructiveConfirmModal({
  spec,
  detail,
  confirmLabel = 'Yes, continue',
  onConfirm,
  onCancel,
}: Props) {
  return (
    <div
      className="adult-gate-backdrop"
      role="presentation"
      data-testid="destructive-confirm"
      data-destructive-action={spec.id}
      onClick={onCancel}
    >
      <div
        className="adult-gate-modal dash-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="destructive-confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="destructive-confirm-title">{spec.title}</h2>
        <p className="fine-print">{spec.consequence}</p>
        {detail ? <p className="fine-print">{detail}</p> : null}
        <p className="fine-print" data-testid="destructive-soft-gate-copy">
          {SOFT_GATE_HONEST_COPY}
        </p>
        <div className="confirm-row">
          <button
            type="button"
            className="btn btn-primary"
            data-testid="destructive-confirm-yes"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            data-testid="destructive-confirm-no"
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
