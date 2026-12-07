import type { AacPartnerModelEntry } from '../data/aacPartnerModelLog'
import { PARTNER_MODEL_LOG_MAX } from '../data/aacPartnerModelLog'

type Props = {
  entries: AacPartnerModelEntry[]
  onReplay: (entry: AacPartnerModelEntry) => void
  onClear: () => void
  onClose: () => void
}

/** Local coaching replay of the last few partner models. */
export function AacPartnerModelReplay({ entries, onReplay, onClear, onClose }: Props) {
  return (
    <div className="aac-overlay-scrim" role="presentation" onClick={onClose}>
      <div
        className="aac-partner-replay dash-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="partner-replay-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="aac-speech-map-head">
          <h2 id="partner-replay-title">Partner model replay</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </header>
        <p className="fine-print">
          Last {PARTNER_MODEL_LOG_MAX} adult models on this device (coaching). Nothing is uploaded.
        </p>
        {entries.length ? (
          <ul className="aac-partner-replay-list">
            {entries.map((e) => (
              <li key={e.id}>
                <div>
                  <strong>{e.labels.join(' · ')}</strong>
                  <p className="fine-print">
                    {new Date(e.at).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => onReplay(e)}>
                  Play
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-note">
            No partner models yet. Turn on Model or Partner Mode, tap a path, then Speak — Soft Steps
            keeps the last few here for replay.
          </p>
        )}
        <div className="toggle-row wrap" style={{ marginTop: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!entries.length}
            onClick={onClear}
          >
            Clear log
          </button>
        </div>
      </div>
    </div>
  )
}
