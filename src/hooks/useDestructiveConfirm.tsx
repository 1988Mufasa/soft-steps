import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { onBackgroundLock } from '../security/backgroundSession'
import { DestructiveConfirmModal } from '../components/DestructiveConfirmModal'
import {
  assertDestructiveAllowed,
  DESTRUCTIVE_ACTIONS,
  type DestructiveActionId,
} from '../security/destructiveActions'

type Pending = {
  action: DestructiveActionId
  detail?: string
  confirmLabel?: string
  run: () => void
}

/**
 * Queue a destructive action behind session check + confirm dialog.
 * Returns false from `requestDestructive` when the caregiver session is missing.
 */
export function useDestructiveConfirm() {
  const pendingRef = useRef<Pending | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)

  useEffect(
    () =>
      onBackgroundLock(() => {
        pendingRef.current = null
        setPending(null)
      }),
    [],
  )

  const requestDestructive = useCallback(
    (
      action: DestructiveActionId,
      run: () => void,
      opts?: { detail?: string; confirmLabel?: string },
    ): { ok: true } | { ok: false; reason: string } => {
      const gate = assertDestructiveAllowed(action)
      if (!gate.ok) return gate
      const next: Pending = {
        action,
        detail: opts?.detail,
        confirmLabel: opts?.confirmLabel,
        run,
      }
      pendingRef.current = next
      setPending(next)
      return { ok: true }
    },
    [],
  )

  const modal: ReactNode = pending ? (
    <DestructiveConfirmModal
      spec={DESTRUCTIVE_ACTIONS[pending.action]}
      detail={pending.detail}
      confirmLabel={pending.confirmLabel}
      onCancel={() => {
        pendingRef.current = null
        setPending(null)
      }}
      onConfirm={() => {
        const next = pendingRef.current
        pendingRef.current = null
        setPending(null)
        // The session may have ended while the dialog was open.
        if (next && assertDestructiveAllowed(next.action).ok) next.run()
      }}
    />
  ) : null

  return { requestDestructive, destructiveModal: modal, destructiveOpen: Boolean(pending) }
}
