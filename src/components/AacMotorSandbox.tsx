import type { AacPrefs } from '../data/aacPresets'
import { useAacTouch } from '../hooks/useAacTouch'
import { useState } from 'react'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
}

/**
 * Live motor-access sandbox — press vs release, dwell, repeat lockout, spacing/dead-zone preview.
 * Does not rearrange core vocabulary slots.
 */
export function AacMotorSandbox({ prefs, onChange }: Props) {
  const [last, setLast] = useState('Tap a sample tile')
  const [hits, setHits] = useState(0)
  const touch = useAacTouch({
    delayMs: prefs.touchDelayMs,
    trigger: prefs.touchTrigger,
    animations: true,
    dwellMs: prefs.dwellMs,
    onActivate: () => {
      setHits((n) => n + 1)
      setLast(`Activated · ${prefs.touchTrigger} · dwell ${prefs.dwellMs}ms`)
    },
  })

  return (
    <div className="aac-motor-sandbox" aria-label="Motor access sandbox">
      <h3>Motor Access sandbox</h3>
      <p className="fine-print">
        Live preview only — vocabulary positions stay fixed. Eye-gaze needs future hardware.
      </p>

      <label className="field-label">
        Activate on
        <select
          value={prefs.touchTrigger}
          onChange={(e) =>
            onChange({ touchTrigger: e.target.value as AacPrefs['touchTrigger'] })
          }
        >
          <option value="press">Press (touch down)</option>
          <option value="release">Release / touch-exit (finger lift)</option>
        </select>
      </label>

      <label className="field-label">
        Dwell (0–2 s)
        <input
          type="range"
          min={0}
          max={2000}
          step={100}
          value={prefs.dwellMs || 0}
          onChange={(e) => {
            const v = Number(e.target.value)
            const snapped = ([0, 500, 800, 1200, 2000] as const).reduce((best, x) =>
              Math.abs(x - v) < Math.abs(best - v) ? x : best,
            )
            onChange({
              dwellMs: (snapped === 2000 ? 1200 : snapped) as AacPrefs['dwellMs'],
            })
          }}
        />
        <span className="fine-print">{prefs.dwellMs || 0} ms</span>
      </label>

      <label className="field-label">
        Same-tile repeat lockout
        <select
          value={prefs.repeatCooldownMs}
          onChange={(e) =>
            onChange({
              repeatCooldownMs: Number(e.target.value) as AacPrefs['repeatCooldownMs'],
            })
          }
        >
          <option value={0}>Off</option>
          <option value={1000}>1 s</option>
          <option value={1500}>1.5 s</option>
          <option value={2000}>2 s</option>
          <option value={3000}>3 s</option>
        </select>
      </label>

      <label className="field-label">
        Edge / palm dead zone
        <select
          value={prefs.edgeDeadZonePx}
          onChange={(e) =>
            onChange({
              edgeDeadZonePx: Number(e.target.value) as AacPrefs['edgeDeadZonePx'],
            })
          }
        >
          <option value={0}>Off</option>
          <option value={12}>12 px</option>
          <option value={24}>24 px</option>
          <option value={40}>40 px</option>
        </select>
      </label>

      <div
        className="aac-motor-preview"
        style={{ padding: prefs.edgeDeadZonePx }}
        aria-label="Spacing preview"
      >
        <button
          type="button"
          className={`aac-comm-card aac-motor-sample ${touch.className}`}
          onPointerDown={touch.onPointerDown}
          onPointerUp={touch.onPointerUp}
          onPointerCancel={touch.onPointerCancel}
          onPointerLeave={touch.onPointerLeave}
          onPointerEnter={touch.onPointerEnter}
        >
          <span className="aac-comm-emoji" aria-hidden="true">
            🖐️
          </span>
          <span className="aac-comm-label">Sample</span>
        </button>
        <p className="fine-print" role="status">
          {last} · hits {hits}
        </p>
      </div>
    </div>
  )
}
