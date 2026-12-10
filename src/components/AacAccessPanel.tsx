import type { AacPrefs } from '../data/aacPresets'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
  onClose: () => void
}

/**
 * Motor / access + age-growth settings.
 * Eye-gaze / head-tracking hardware is not available — documented honestly.
 * Core 4×4 slots never rearrange from anything in this panel.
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
        Soft Steps supports standard touch plus system-level accessibility hooks that work in a
        browser / Capacitor shell. Core motor-planning slots never auto-rearrange when you add
        words, mask tiles, or update the app.
      </p>

      <h3 className="aac-access-subhead">Display (high contrast / large text)</h3>
      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.highContrast || prefs.sensoryTheme === 'high-contrast'}
          onChange={(e) =>
            onChange({
              highContrast: e.target.checked,
              sensoryTheme: e.target.checked ? 'high-contrast' : prefs.sensoryTheme === 'high-contrast' ? 'calm-light' : prefs.sensoryTheme,
            })
          }
        />
        High-contrast board theme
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
        Symbol ↔ Text (large text leans right)
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(prefs.symbolTextBalance * 100)}
          onChange={(e) => onChange({ symbolTextBalance: Number(e.target.value) / 100 })}
        />
      </label>
      <p className="fine-print">
        Also use the device’s system Large Text / Bold Text / Increase Contrast where available —
        Soft Steps does not override OS font scaling.
      </p>

      <label className="field-label">
        Touch activation
        <select
          value={prefs.touchTrigger}
          onChange={(e) =>
            onChange({ touchTrigger: e.target.value as AacPrefs['touchTrigger'] })
          }
        >
          <option value="press">Press (activate on touch down)</option>
          <option value="release">Touch-exit (activate on finger lift)</option>
        </select>
      </label>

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

      <label className="field-label">
        Edge / palm dead zone (keyguard-like)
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
      <p className="fine-print">
        Adds padding around the board so palm rests near the bezel are less likely to fire tiles.
      </p>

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

      <h3 className="aac-access-subhead">Single-switch / auto-scan</h3>
      <p className="fine-print">
        Turn on Switch scanning, then leave auto-highlight running. One switch (or Space / Enter /
        on-screen Select) activates the highlighted tile. Optional row→column mode: first Select
        locks a row, second Select picks the word. Press <kbd>P</kbd> to pause, Esc to reset row
        scan. Layout never changes. Scanning targets the symbol grid — switch to Symbols or Mix
        before scanning; the QWERTY keyboard surface is touch/typed, not switch-scanned.
      </p>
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
          <option value="linear">Linear (one tile at a time)</option>
          <option value="rowcol">Row → column (faster on 4×4)</option>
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

      <h3 className="aac-access-subhead">Icons</h3>
      <label className="field-label">
        Symbol set
        <select
          value={prefs.displayMode}
          onChange={(e) =>
            onChange({ displayMode: e.target.value as AacPrefs['displayMode'] })
          }
        >
          <option value="auto">Auto (photo → Mulberry → emoji)</option>
          <option value="mulberry">Mature preference (Mulberry symbols)</option>
          <option value="emoji">Emoji</option>
          <option value="photo">Photos when available</option>
          <option value="sign">Sign photos when available</option>
        </select>
      </label>

      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.peerPacksEnabled}
          onChange={(e) => onChange({ peerPacksEnabled: e.target.checked })}
        />
        Peer-friendly social packs (playground / gaming / reactions)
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

      <h3 className="aac-access-subhead">Head tracking / eye-gaze (platform limits)</h3>
      <p className="fine-print" data-testid="access-head-tracking-limits" role="note">
        Soft Steps does <strong>not</strong> include camera head-tracking or eye-gaze calibration.
        Dedicated AAC head pointers / eye-gaze hardware that appear as a mouse or switch to the OS
        will still work through standard touch/pointer and switch-scanning paths. We will not fake
        a webcam head-tracker in software — accuracy and privacy are too poor for communication.
        Use iOS Switch Control / AssistiveTouch / Voice Control or Android Switch Access when the
        device supports them; Soft Steps stays compatible as a regular focusable web view.
      </p>

      <p className="aac-setup-hint" role="note">
        Video on gestalt buttons needs a device camera/mic permission; some browsers only allow
        short WebM clips stored locally. Voice bank recordings stay on-device and ride along in
        encrypted backup — see Voice banking consent before recording someone else’s voice.
      </p>
    </div>
  )
}
