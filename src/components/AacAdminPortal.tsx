import { useMemo, useState } from 'react'
import type { AacLibrary, AacPrefs } from '../data/aacPresets'
import type { AacUsageEvent } from '../data/aacUsage'
import { downloadBlob, generateIepProgressPdf, summarizeUsage } from '../data/aacUsage'
import { AacMotorSandbox } from './AacMotorSandbox'
import { AAC_COACHING_PROMPTS } from '../data/aacCoaching'

type Props = {
  library: AacLibrary
  prefs: AacPrefs
  childLabel: string
  usageLog: AacUsageEvent[]
  onChangePrefs: (patch: Partial<AacPrefs>) => void
  onExportBackup: () => void
  onOpenEditor: () => void
  onStartCoaching: (promptId: string) => void
  onClose: () => void
}

/**
 * Full Admin portal — deep customize, affirming reports, backups, unlock settings.
 * Local-only; no cloud accounts.
 */
export function AacAdminPortal({
  library: _library,
  prefs,
  childLabel,
  usageLog,
  onChangePrefs,
  onExportBackup,
  onOpenEditor,
  onStartCoaching,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'unlock' | 'motor' | 'reports' | 'team' | 'customize'>('reports')
  const summary30 = useMemo(() => summarizeUsage(usageLog, 30), [usageLog])

  const makePdf = (days: 30 | 90) => {
    void generateIepProgressPdf({
      childLabel,
      log: usageLog,
      days,
    }).then((blob) => downloadBlob(blob, `soft-steps-aac-progress-${days}d.pdf`))
  }

  return (
    <div className="aac-admin-portal" role="dialog" aria-label="Full Admin">
      <header className="aac-speech-map-head">
        <h2>Full Admin</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Grown-up portal for Soft Steps AAC. Everything stays on this device — no login, no upload.
      </p>

      <div className="aac-admin-tabs" role="tablist">
        {(
          [
            ['reports', 'Reports'],
            ['unlock', 'Gatekeeper'],
            ['motor', 'Motor'],
            ['team', 'Team sync'],
            ['customize', 'Customize'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className={`chip ${tab === id ? 'is-active' : ''}`}
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'reports' ? (
        <div className="aac-admin-pane">
          <h3>Affirming progress (not surveillance)</h3>
          <p className="fine-print">
            Partner Modeling separates adult vs child presses. Pause logging anytime from Talk /
            Quick-Edit.
          </p>
          <ul className="fine-print">
            <li>30-day child singles: {summary30.childSingles}</li>
            <li>30-day partner singles: {summary30.partnerSingles}</li>
            <li>Chunks (child / partner): {summary30.childChunks} / {summary30.partnerChunks}</li>
            <li>Scripts: {summary30.scripts}</li>
            <li>Unmet needs logged: {summary30.unmetSorted.length}</li>
          </ul>
          <label className="check-line">
            <input
              type="checkbox"
              checked={prefs.pauseDataLogging}
              onChange={(e) => onChangePrefs({ pauseDataLogging: e.target.checked })}
            />
            Pause data logging
          </label>
          <div className="confirm-row">
            <button type="button" className="btn btn-secondary" onClick={() => makePdf(30)}>
              IEP PDF · 30 day
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => makePdf(90)}>
              IEP PDF · 90 day
            </button>
          </div>
        </div>
      ) : null}

      {tab === 'unlock' ? (
        <div className="aac-admin-pane">
          <h3>Kid-safe gatekeeper</h3>
          <p className="fine-print">
            Bright kids should not bypass easily. Combine corner hold + hard challenge when needed.
          </p>
          <label className="field-label">
            Unlock hold (seconds)
            <select
              value={prefs.unlockHoldMs}
              onChange={(e) =>
                onChangePrefs({
                  unlockHoldMs: Number(e.target.value) as AacPrefs['unlockHoldMs'],
                })
              }
            >
              <option value={3000}>3 s</option>
              <option value={5000}>5 s</option>
              <option value={8000}>8 s</option>
            </select>
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={prefs.unlockRequireCorners}
              onChange={(e) => onChangePrefs({ unlockRequireCorners: e.target.checked })}
            />
            Require holding two opposite corners
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={prefs.unlockRequireChallenge}
              onChange={(e) => onChangePrefs({ unlockRequireChallenge: e.target.checked })}
            />
            Require math / spelled-number challenge
          </label>
          <label className="field-label">
            Challenge difficulty
            <select
              value={prefs.unlockChallengeDifficulty}
              onChange={(e) =>
                onChangePrefs({
                  unlockChallengeDifficulty: e.target
                    .value as AacPrefs['unlockChallengeDifficulty'],
                })
              }
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard (recommended for bright kids)</option>
            </select>
          </label>
        </div>
      ) : null}

      {tab === 'motor' ? (
        <div className="aac-admin-pane">
          <AacMotorSandbox prefs={prefs} onChange={onChangePrefs} />
        </div>
      ) : null}

      {tab === 'team' ? (
        <div className="aac-admin-pane">
          <h3>Team sync &amp; coaching</h3>
          <label className="check-line">
            <input
              type="checkbox"
              checked={prefs.includeAudioInQr}
              onChange={(e) => onChangePrefs({ includeAudioInQr: e.target.checked })}
            />
            Include short audio in QR when it still fits (else multi-QR / strip audio)
          </label>
          <p className="fine-print">
            Photos still stay on-device. Large audio → multi-QR or JSON backup. No cloud.
          </p>
          <h4>Weekly coaching prompts</h4>
          <div className="aac-chip-row">
            {AAC_COACHING_PROMPTS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                onClick={() => onStartCoaching(p.id)}
              >
                {p.emoji} {p.title} ({p.minutes}m)
              </button>
            ))}
          </div>
          <div className="confirm-row" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onExportBackup}>
              Download board backup JSON
            </button>
          </div>
        </div>
      ) : null}

      {tab === 'customize' ? (
        <div className="aac-admin-pane">
          <h3>Deep customize</h3>
          <p className="fine-print">
            Opens the full AAC editor (PIN session). Prefer Snap &amp; Add / Quick-Edit for fast
            session work.
          </p>
          <label className="field-label">
            Hidden tile style
            <select
              value={prefs.maskedSlotStyle}
              onChange={(e) =>
                onChangePrefs({
                  maskedSlotStyle: e.target.value as AacPrefs['maskedSlotStyle'],
                })
              }
            >
              <option value="ghost">Ghost</option>
              <option value="blank">Blank</option>
            </select>
          </label>
          <button type="button" className="btn btn-primary" onClick={onOpenEditor}>
            Open full AAC editor
          </button>
        </div>
      ) : null}
    </div>
  )
}
