/**
 * Strict lock exit — long-press padlock opens this sheet.
 * Math gate alone is not enough. PIN exit, or break-glass recovery code
 * after a visible delay. Speak / emergency stay available behind the modal.
 */

import { useEffect, useState, type FormEvent } from 'react'
import {
  BREAK_GLASS_DELAY_MS,
  exitStrictLockViaBreakGlass,
  exitStrictLockViaPin,
  getStrictExitLockRemainingMs,
  isStrictExitLockedOut,
  recordStrictExitFailure,
  STRICT_LOCK_HONEST_COPY,
} from '../security/strictLockMode'
import { syncLockEventsToIntegrity } from '../data/aacUsageIntegrity'
import { requestOsPinning } from '../native/screenPinning'

type Props = {
  checkPin: (pin: string) => Promise<boolean>
  onExited: (via: 'pin' | 'break-glass') => void
  onCancel: () => void
}

export function StrictLockExitModal({ checkPin, onExited, onCancel }: Props) {
  const [mode, setMode] = useState<'pin' | 'break-glass'>('pin')
  const [pin, setPin] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [lockMs, setLockMs] = useState(() => getStrictExitLockRemainingMs())
  const [bgStartedAt, setBgStartedAt] = useState<number | null>(null)
  const [bgLeftMs, setBgLeftMs] = useState(BREAK_GLASS_DELAY_MS)
  const [bgConfirmed, setBgConfirmed] = useState(false)

  useEffect(() => {
    if (lockMs <= 0) return
    const id = window.setInterval(() => setLockMs(getStrictExitLockRemainingMs()), 500)
    return () => window.clearInterval(id)
  }, [lockMs])

  useEffect(() => {
    if (mode !== 'break-glass' || bgStartedAt == null) return
    const tick = () => {
      const left = Math.max(0, BREAK_GLASS_DELAY_MS - (Date.now() - bgStartedAt))
      setBgLeftMs(left)
    }
    tick()
    const id = window.setInterval(tick, 250)
    return () => window.clearInterval(id)
  }, [mode, bgStartedAt])

  const startBreakGlass = () => {
    setMode('break-glass')
    setError('')
    setBgConfirmed(false)
    setBgStartedAt(Date.now())
    setBgLeftMs(BREAK_GLASS_DELAY_MS)
  }

  const onPinSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (isStrictExitLockedOut()) {
      setLockMs(getStrictExitLockRemainingMs())
      setError('Too many tries. Wait, or use the recovery code.')
      return
    }
    setBusy(true)
    const ok = await checkPin(pin)
    setBusy(false)
    setPin('')
    if (!ok) {
      const result = recordStrictExitFailure()
      syncLockEventsToIntegrity()
      if (result.locked) {
        setLockMs(result.remainingMs)
        setError(
          `Wrong PIN. Locked for ${Math.ceil(result.remainingMs / 1000)}s. Recovery code still works after the wait below.`,
        )
      } else {
        setError('That PIN did not match.')
      }
      return
    }
    const result = exitStrictLockViaPin()
    syncLockEventsToIntegrity()
    if (!result.ok) {
      setError(result.reason === 'locked-out' ? 'Still locked out.' : 'Could not exit lock mode.')
      return
    }
    void requestOsPinning(false)
    onExited('pin')
  }

  const onBreakGlassSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (bgLeftMs > 0) {
      setError(`Wait ${Math.ceil(bgLeftMs / 1000)}s before confirming.`)
      return
    }
    if (!bgConfirmed) {
      setError('Check the confirmation box first.')
      return
    }
    setBusy(true)
    const result = await exitStrictLockViaBreakGlass(code)
    setBusy(false)
    syncLockEventsToIntegrity()
    if (!result.ok) {
      setCode('')
      setError(
        result.reason === 'bad-code'
          ? 'Recovery code did not match. Losing both PIN and code means clearing app data.'
          : 'Could not exit with recovery code.',
      )
      return
    }
    void requestOsPinning(false)
    onExited('break-glass')
  }

  return (
    <div className="adult-gate-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="adult-gate-modal dash-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="strict-exit-title"
        data-testid="strict-lock-exit"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="strict-exit-title">Exit strict lock</h2>
        <p className="fine-print" data-testid="strict-lock-honest">
          {STRICT_LOCK_HONEST_COPY}
        </p>
        <p className="fine-print">
          Speak and the Medical / Emergency card stay available. The math check alone cannot exit
          strict lock — use your Grown-ups PIN or the recovery code.
        </p>

        {mode === 'pin' ? (
          <form onSubmit={(e) => void onPinSubmit(e)}>
            <label htmlFor="strict-exit-pin">Grown-ups PIN</label>
            <input
              id="strict-exit-pin"
              className="pin-input"
              inputMode="numeric"
              autoComplete="off"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={busy || lockMs > 0}
              data-testid="strict-exit-pin"
            />
            {lockMs > 0 ? (
              <p className="fine-print" role="status">
                PIN tries locked for {Math.ceil(lockMs / 1000)}s. You can still start recovery below.
              </p>
            ) : null}
            {error ? (
              <p className="error-text" role="alert">
                {error}
              </p>
            ) : null}
            <div className="confirm-row wrap">
              <button type="submit" className="btn btn-primary" disabled={busy || pin.length < 4}>
                Exit with PIN
              </button>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="strict-exit-break-glass"
                onClick={startBreakGlass}
              >
                Forgot PIN — recovery code…
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={(e) => void onBreakGlassSubmit(e)}>
            <p className="fine-print">
              Enter the one-time recovery code shown when strict lock was enabled. Soft Steps stores
              only a salted hash — there is no remote reset. Losing both PIN and code means clearing
              app data.
            </p>
            <label htmlFor="strict-exit-code">Recovery code</label>
            <input
              id="strict-exit-code"
              className="pin-input"
              autoComplete="off"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              disabled={busy}
              data-testid="strict-exit-code"
              placeholder="XXXX-XXXX"
            />
            <p className="fine-print" data-testid="strict-break-glass-delay" role="status">
              {bgLeftMs > 0
                ? `Wait ${Math.ceil(bgLeftMs / 1000)} seconds before confirming…`
                : 'Delay complete — confirm to exit.'}
            </p>
            <label className="check-line">
              <input
                type="checkbox"
                checked={bgConfirmed}
                onChange={(e) => setBgConfirmed(e.target.checked)}
                data-testid="strict-break-glass-confirm"
              />
              I understand this exits strict lock and is logged as a break-glass exit (counts only).
            </label>
            {error ? (
              <p className="error-text" role="alert">
                {error}
              </p>
            ) : null}
            <div className="confirm-row wrap">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busy || bgLeftMs > 0 || !bgConfirmed || code.trim().length < 8}
                data-testid="strict-break-glass-submit"
              >
                Exit with recovery code
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setMode('pin')
                  setError('')
                  setBgStartedAt(null)
                }}
              >
                Back to PIN
              </button>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
