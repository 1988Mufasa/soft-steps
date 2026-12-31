import { useEffect, useRef, useSyncExternalStore } from 'react'
import { onBackgroundLock } from '../security/backgroundSession'
import {
  isFullParentSessionValid,
  isParentSessionValid,
  subscribeParentSession,
  touchParentSession,
} from '../security/parentSession'

function subscribe(fn: () => void) {
  const off = subscribeParentSession(fn)
  const tick = window.setInterval(fn, 5_000)
  return () => {
    off()
    window.clearInterval(tick)
  }
}

/** Live view of whether a PIN-verified grown-up session is open. */
export function useFullParentSession(): boolean {
  return useSyncExternalStore(subscribe, isFullParentSessionValid)
}

/** Keep the idle clock fresh while a grown-up surface outside the dashboard is in use. */
export function useKeepParentSessionAlive(active: boolean) {
  useEffect(() => {
    if (!active) return
    const onActivity = () => {
      if (isParentSessionValid()) touchParentSession()
    }
    const events = ['pointerdown', 'keydown'] as const
    for (const ev of events) window.addEventListener(ev, onActivity, { passive: true })
    return () => {
      for (const ev of events) window.removeEventListener(ev, onActivity)
    }
  }, [active])
}

export function useOnBackgroundLock(fn: () => void) {
  const ref = useRef(fn)
  useEffect(() => {
    ref.current = fn
  })
  useEffect(() => onBackgroundLock(() => ref.current()), [])
}
