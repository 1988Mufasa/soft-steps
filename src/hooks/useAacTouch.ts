import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import type { AacTouchTrigger } from '../data/aacPresets'

type Options = {
  delayMs: number
  trigger: AacTouchTrigger
  animations: boolean
  onActivate: () => void
  /** Optional long-press (e.g. word forms). Cancels the normal activate. */
  onLongPress?: () => void
  longPressMs?: number
  /** Dwell activation while pointer stays on the tile (0 = off). */
  dwellMs?: number
  /** Fired when a press is abandoned (short lift / leave during dwell) — Fatigue Assist. */
  onAbandon?: () => void
}

/**
 * Touch accommodations for AAC: optional hold-delay, speak-on-release,
 * dwell/hover, and long-press for grammar popups.
 */
export function useAacTouch({
  delayMs,
  trigger,
  animations,
  onActivate,
  onLongPress,
  longPressMs = 650,
  dwellMs = 0,
  onAbandon,
}: Options) {
  const timer = useRef<number | null>(null)
  const longTimer = useRef<number | null>(null)
  const dwellTimer = useRef<number | null>(null)
  const armed = useRef(false)
  const longDone = useRef(false)
  const lastAt = useRef(0)
  const dwellArmed = useRef(false)
  const pressStarted = useRef(0)
  const activated = useRef(false)

  const clearTimers = useCallback(() => {
    if (timer.current != null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    if (longTimer.current != null) {
      window.clearTimeout(longTimer.current)
      longTimer.current = null
    }
    if (dwellTimer.current != null) {
      window.clearTimeout(dwellTimer.current)
      dwellTimer.current = null
    }
  }, [])

  const fire = useCallback(() => {
    if (longDone.current) return
    const now = Date.now()
    if (now - lastAt.current < 280) return
    lastAt.current = now
    activated.current = true
    onActivate()
  }, [onActivate])

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.currentTarget.setPointerCapture?.(e.pointerId)
      clearTimers()
      longDone.current = false
      armed.current = false
      dwellArmed.current = false
      activated.current = false
      pressStarted.current = Date.now()

      if (onLongPress) {
        longTimer.current = window.setTimeout(() => {
          longDone.current = true
          clearTimers()
          onLongPress()
        }, longPressMs)
      }

      // When dwell is on, pointer-down/up must not also fire (avoids double speak/strip).
      if (dwellMs && dwellMs > 0) {
        armed.current = false
        return
      }

      if (trigger === 'press') {
        if (onLongPress && delayMs <= 0) {
          // Wait for release (or long-press) so a hold can open forms
          armed.current = true
          return
        }
        const wait = Math.max(delayMs, 0)
        if (wait <= 0) {
          fire()
          return
        }
        armed.current = true
        timer.current = window.setTimeout(() => {
          if (!longDone.current) fire()
          armed.current = false
        }, wait)
      } else {
        // release trigger
        if (delayMs <= 0) {
          armed.current = true
        } else {
          timer.current = window.setTimeout(() => {
            armed.current = true
          }, delayMs)
        }
      }
    },
    [clearTimers, delayMs, dwellMs, fire, longPressMs, onLongPress, trigger],
  )

  const onPointerUp = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (!longDone.current) {
        if (trigger === 'release' && armed.current) fire()
        if (trigger === 'press' && onLongPress && delayMs <= 0 && armed.current) fire()
      }
      // Short lift before hold-delay / release-arm (and no activation) → Fatigue miss
      if (
        !activated.current &&
        !longDone.current &&
        pressStarted.current &&
        Date.now() - pressStarted.current < Math.max(delayMs, 180)
      ) {
        onAbandon?.()
      }
      clearTimers()
      armed.current = false
      dwellArmed.current = false
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId)
      } catch {
        /* ignore */
      }
    },
    [clearTimers, delayMs, fire, onAbandon, onLongPress, trigger],
  )

  const onPointerCancel = useCallback(() => {
    if (!activated.current && (dwellArmed.current || armed.current)) onAbandon?.()
    clearTimers()
    armed.current = false
    dwellArmed.current = false
  }, [clearTimers, onAbandon])

  const onPointerEnter = useCallback(() => {
    if (!dwellMs || dwellMs <= 0) return
    clearTimers()
    dwellArmed.current = true
    dwellTimer.current = window.setTimeout(() => {
      dwellArmed.current = false
      fire()
    }, dwellMs)
  }, [clearTimers, dwellMs, fire])

  const onPointerLeave = useCallback(() => {
    if (dwellMs && dwellMs > 0) {
      if (dwellArmed.current) onAbandon?.()
      clearTimers()
      armed.current = false
      dwellArmed.current = false
      return
    }
    onPointerCancel()
  }, [clearTimers, dwellMs, onAbandon, onPointerCancel])

  const className = animations ? 'aac-touchable' : 'aac-touchable no-anim'

  return {
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    onPointerEnter,
    className,
  }
}
