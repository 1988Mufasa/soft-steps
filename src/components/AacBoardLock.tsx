import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { ParentalGateModal } from './ParentalGateModal'
import type { AacPrefs } from '../data/aacPresets'

type Props = {
  locked: boolean
  prefs: Pick<
    AacPrefs,
    | 'unlockHoldMs'
    | 'unlockRequireCorners'
    | 'unlockRequireChallenge'
    | 'unlockChallengeDifficulty'
  >
  onLock: () => void
  onUnlock: () => void
}

/**
 * Adult Communication Lock.
 * - Unlocked: tap → lock immediately.
 * - Locked: adjustable hold (padlock and/or two opposite corners) then optional hard challenge.
 */
export function AacBoardLock({ locked, prefs, onLock, onUnlock }: Props) {
  const holdMs = prefs.unlockHoldMs || 5000
  const [progress, setProgress] = useState(0)
  const [holding, setHolding] = useState(false)
  const [showGate, setShowGate] = useState(false)
  const [cornerMode, setCornerMode] = useState(false)
  const [corners, setCorners] = useState({ a: false, b: false })
  const cornersRef = useRef({ a: false, b: false })
  const startRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const doneRef = useRef(false)
  const cornerStart = useRef(0)
  const cornerRaf = useRef<number | null>(null)

  const clearHold = () => {
    if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    startRef.current = 0
    doneRef.current = false
    setHolding(false)
    setProgress(0)
  }

  const finishHoldPath = () => {
    if (prefs.unlockRequireChallenge) {
      setShowGate(true)
    } else {
      onUnlock()
    }
  }

  const tick = () => {
    const elapsed = Date.now() - startRef.current
    const p = Math.min(1, elapsed / holdMs)
    setProgress(p)
    if (p >= 1 && !doneRef.current) {
      doneRef.current = true
      clearHold()
      if (prefs.unlockRequireCorners) {
        setCornerMode(true)
        setCorners({ a: false, b: false })
        return
      }
      finishHoldPath()
      return
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (!locked) {
      onLock()
      return
    }
    if (prefs.unlockRequireCorners && !prefs.unlockRequireChallenge === false) {
      // Always allow padlock hold first; corners may follow
    }
    doneRef.current = false
    startRef.current = Date.now()
    setHolding(true)
    setProgress(0)
    rafRef.current = requestAnimationFrame(tick)
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId)
    } catch {
      /* ignore */
    }
    if (locked) clearHold()
  }

  const clearCorner = () => {
    if (cornerRaf.current != null) cancelAnimationFrame(cornerRaf.current)
    cornerRaf.current = null
    cornerStart.current = 0
    setProgress(0)
  }

  const cornerTick = () => {
    if (!cornersRef.current.a || !cornersRef.current.b) {
      clearCorner()
      return
    }
    if (!cornerStart.current) cornerStart.current = Date.now()
    const p = Math.min(1, (Date.now() - cornerStart.current) / holdMs)
    setProgress(p)
    if (p >= 1) {
      clearCorner()
      setCornerMode(false)
      setCorners({ a: false, b: false })
      cornersRef.current = { a: false, b: false }
      finishHoldPath()
      return
    }
    cornerRaf.current = requestAnimationFrame(cornerTick)
  }

  const setCorner = (key: 'a' | 'b', down: boolean) => {
    const next = { ...cornersRef.current, [key]: down }
    cornersRef.current = next
    setCorners(next)
    if (next.a && next.b) {
      if (cornerRaf.current == null) {
        cornerStart.current = Date.now()
        cornerRaf.current = requestAnimationFrame(cornerTick)
      }
    } else {
      clearCorner()
    }
  }

  const CIRCUMFERENCE = 2 * Math.PI * 18
  const dashOffset = CIRCUMFERENCE * (1 - progress)

  return (
    <>
      <div className={`aac-board-lock ${locked ? 'is-locked' : 'is-unlocked'}`}>
        <button
          type="button"
          className={`aac-lock-btn ${holding ? 'is-holding' : ''}`}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerUp}
          aria-pressed={locked}
          aria-label={
            locked
              ? `Adult Communication Lock on. Hold padlock ${Math.round(holdMs / 1000)} seconds${
                  prefs.unlockRequireCorners ? ', then two corners' : ''
                }${prefs.unlockRequireChallenge ? ', then verify' : ''} to unlock`
              : 'Adult Communication Lock — hide Home and Edit'
          }
          title={locked ? `Hold ${Math.round(holdMs / 1000)}s` : 'Lock board'}
        >
          <svg className="aac-lock-ring" viewBox="0 0 44 44" aria-hidden="true">
            <circle className="aac-lock-track" cx="22" cy="22" r="18" />
            {locked ? (
              <circle
                className="aac-lock-progress"
                cx="22"
                cy="22"
                r="18"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
              />
            ) : null}
          </svg>
          <span className="aac-lock-icon" aria-hidden="true">
            {locked ? '🔒' : '🔓'}
          </span>
        </button>
        {locked && holding ? (
          <span className="aac-lock-hint" aria-live="polite">
            Keep holding…
          </span>
        ) : locked ? (
          <span className="aac-lock-hint aac-lock-hint-idle">Hold to unlock</span>
        ) : (
          <span className="aac-lock-hint aac-lock-hint-idle">Lock board</span>
        )}
      </div>

      {cornerMode ? (
        <div className="aac-corner-unlock" role="dialog" aria-label="Hold two corners to unlock">
          <p>
            Hold both opposite corners for {Math.round(holdMs / 1000)}s
            {prefs.unlockRequireChallenge ? ', then answer the grown-up check' : ''}.
          </p>
          <button
            type="button"
            className={`aac-corner-target is-tl ${corners.a ? 'is-down' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault()
              setCorner('a', true)
            }}
            onPointerUp={() => setCorner('a', false)}
            onPointerCancel={() => setCorner('a', false)}
            onPointerLeave={() => setCorner('a', false)}
            aria-label="Top-left unlock corner"
          />
          <button
            type="button"
            className={`aac-corner-target is-br ${corners.b ? 'is-down' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault()
              setCorner('b', true)
            }}
            onPointerUp={() => setCorner('b', false)}
            onPointerCancel={() => setCorner('b', false)}
            onPointerLeave={() => setCorner('b', false)}
            aria-label="Bottom-right unlock corner"
          />
          <div className="aac-corner-progress" aria-hidden="true">
            <div style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              clearCorner()
              setCornerMode(false)
            }}
          >
            Cancel
          </button>
        </div>
      ) : null}

      {showGate ? (
        <ParentalGateModal
          difficulty={prefs.unlockChallengeDifficulty}
          title="Grown-up unlock"
          blurb="Kid-safe gate — answer to unlock Soft Steps admin tools."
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
