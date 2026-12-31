import { PinGate } from './PinGate'
import { usePlaintextExportWarning } from '../hooks/usePlaintextExportWarning'
import { useMemo, useRef, useState } from 'react'
import type { AacLibrary, AacPrefs } from '../data/aacPresets'
import type { AacUsageEvent } from '../data/aacUsage'
import { downloadBlob, generateIepProgressPdf, summarizeUsage } from '../data/aacUsage'
import { AacMotorSandbox } from './AacMotorSandbox'
import { AAC_COACHING_PROMPTS } from '../data/aacCoaching'
import {
  applyFlexibleAacImport,
  downloadDevicePackage,
  parseFlexibleAacImport,
} from '../utils/aacDevicePackage'
import {
  AAC_BOARD_IMPORT_MAX_CHARS,
  importFileExceedsCap,
} from '../utils/aacImportValidate'
import { AacDeviceHandoff } from './AacDeviceHandoff'
import { DestructiveConfirmModal } from './DestructiveConfirmModal'
import { DESTRUCTIVE_ACTIONS } from '../security/destructiveActions'
import { isFullParentSessionValid } from '../security/parentSession'
import {
  AAC_SENSORY_THEMES,
  AAC_STIM_DAMPENING,
  AAC_TALK_PATH_MODES,
} from '../data/aacPresets'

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
  onOpenQr?: () => void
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
  onOpenQr,
  onClose,
}: Props) {
  const [tab, setTab] = useState<'unlock' | 'motor' | 'reports' | 'team' | 'customize'>('reports')
  const [importMsg, setImportMsg] = useState('')
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseFlexibleAacImport>>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [importPinOpen, setImportPinOpen] = useState(false)
  const { confirmPlaintextExport, plaintextExportModal } = usePlaintextExportWarning()
  const summary30 = useMemo(() => summarizeUsage(usageLog, 30), [usageLog])

  const makePdf = (days: 30 | 90) => {
    confirmPlaintextExport('iep-pdf', () => {
      void generateIepProgressPdf({
        childLabel,
        log: usageLog,
        days,
      }).then((blob) => downloadBlob(blob, `soft-steps-aac-progress-${days}d.pdf`))
    })
  }

  const PIN_REQUIRED = 'Grown-ups PIN required before importing a board.'

  const startImport = () => {
    if (isFullParentSessionValid()) {
      fileRef.current?.click()
      return
    }
    setImportMsg('')
    setImportPinOpen(true)
  }

  const exportDevice = () => {
    downloadDevicePackage(library)
    setImportMsg('Downloaded board + progress package (JSON). Share via AirDrop / files — no cloud.')
  }

  const onPickImport = (file: File | null) => {
    if (!file) return
    if (importFileExceedsCap(file, AAC_BOARD_IMPORT_MAX_CHARS)) {
      setImportMsg('That board file is too large to import safely on this device.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseFlexibleAacImport(String(reader.result ?? ''))
      if (!parsed) {
        setImportMsg('That file is not a Soft Steps AAC package.')
        return
      }
      if (!isFullParentSessionValid()) {
        setImportMsg(PIN_REQUIRED)
        return
      }
      setPendingImport(parsed)
    }
    reader.readAsText(file)
  }

  const confirmAdminImport = () => {
    if (!pendingImport) return
    if (!isFullParentSessionValid()) {
      setPendingImport(null)
      setImportMsg(PIN_REQUIRED)
      return
    }
    const library = applyFlexibleAacImport(pendingImport)
    onImportLibrary(library)
    setImportMsg(
      pendingImport.hasProgress
        ? `Board + progress restored (${library.buttons.length} words). Stay here or Close when ready.`
        : `Board restored (${library.buttons.length} words; no progress in file).`,
    )
    setPendingImport(null)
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
            ['team', 'Copy / Share'],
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
          <AacDeviceHandoff
            onExportPackage={exportDevice}
            onImportPackage={startImport}
            onOpenQr={onOpenQr}
          />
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
          {importPinOpen ? (
            <PinGate title="PIN to import a board" onCancel={() => setImportPinOpen(false)}>
              <div className="confirm-row" data-testid="admin-import-unlocked">
                {/* A fresh tap keeps the file picker inside a user gesture. */}
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setImportPinOpen(false)
                    startImport()
                  }}
                >
                  Choose file to import…
                </button>
              </div>
            </PinGate>
          ) : null}
          {importMsg ? (
            <p className="form-error" role="status" style={{ marginTop: '0.5rem' }}>
              {importMsg}
            </p>
          ) : null}
          <div className="confirm-row" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="btn btn-ghost" onClick={() => confirmPlaintextExport('admin-json', onExportBackup)}>
              Board-only JSON (no progress)
            </button>
            <button type="button" className="btn btn-secondary" onClick={onOpenVoiceBank}>
              Voice banking…
            </button>
          </div>
          <p className="fine-print">
            Board-only JSON is an unencrypted share file without progress.
          </p>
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
            Prefer Snap &amp; Add / Quick-Edit for fast session work. Editor still needs the parent
            PIN.
          </p>
          <p className="field-label">Talk path</p>
          <div className="aac-chip-row">
            {AAC_TALK_PATH_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`chip ${prefs.talkPathMode === m.id ? 'is-active' : ''}`}
                onClick={() =>
                  onChangePrefs({
                    talkPathMode: m.id,
                    gestaltBarEnabled: m.id === 'gestalt' || m.id === 'both',
                  })
                }
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="field-label">Sensory theme</p>
          <div className="aac-chip-row">
            {AAC_SENSORY_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`chip ${prefs.sensoryTheme === t.id ? 'is-active' : ''}`}
                onClick={() => onChangePrefs({ sensoryTheme: t.id })}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="field-label">Stim dampening</p>
          <div className="aac-chip-row">
            {AAC_STIM_DAMPENING.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${prefs.stimDampening === s.id ? 'is-active' : ''}`}
                onClick={() => onChangePrefs({ stimDampening: s.id })}
              >
                {s.label}
              </button>
            ))}
          </div>
          <label className="check-line">
            <input
              type="checkbox"
              checked={prefs.advocacyStripEnabled}
              onChange={(e) => onChangePrefs({ advocacyStripEnabled: e.target.checked })}
            />
            Self-advocacy strip on Talk
          </label>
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
      {plaintextExportModal}
      {pendingImport ? (
        <DestructiveConfirmModal
          spec={DESTRUCTIVE_ACTIONS['import-board']}
          confirmLabel="Import now"
          onCancel={() => {
            setPendingImport(null)
            setImportMsg('Import cancelled — board and progress were left unchanged.')
          }}
          onConfirm={confirmAdminImport}
        />
      ) : null}
    </div>
  )
}
