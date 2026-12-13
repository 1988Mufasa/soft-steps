import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { isStrictLockEnabled } from '../security/strictLockMode'

/**
 * While strict lock is on, caregiver / editor / privacy deep links bounce to Talk.
 * Exit is only via long-press + PIN or break-glass on the Talk padlock.
 */
export function StrictLockRouteGuard({ children }: { children: ReactNode }) {
  if (isStrictLockEnabled()) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}
