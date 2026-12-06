import type { AacPrefs } from '../data/aacPresets'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
  onClose: () => void
}

/**
 * Motor / access settings. Eye-gaze hardware is not available — documented stub only.
 */
export function AacAccessPanel({ prefs, onChange, onClose }: Props) {
  return (
    <div className="aac-access-panel" role="dialog" aria-label="Access settings">
      <header className="aac-speech-map-head">
        <h2>Access</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Soft Steps has no eye-tracker. Self-calibrating eye-gaze needs dedicated hardware later.
        Use dwell, larger targets, and repeat delay for motor access today.
      </p>

      <label className="field-label">
        Dwell time (hover/hold to activate)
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

      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.largeButtons}
          onChange={(e) => onChange({ largeButtons: e.target.checked })}
        />
        Larger hit targets
      </label>

      <label className="field-label">
        Tremor-friendly repeat delay (same tile)
        <select
          value={prefs.repeatCooldownMs}
          onChange={(e) =>
            onChange({ repeatCooldownMs: Number(e.target.value) as AacPrefs['repeatCooldownMs'] })
          }
        >
          <option value={0}>Off</option>
          <option value={1000}>1 s</option>
          <option value={1500}>1.5 s</option>
          <option value={2000}>2 s</option>
          <option value={3000}>3 s</option>
        </select>
      </label>

      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.scanningEnabled}
          onChange={(e) => onChange({ scanningEnabled: e.target.checked })}
        />
        Switch scanning
      </label>

      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.gpsContextEnabled}
          onChange={(e) => onChange({ gpsContextEnabled: e.target.checked })}
        />
        GPS place detection (on-device only — matches saved favorite places; never uploaded)
      </label>
      <p className="fine-print">
        Grown-ups enable GPS from the Context bar (parental gate). Save “here as Home/School/…”
        after enabling so Soft Steps can auto-suggest when you are nearby. No accounts, no cloud.
      </p>

      <p className="aac-setup-hint" role="note">
        Eye-gaze calibration UI is reserved for a future hardware-capable build. Nothing here
        simulates gaze tracking.
      </p>
    </div>
  )
}
