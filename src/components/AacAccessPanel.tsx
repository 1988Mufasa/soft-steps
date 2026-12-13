import { useState } from 'react'
import type { AacPrefs } from '../data/aacPresets'
import { requestPlaceDetectionPermission } from '../native/geolocation'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
  onClose: () => void
}

/**
 * Display & icons — visual / symbol / place prefs only.
 * Motor scanning, dwell, volume boost, and anti-spam cooldown live in Tuning & Access.
 * Core 4×4 slots never rearrange from anything in this panel.
 */
export function AacAccessPanel({ prefs, onChange, onClose }: Props) {
  const [gpsHint, setGpsHint] = useState('')

  const onToggleGps = (wantOn: boolean) => {
    if (!wantOn) {
      setGpsHint('')
      onChange({ gpsContextEnabled: false })
      return
    }
    void (async () => {
      const outcome = await requestPlaceDetectionPermission()
      if (outcome === 'denied' || outcome === 'unavailable') {
        setGpsHint(
          outcome === 'denied'
            ? 'Location permission denied. Soft Steps stays usable without GPS.'
            : 'Location unavailable on this device. Manual place chips still work.',
        )
        onChange({ gpsContextEnabled: false })
        return
      }
      setGpsHint('GPS place detection on — approximate location, on-device only, never uploaded.')
      onChange({ gpsContextEnabled: true })
    })()
  }

  return (
    <div className="aac-access-panel" role="dialog" aria-label="Display and icons">
      <header className="aac-speech-map-head">
        <h2>Display &amp; icons</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Visual and symbol preferences for Talk. Switch scanning, dwell, volume boost, and same-tile
        cooldown are in <strong>Tuning &amp; Access</strong> (Edit Mode). Core motor-planning slots
        never auto-rearrange when you add words, mask tiles, or update the app.
      </p>

      <h3 className="aac-access-subhead">Display (high contrast / large text)</h3>
      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.highContrast || prefs.sensoryTheme === 'high-contrast'}
          onChange={(e) =>
            onChange({
              highContrast: e.target.checked,
              sensoryTheme: e.target.checked
                ? 'high-contrast'
                : prefs.sensoryTheme === 'high-contrast'
                  ? 'calm-light'
                  : prefs.sensoryTheme,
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
          onChange={(e) => onToggleGps(e.target.checked)}
        />
        GPS place detection (on-device only — matches saved favorite places; never uploaded)
      </label>
      <p className="fine-print">
        Off by default. Soft Steps asks for approximate / when-in-use location only after a grown-up
        turns this on (or enables GPS from the Context bar behind the parental gate) — never at
        launch. Save “here as Home/School/…” so Soft Steps can auto-suggest a place label nearby.
        Coordinates stay on this device; Soft Steps never uploads them. No accounts, no cloud.
      </p>
      {gpsHint ? (
        <p className="fine-print" role="status" data-testid="access-gps-hint">
          {gpsHint}
        </p>
      ) : null}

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
