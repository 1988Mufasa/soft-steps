import { useState } from 'react'

type Props = {
  onClose: () => void
  /** When false (default), tips only — no lock-to-Talk / soft-kiosk toggles. */
  allowPreferenceEdits?: boolean
  /** Optional: enable lock-to-Talk launch from this kit */
  lockToTalkOnLaunch?: boolean
  onLockToTalkChange?: (on: boolean) => void
  softKioskEnabled?: boolean
  onSoftKioskChange?: (on: boolean) => void
  onEnableLockNow?: () => void
}

type Tab = 'ios' | 'screen-time' | 'android' | 'mdm' | 'soft'

/** Grown-up kit: Home Screen install + Guided Access / screen pin + soft in-app kiosk. */
export function GuidedAccessGuide({
  onClose,
  allowPreferenceEdits = false,
  lockToTalkOnLaunch,
  onLockToTalkChange,
  softKioskEnabled,
  onSoftKioskChange,
  onEnableLockNow,
}: Props) {
  const [tab, setTab] = useState<Tab>('ios')
  const showEdits =
    allowPreferenceEdits &&
    Boolean(onLockToTalkChange || onSoftKioskChange || onEnableLockNow)

  return (
    <div className="adult-gate-backdrop" role="presentation" onClick={onClose}>
      <div
        className="adult-gate-modal dash-card guided-access-guide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ga-guide-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="ga-guide-title">Lock Soft Steps to Talk</h2>
        <p className="fine-print" data-testid="ga-soft-gate-note">
          The in-app math check, Grown-ups PIN, and <strong>strict lock mode</strong> are a{' '}
          <strong>hardened deterrent for curious kids</strong>, not full device security — a
          web/Capacitor app cannot fully stop leaving Soft Steps without OS support. Pair Soft Steps
          with <strong>iOS Guided Access</strong> or <strong>Android screen pinning</strong> (or MDM
          single-app mode) so Home, multitasking, and browser exits stay blocked. Soft Steps has no
          cloud accounts and cannot replace MDM.
        </p>

        <div className="toggle-row wrap" role="tablist" aria-label="Platform tips">
          {(
            [
              { id: 'ios' as const, label: 'Guided Access' },
              { id: 'screen-time' as const, label: 'Screen Time' },
              { id: 'android' as const, label: 'Android' },
              { id: 'mdm' as const, label: 'MDM / schools' },
              { id: 'soft' as const, label: 'In-app' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`chip ${tab === t.id ? 'is-active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'ios' ? (
          <ol className="ga-steps">
            <li>
              <span className="ga-step-num" aria-hidden="true">
                1
              </span>
              <div>
                <strong>Add to Home Screen (optional)</strong>
                <p>Safari → Share → Add to Home Screen so Talk opens full-screen from an icon.</p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                2
              </span>
              <div>
                <strong>Turn on Guided Access</strong>
                <p>Settings → Accessibility → Guided Access → On. Set a passcode grown-ups remember.</p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                3
              </span>
              <div>
                <strong>Open Soft Steps → Talk</strong>
                <p>Start on the AAC board, then tap the padlock to hide Grown-ups exits.</p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                4
              </span>
              <div>
                <strong>Triple-click Side (or Home) button</strong>
                <p>Tap Start. Soft Steps stays locked on screen until you triple-click and enter the Guided Access passcode → End.</p>
              </div>
            </li>
          </ol>
        ) : null}

        {tab === 'screen-time' ? (
          <ol className="ga-steps" data-testid="ga-screen-time-steps">
            <li>
              <span className="ga-step-num" aria-hidden="true">
                1
              </span>
              <div>
                <strong>Open Screen Time</strong>
                <p>
                  iPad Settings → Screen Time. Set a <strong>separate Screen Time passcode</strong>{' '}
                  that only grown-ups know.
                </p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                2
              </span>
              <div>
                <strong>Content &amp; Privacy Restrictions</strong>
                <p>Turn On. Set Passcode Changes and Account Changes to Don’t Allow.</p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                3
              </span>
              <div>
                <strong>Honest limits</strong>
                <p>
                  This can hide some erase / account options, but it does <strong>not</strong> prevent
                  every reset (recovery tools, another adult with the Screen Time passcode). Menus
                  vary by iPadOS version. Soft Steps cannot block a factory reset.
                </p>
              </div>
            </li>
          </ol>
        ) : null}

        {tab === 'mdm' ? (
          <ol className="ga-steps" data-testid="ga-mdm-steps">
            <li>
              <span className="ga-step-num" aria-hidden="true">
                1
              </span>
              <div>
                <strong>Apple schools / clinics</strong>
                <p>
                  Apple School Manager (or Business Manager) + Jamf / Intune (or similar). Use
                  Supervised mode with Single App Mode or Autonomous Single App Mode for Soft Steps,
                  and restrict erase via MDM.
                </p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                2
              </span>
              <div>
                <strong>Android Enterprise</strong>
                <p>
                  Device Owner enrollment + lock task / kiosk mode. Restrict factory reset in
                  enterprise policy. Soft Steps cannot become Device Owner by itself.
                </p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                3
              </span>
              <div>
                <strong>Soft Steps role</strong>
                <p>
                  Soft Steps has no MDM and no cloud wipe. Keep an encrypted local backup before
                  re-enrolls. Full write-up: docs/OS_PROTECTION.md in the Soft Steps repo.
                </p>
              </div>
            </li>
          </ol>
        ) : null}

        {tab === 'android' ? (
          <ol className="ga-steps">
            <li>
              <span className="ga-step-num" aria-hidden="true">
                1
              </span>
              <div>
                <strong>Install / Home Screen</strong>
                <p>Chrome → Install app, or use the Play build so Talk launches from an icon (not a browser tab).</p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                2
              </span>
              <div>
                <strong>Pin the screen</strong>
                <p>
                  Settings → Security (or Biometrics &amp; security) → App pinning / Screen pinning →
                  On. Open Soft Steps → Recent apps → pin Soft Steps.
                </p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                3
              </span>
              <div>
                <strong>Lock to Talk in-app</strong>
                <p>Tap the padlock on Talk so Home / Edit stay hidden behind the math gate.</p>
              </div>
            </li>
            <li>
              <span className="ga-step-num" aria-hidden="true">
                4
              </span>
              <div>
                <strong>To unpin</strong>
                <p>Hold Back + Overview (or follow your device’s unpin gesture) and unlock with the device PIN.</p>
              </div>
            </li>
          </ol>
        ) : null}

        {tab === 'soft' ? (
          <div className="ga-soft-kiosk">
            <ol className="ga-steps">
              <li>
                <span className="ga-step-num" aria-hidden="true">
                  1
                </span>
                <div>
                  <strong>Lock-to-Talk launch</strong>
                  <p>
                    When enabled, Soft Steps opens already locked on Talk (grown-ups unlock with the
                    math check). That math check alone is not enough — turn on Guided Access / screen
                    pin for a real device lock.
                  </p>
                </div>
              </li>
              <li>
                <span className="ga-step-num" aria-hidden="true">
                  2
                </span>
                <div>
                  <strong>Soft kiosk</strong>
                  <p>
                    While locked, Soft Steps traps casual Back, Escape, and alt-left so kids cannot
                    easily bounce into browser tabs or videos. This is not MDM — OS Guided Access /
                    screen pin is still required to block Home and multitasking.
                  </p>
                </div>
              </li>
              <li>
                <span className="ga-step-num" aria-hidden="true">
                  3
                </span>
                <div>
                  <strong>Strict lock mode</strong>
                  <p>
                    Grown-ups → Strict lock mode removes in-app exits (no Grown-ups chrome, no route
                    deep links, PIN or recovery code to leave). Best-effort OS pinning may run when
                    the platform allows it. Speak and the emergency card always work. This is still
                    not unbypassable without Guided Access / screen pin / MDM.
                  </p>
                </div>
              </li>
              <li>
                <span className="ga-step-num" aria-hidden="true">
                  4
                </span>
                <div>
                  <strong>Stim / babble dampening</strong>
                  <p>
                    Quick-Edit → Anti-distraction: Gentle or Strong softens exploratory tile volume
                    and lengthens same-tile cooldown so endless stim-taps are quieter. Speak stays
                    full room volume.
                  </p>
                </div>
              </li>
            </ol>
            {showEdits && onLockToTalkChange ? (
              <label className="check-line" data-testid="ga-lock-to-talk">
                <input
                  type="checkbox"
                  checked={Boolean(lockToTalkOnLaunch)}
                  onChange={(e) => onLockToTalkChange(e.target.checked)}
                />
                Lock to Talk whenever Soft Steps launches
              </label>
            ) : null}
            {showEdits && onSoftKioskChange ? (
              <label className="check-line" data-testid="ga-soft-kiosk">
                <input
                  type="checkbox"
                  checked={Boolean(softKioskEnabled)}
                  onChange={(e) => onSoftKioskChange(e.target.checked)}
                />
                Soft kiosk — trap Back / Escape while locked
              </label>
            ) : null}
            {showEdits && onEnableLockNow ? (
              <button
                type="button"
                className="btn btn-primary"
                data-testid="ga-lock-now"
                onClick={onEnableLockNow}
              >
                Lock Talk now
              </button>
            ) : null}
            {!showEdits ? (
              <p className="fine-print" data-testid="ga-tips-only">
                Open Edit Mode (grown-up math check) or Parent tools to change lock-to-Talk and soft
                kiosk. These tips stay available anytime.
              </p>
            ) : null}
          </div>
        ) : null}

        <button type="button" className="btn btn-primary" onClick={onClose}>
          Got it
        </button>
      </div>
    </div>
  )
}
