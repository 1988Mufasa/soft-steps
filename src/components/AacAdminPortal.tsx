import { useMemo, useRef, useState } from 'react'
import type { AacLibrary, AacPrefs } from '../data/aacPresets'
import type { AacUsageEvent } from '../data/aacUsage'
import { downloadBlob, generateIepProgressPdf, summarizeUsage } from '../data/aacUsage'
import { AacMotorSandbox } from './AacMotorSandbox'
import { AAC_COACHING_PROMPTS } from '../data/aacCoaching'
import { downloadDevicePackage, parseFlexibleAacImport } from '../utils/aacDevicePackage'

type Props = {
  library: AacLibrary
  prefs: AacPrefs
  childLabel: string
  usageLog: AacUsageEvent[]
  onChangePrefs: (patch: Partial<AacPrefs>) => void
  /** Legacy board-only JSON (kept for callers) */
  onExportBackup: () => void
  onImportLibrary: (library: AacLibrary) => void
  onOpenEditor: () => void
  onOpenVoiceBank: () => void
  onStartCoaching: (promptId: string) => void
  onClose: () => void
}

/**
 * Full Admin portal — deep customize, affirming reports, backups, unlock settings.
 * Local-only; no cloud accounts.
 */
export function AacAdminPortal({
  library,
  prefs,
  childLabel,
  usageLog,
  onChangePrefs,
  onExportBackup,
  onImportLibrary,
  onOpenEditor,
  onOpenVoiceBank,
  onStartCoaching,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'unlock' | 'motor' | 'reports' | 'team' | 'customize'>('reports')
  const [importMsg, setImportMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const summary30 = useMemo(() => summarizeUsage(usageLog, 30), [usageLog])

  const makePdf = (days: 30 | 90) => {
    void generateIepProgressPdf({
      childLabel,
      log: usageLog,
      days,
    }).then((blob) => downloadBlob(blob, `soft-steps-aac-progress-${days}d.pdf`))
  }

  const exportDevice = () => {
    downloadDevicePackage(library)
    setImportMsg('Downloaded board + progress package (JSON). Share via AirDrop / files — no cloud.')
  }

  const onPickImport = (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseFlexibleAacImport(String(reader.result ?? ''))
      if (!parsed) {
        setImportMsg('That file is not a Soft Steps AAC package.')
        return
      }
      onImportLibrary(parsed.library)
      setImportMsg(
        parsed.appliedProgress
          ? 'Restored board + progress. Reloading Talk…'
          : 'Restored board library (no progress in file).',
      )
    }
    reader.readAsText(file)
  }

  return (
    <div className="aac-admin-portal" role="dialog" aria-label="Full Admin">
      <header className="aac-speech-map-head">
        <h2>Full Admin</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>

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
          <h3>Affirming data (30 days)</h3>
          <p className="fine-print">
            Partner vs child presses stay local. Pause logging anytime on Talk / Quick-Edit.
          </p>
          <p className="fine-print">
            Partner Modeling separates adult vs child presses. Pause logging anytime from Talk /
            Quick-Edit.
          </p>
          <ul className="fine-print">
            <li>30-day child singles: {summary30.childSingles}</li>
            <li>30-day partner singles: {summary30.partnerSingles}</li>
            <li>
              Chunks (child / partner): {summary30.childChunks} / {summary30.partnerChunks}
            </li>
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
          <h3>Kid-safe lock</h3>
          <label className="field-label">
            Math unlock difficulty
            <select
              value={prefs.unlockChallengeDifficulty}
              onChange={(e) =>
                onChangePrefs({
                  unlockChallengeDifficulty: e.target.value as AacPrefs['unlockChallengeDifficulty'],
                })
              }
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </label>
        </div>
      ) : null}

      {tab === 'motor' ? (
        <div className="aac-admin-pane">
          <AacMotorSandbox prefs={prefs} onChange={onChangePrefs} />
          <label className="check-line" style={{ marginTop: '0.75rem' }}>
            <input
              type="checkbox"
              checked={prefs.scanningEnabled}
              onChange={(e) => onChangePrefs({ scanningEnabled: e.target.checked })}
            />
            Switch scanning
          </label>
          <label className="field-label">
            Scan pattern
            <select
              value={prefs.scanningMode}
              onChange={(e) =>
                onChangePrefs({ scanningMode: e.target.value as AacPrefs['scanningMode'] })
              }
            >
              <option value="linear">Linear</option>
              <option value="rowcol">Row → column</option>
            </select>
          </label>
        </div>
      ) : null}

      {tab === 'team' ? (
        <div className="aac-admin-pane">
          <h3>Clinic ↔ home backup</h3>
          <p className="fine-print">
            One-tap JSON export includes the AAC board, voice-bank clips, and local progress.
            Import on another device offline. No accounts, no upload.
          </p>
          <div className="confirm-row" style={{ marginTop: '0.5rem' }}>
            <button type="button" className="btn btn-primary" onClick={exportDevice}>
              Download board + progress
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => fileRef.current?.click()}
            >
              Import package…
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                onPickImport(e.target.files?.[0] ?? null)
                e.target.value = ''
              }}
            />
          </div>
          {importMsg ? <p className="fine-print" role="status">{importMsg}</p> : null}
          <div className="confirm-row" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="btn btn-ghost" onClick={onExportBackup}>
              Board-only JSON
            </button>
            <button type="button" className="btn btn-secondary" onClick={onOpenVoiceBank}>
              Voice banking…
            </button>
          </div>
          <h4>Weekly coaching prompts</h4>
          <label className="check-line">
            <input
              type="checkbox"
              checked={prefs.includeAudioInQr}
              onChange={(e) => onChangePrefs({ includeAudioInQr: e.target.checked })}
            />
            Include short audio in QR when it still fits
          </label>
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
