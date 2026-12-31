import { useFullParentSession } from './useCaregiverSession'
import {
  createElement,
  Fragment,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { readCiScreenshotTarget } from '../ciScreenshot'
import {
  clearParentSession,
  isFullParentSessionValid,
  openParentSession,
  parentSessionRemainingMs,
  touchParentSession,
} from '../security/parentSession'
import { useApp } from '../store/AppContext'

/** Redirect to PIN gate if grown-up PIN session missing/expired; keep idle clock fresh. */
export function useParentSessionGuard() {
  const navigate = useNavigate()
  const { settings } = useApp()
  const [remainingMs, setRemainingMs] = useState(() => parentSessionRemainingMs())
  const ciSettings = readCiScreenshotTarget() === 'settings'
  // Subscribing re-renders at once when backgrounding clears the session.
  const sessionOpen = useFullParentSession()
  const allowed = ciSettings || (sessionOpen && !settings.pinIsDefault)

  useEffect(() => {
    // Simulator CI screenshot of caregiver Settings — skip PIN / starter-PIN gates only.
    if (ciSettings) {
      openParentSession()
      touchParentSession()
      setRemainingMs(parentSessionRemainingMs())
      return
    }

    // Starter PIN must be changed before any Grown-ups tools
    if (settings.pinIsDefault) {
      clearParentSession()
      navigate('/parent', { replace: true })
      return
    }

    // Math-only (talk) sessions must not unlock the dashboard / usage log.
    if (!isFullParentSessionValid()) {
      clearParentSession()
      navigate(`/parent${window.location.hash}`, { replace: true })
      return
    }
    touchParentSession()
    setRemainingMs(parentSessionRemainingMs())

    const onActivity = () => {
      if (!touchParentSession() || !isFullParentSessionValid()) {
        navigate('/parent', { replace: true })
        return
      }
      setRemainingMs(parentSessionRemainingMs())
    }

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'mousemove',
    ]
    for (const ev of events) window.addEventListener(ev, onActivity, { passive: true })

    const tick = window.setInterval(() => {
      if (!isFullParentSessionValid()) {
        clearParentSession()
        navigate('/parent', { replace: true })
        return
      }
      setRemainingMs(parentSessionRemainingMs())
    }, 5_000)

    return () => {
      for (const ev of events) window.removeEventListener(ev, onActivity)
      window.clearInterval(tick)
    }
  }, [navigate, settings.pinIsDefault, ciSettings])

  return { remainingMs, allowed }
}

/** Synchronous gate element — avoids flashing dashboard before useEffect redirect. */
export function ParentSessionGate({ children }: { children: ReactNode }) {
  const { settings } = useApp()
  const sessionOpen = useFullParentSession()
  if (readCiScreenshotTarget() === 'settings') {
    return createElement(Fragment, null, children)
  }
  if (settings.pinIsDefault || !sessionOpen) {
    return createElement(Navigate, { to: `/parent${window.location.hash}`, replace: true })
  }
  return createElement(Fragment, null, children)
}
