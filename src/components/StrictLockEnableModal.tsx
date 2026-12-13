/**
 * Caregiver enable flow for strict lock mode — PIN already authorized via
 * Grown-ups session; still requires explicit confirmation and shows the
 * one-time recovery code once.
 */

import { useState, type FormEvent } from 'react'
import {
  enableStrictLockMode,
  generateRecoveryCode,
  STRICT_LOCK_HONEST_COPY,
} from '../security/strictLockMode'
import { syncLockEventsToIntegrity } from '../data/aacUsageIntegrity'
import {
  getScreenPinningCapability,
  requestOsPinning,
} from '../native/screenPinning'

type Step = 'confirm' | 'show-code' | 'done'

type Props = {
  onEnabled: () => void
  onCancel: () => void
}

export function StrictLockEnableModal({ onEnabled, onCancel }: Props) {
  const [step, setStep] = useState<Step>('confirm')
  const [understood, setUnderstood] = useState(false)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState<string | null>(null)
  const [copiedNote, setCopiedNote] = useState('')
  const [osNote, setOsNote] = useState('')
  const cap = getScreenPinningCapability()

  const onConfirm = async (e: FormEvent) => {
    e.preventDefault()
    if (!understood || busy) return
    setBusy(true)
    // In-app lock always enables first. OS pinning is best-effort — failure must not refuse enable.
    const recovery = generateRecoveryCode()
    await enableStrictLockMode(recovery)
    syncLockEventsToIntegrity()
    setCode(recovery)
    setStep('show-code')
    const pinResult = await requestOsPinning(true)
    setOsNote(
      pinResult.ok
        ? pinResult.message
        : `${pinResult.message} In-app strict lock is already on.`,
    )
    setBusy(false)
  }

  const finish = () => {
    setCode(null)
    setStep('done')
    onEnabled()
  }

  return (
    <div className="adult-gate-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="adult-gate-modal dash-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="strict-enable-title"
        data-testid="strict-lock-enable"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="strict-enable-title">Enable strict lock mode</h2>

        {step === 'confirm' ? (
          <form onSubmit={(e) => void onConfirm(e)}>
            <p className="fine-print" data-testid="strict-enable-honest">
              {STRICT_LOCK_HONEST_COPY}
            </p>
            <ul className="ga-steps" style={{ listStyle: 'disc', paddingLeft: '1.25rem' }}>
              <li>Hides Grown-ups / settings entry points on Talk</li>
              <li>Blocks route / deep-link navigation to settings while locked</li>
              <li>Blocks profile switching, backup/import/reset, and Edit Mode</li>
              <li>Exit needs a deliberate long-press on the padlock + PIN (math alone is not enough)</li>
              <li>Failed exits escalate a persisted lockout; Speak &amp; Emergency always work</li>
              <li>You will get a one-time recovery code — store it offline</li>
            </ul>
            <p className="fine-print">{cap.guidance}</p>
            <label className="check-line">
              <input
                type="checkbox"
                checked={understood}
                onChange={(e) => setUnderstood(e.target.checked)}
                data-testid="strict-enable-confirm"
              />
              I understand this is a hardened in-app lock plus best-effort OS pinning — not an
              unbypassable kiosk — and I will store the recovery code.
            </label>
            <div className="confirm-row wrap">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!understood || busy}
                data-testid="strict-enable-submit"
              >
                Enable strict lock
              </button>
              <button type="button" className="btn btn-ghost" onClick={onCancel}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {step === 'show-code' && code ? (
          <div>
            <p role="status">
              <strong>Write this recovery code down now.</strong> Soft Steps shows it once and stores
              only a salted hash. There is no cloud reset.
            </p>
            <p className="pin-input" data-testid="strict-recovery-code" aria-label="Recovery code">
              {code}
            </p>
            <p className="fine-print">
              Losing both your PIN and this code means clearing Soft Steps app data to leave lock
              mode.
            </p>
            {osNote ? (
              <p className="fine-print" data-testid="strict-os-pin-note" role="status">
                {osNote}
              </p>
            ) : null}
            <div className="confirm-row wrap">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code)
                    setCopiedNote('Copied to clipboard — still store it somewhere safe offline.')
                  } catch {
                    setCopiedNote('Could not copy — please write the code down.')
                  }
                }}
              >
                Copy code
              </button>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="strict-recovery-ack"
                onClick={finish}
              >
                I saved the code — lock Talk
              </button>
            </div>
            {copiedNote ? <p className="fine-print">{copiedNote}</p> : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
