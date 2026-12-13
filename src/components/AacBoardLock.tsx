import { useRef, useState } from 'react'
import { ParentalGateModal } from './ParentalGateModal'
import type { AacPrefs } from '../data/aacPresets'
import { STRICT_EXIT_LONG_PRESS_MS } from '../security/strictLockMode'

type Props = {
  locked: boolean
  prefs: Pick<AacPrefs, 'unlockChallengeDifficulty'>
  onLock: () => void
  onUnlock: () => void
  /**
   * Optional intercept when locking (unlocked → lock).
   * Return true if the parent handled the tap (e.g. showed Guided Access guide).
   */
  onLockAttempt?: () => boolean
  /**
   * When true, math unlock is disabled — caregiver must long-press to open
   * the PIN / recovery exit sheet (StrictLockExitModal hosted by parent).
   */
  strictLock?: boolean
  onRequestStrictExit?: () => void
}

/**
 * Adult Communication Lock.
 * - Unlocked: tap → lock immediately (unless onLockAttempt handles it).
 * - Locked (normal): tap → simple math challenge.
 * - Locked (strict): long-press → PIN/recovery exit (math alone is not enough).
 */
export function AacBoardLock({
  locked,
  prefs,
  onLock,
  onUnlock,
  onLockAttempt,
  strictLock = false,
  onRequestStrictExit,
}: Props) {
  const [showGate, setShowGate] = useState(false)
  const pressTimer = useRef<number | null>(null)
  const longPressFired = useRef(false)

  const clearPress = () => {
    if (pressTimer.current != null) {
      window.clearTimeout(pressTimer.current)
      pressTimer.current = null
    }
  }

  const onPadlockClick = () => {
    if (!locked) {
      if (onLockAttempt?.()) return
      onLock()
      return
    }
    if (strictLock) {
      // Short tap in strict mode does nothing — require long-press.
      if (longPressFired.current) {
        longPressFired.current = false
        return
      }
      return
    }
    setShowGate(true)
  }

  const onPointerDown = () => {
    if (!locked || !strictLock) return
    longPressFired.current = false
    clearPress()
    pressTimer.current = window.setTimeout(() => {
      longPressFired.current = true
      onRequestStrictExit?.()
    }, STRICT_EXIT_LONG_PRESS_MS)
  }

  const onPointerUp = () => {
    clearPress()
  }

  return (
    <>
      <div
        className={`aac-board-lock ${locked ? 'is-locked' : 'is-unlocked'} ${strictLock ? 'is-strict' : ''}`}
        data-testid="aac-board-lock"
        data-strict-lock={strictLock ? 'true' : 'false'}
      >
        <button
          type="button"
          className="aac-lock-btn"
          onClick={onPadlockClick}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          onPointerCancel={onPointerUp}
          aria-pressed={locked}
          aria-label={
            strictLock && locked
              ? 'Strict lock on. Press and hold to enter Grown-ups PIN or recovery code and exit'
              : locked
                ? 'Adult Communication Lock on. Tap to answer a grown-up math check and unlock'
                : 'Adult Communication Lock — hide Home and Edit'
          }
          title={
            strictLock && locked
              ? 'Press and hold to exit strict lock'
              : locked
                ? 'Tap to unlock'
                : 'Lock board'
          }
          data-testid="aac-lock-btn"
        >
          <svg className="aac-lock-ring" viewBox="0 0 44 44" aria-hidden="true">
            <circle className="aac-lock-track" cx="22" cy="22" r="18" />
          </svg>
          <span className="aac-lock-icon" aria-hidden="true">
            {locked ? '🔒' : '🔓'}
          </span>
        </button>
        {locked ? (
          <span className="aac-lock-hint aac-lock-hint-idle">
            {strictLock ? 'Hold to exit' : 'Tap to unlock'}
          </span>
        ) : (
          <span className="aac-lock-hint aac-lock-hint-idle">Lock board</span>
        )}
      </div>

      {showGate && !strictLock ? (
        <ParentalGateModal
          challengeMode="simple-math"
          difficulty={prefs.unlockChallengeDifficulty}
          title="Grown-up unlock"
          blurb="Solve this quick math check to unlock Soft Steps grown-up tools."
          onVerified={() => {
            setShowGate(false)
            onUnlock()
          }}
          onCancel={() => setShowGate(false)}
        />
      ) : null}
    </>
  )
}
