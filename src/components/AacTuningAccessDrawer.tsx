/**
 * Tuning & Access drawer — switch scanning, dwell/touch delay, volume boost,
 * anti-spam cooldown. Offline; reuses AacPrefs fields. Grown-up gated by caller.
 * Display / icons / GPS live in the separate Display & icons panel.
 */

import type { AacPrefs } from '../data/aacPresets'
import { REPEAT_COOLDOWN_OPTIONS } from '../data/aacPresets'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
  onClose: () => void
  /** Soft banner when shown as a contextual prompt */
  asPrompt?: boolean
  onDismissPrompt?: () => void
}

export function AacTuningAccessDrawer({
  prefs,
  onChange,
  onClose,
  asPrompt,
  onDismissPrompt,
}: Props) {
  return (
    <div
      className="aac-edit-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Tuning and access"
      data-testid="aac-tuning-drawer"
    >
      <header className="aac-speech-map-head">
        <h2>{asPrompt ? 'Tune touch & access?' : 'Tuning & Access'}</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      {asPrompt ? (
        <p className="fine-print">
          Soft Steps noticed a few spoken messages. Adjust scanning, dwell, volume, and repeat
          lockout anytime — nothing leaves this device.
        </p>
      ) : (
        <p className="fine-print">
          Motor and sensory tuning for Talk. Core 4×4 slots never move. Switch scanning targets the
          symbol grid (use Symbols / Mix first). High contrast, symbol set, and GPS live under
          Display &amp; icons.
        </p>
      )}

      <h3 className="aac-access-subhead">Switch scanning</h3>
      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.scanningEnabled}
          onChange={(e) => onChange({ scanningEnabled: e.target.checked })}
        />
        Switch scanning (auto-scan)
      </label>
      <label className="field-label">
        Scan pattern
        <select
          value={prefs.scanningMode}
          onChange={(e) =>
            onChange({ scanningMode: e.target.value as AacPrefs['scanningMode'] })
          }
        >
          <option value="linear">Linear</option>
          <option value="rowcol">Row → column</option>
        </select>
      </label>
      <label className="field-label">
        Scan speed
        <select
          value={prefs.scanningSpeedMs}
          onChange={(e) =>
            onChange({ scanningSpeedMs: Number(e.target.value) as AacPrefs['scanningSpeedMs'] })
          }
        >
          <option value={800}>Fast (0.8 s)</option>
          <option value={1200}>Medium (1.2 s)</option>
          <option value={1800}>Slow (1.8 s)</option>
        </select>
      </label>

      <h3 className="aac-access-subhead">Touch hold / dwell</h3>
      <label className="field-label">
        Touch activation
        <select
          value={prefs.touchTrigger}
          onChange={(e) =>
            onChange({ touchTrigger: e.target.value as AacPrefs['touchTrigger'] })
          }
        >
          <option value="press">Press</option>
          <option value="release">Touch-exit (lift)</option>
        </select>
      </label>
      <label className="field-label">
        Touch delay
        <select
          value={prefs.touchDelayMs}
          onChange={(e) =>
            onChange({ touchDelayMs: Number(e.target.value) as AacPrefs['touchDelayMs'] })
          }
        >
          <option value={0}>Off</option>
          <option value={200}>0.2 s</option>
          <option value={400}>0.4 s</option>
          <option value={600}>0.6 s</option>
        </select>
      </label>
      <label className="field-label">
        Dwell time
        <select
          value={prefs.dwellMs}
          onChange={(e) => onChange({ dwellMs: Number(e.target.value) as AacPrefs['dwellMs'] })}
        >
          <option value={0}>Off</option>
          <option value={500}>0.5 s</option>
          <option value={800}>0.8 s</option>
          <option value={1200}>1.2 s</option>
        </select>
      </label>
      <label className="field-label">
        Edge / palm dead zone
        <select
          value={prefs.edgeDeadZonePx}
          onChange={(e) =>
            onChange({ edgeDeadZonePx: Number(e.target.value) as AacPrefs['edgeDeadZonePx'] })
          }
        >
          <option value={0}>Off</option>
          <option value={12}>12 px</option>
          <option value={24}>24 px</option>
          <option value={40}>40 px</option>
        </select>
      </label>

      <h3 className="aac-access-subhead">Volume &amp; anti-spam</h3>
      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.classroomVolumeBoost}
          onChange={(e) => onChange({ classroomVolumeBoost: e.target.checked })}
        />
        Classroom volume boost (Speak stays loud)
      </label>
      <label className="field-label">
        Same-tile repeat cooldown
        <select
          value={prefs.repeatCooldownMs}
          onChange={(e) =>
            onChange({
              repeatCooldownMs: Number(e.target.value) as AacPrefs['repeatCooldownMs'],
            })
          }
        >
          {REPEAT_COOLDOWN_OPTIONS.map((o) => (
            <option key={o.ms} value={o.ms}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <p className="fine-print" data-testid="volume-boost-cooldown-note" role="note">
        Same-tile cooldown only throttles rapid symbol (and exploratory) re-taps — the sentence-strip{' '}
        <strong>Speak</strong> button and the Medical emergency card always speak immediately, even
        mid-cooldown. Volume boost forces full Speak volume and skips babble/stim volume dampening; it
        does <strong>not</strong> make a cooling-down tile re-tap speak. Other tiles stay instant. Use
        Gentle/Strong stim dampening in Quick-Edit for quieter exploratory audio and a longer lockout.
      </p>

      {asPrompt && onDismissPrompt ? (
        <div className="confirm-row">
          <button type="button" className="btn btn-ghost" onClick={onDismissPrompt}>
            Don&apos;t show again
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      ) : null}
    </div>
  )
}
