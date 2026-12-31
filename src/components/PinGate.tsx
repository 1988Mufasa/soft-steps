import type { ReactNode } from 'react'
import { useFullParentSession, useKeepParentSessionAlive } from '../hooks/useCaregiverSession'
import { useApp } from '../store/AppContext'
import { ParentLock } from './ParentLock'

type Props = {
  title: string
  onCancel?: () => void
  children: ReactNode
}

/**
 * Shows private communication text only inside a PIN-verified session.
 * The Talk math gate is not enough. Content hides again when the session ends.
 */
export function PinGate({ title, onCancel, children }: Props) {
  const { settings } = useApp()
  const open = useFullParentSession() && !settings.pinIsDefault
  useKeepParentSessionAlive(open)
  if (open) return <>{children}</>
  return (
    <div className="pin-gate" data-testid="pin-gate" role="dialog" aria-label={title}>
      <ParentLock title={title} onUnlock={() => undefined} onCancel={onCancel} />
    </div>
  )
}
