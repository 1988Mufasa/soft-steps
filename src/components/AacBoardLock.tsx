import { useState } from 'react'
import { ParentalGateModal } from './ParentalGateModal'
import type { AacPrefs } from '../data/aacPresets'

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
}

/**
 * Adult Communication Lock.
 * - Unlocked: tap → lock immediately (unless onLockAttempt handles it).
 * - Locked: tap → simple math challenge (add/subtract). Correct unlocks; wrong clears + new problem.
 */
export function AacBoardLock({ locked, prefs, onLock, onUnlock, onLockAttempt }: Props) {
  const [showGate, setShowGate] = useState(false)

  const onPadlockClick = () => {
    if (!locked) {
      if (onLockAttempt?.()) return
      onLock()
      return
    }
    setShowGate(true)
  }

  return (
    <>
      <div className={`aac-board-lock ${locked ? 'is-locked' : 'is-unlocked'}`}>
        <button
          type="button"
          className="aac-lock-btn"
          onClick={onPadlockClick}
          aria-pressed={locked}
          aria-label={
            locked
              ? 'Adult Communication Lock on. Tap to answer a grown-up math check and unlock'
              : 'Adult Communication Lock — hide Home and Edit'
          }
          title={locked ? 'Tap to unlock' : 'Lock board'}
        >
          <svg className="aac-lock-ring" viewBox="0 0 44 44" aria-hidden="true">
            <circle className="aac-lock-track" cx="22" cy="22" r="18" />
          </svg>
          <span className="aac-lock-icon" aria-hidden="true">
            {locked ? '🔒' : '🔓'}
          </span>
        </button>
        {locked ? (
          <span className="aac-lock-hint aac-lock-hint-idle">Tap to unlock</span>
        ) : (
          <span className="aac-lock-hint aac-lock-hint-idle">Lock board</span>
        )}
      </div>

      {showGate ? (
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
