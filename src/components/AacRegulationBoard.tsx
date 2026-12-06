import { REGULATION_BUTTONS, type AacContextSuggestion } from '../data/aacTherapist'

type Props = {
  onActivate: (s: AacContextSuggestion) => void
  onExit: () => void
  onOpenCalm: () => void
}

/**
 * Low-stim self-advocacy board — few essential buttons, calm colors.
 * Core motor-planning grid is hidden while this mode is on (not reordered).
 */
export function AacRegulationBoard({ onActivate, onExit, onOpenCalm }: Props) {
  return (
    <div className="aac-regulation" role="region" aria-label="Regulation mode">
      <header className="aac-regulation-head">
        <h2>Regulation</h2>
        <p>Quiet self-advocacy words. Core board is paused — not moved.</p>
        <div className="aac-regulation-actions">
          <button type="button" className="btn btn-secondary" onClick={onOpenCalm}>
            Open Calm tools
          </button>
          <button type="button" className="btn btn-primary" onClick={onExit}>
            Back to Talk board
          </button>
        </div>
      </header>
      <div className="aac-regulation-grid" role="list">
        {REGULATION_BUTTONS.map((b) => (
          <button
            key={b.id}
            type="button"
            className="aac-regulation-tile"
            role="listitem"
            onClick={() => onActivate(b)}
            aria-label={b.speak}
          >
            <span className="aac-regulation-emoji" aria-hidden="true">
              {b.emoji}
            </span>
            <span className="aac-regulation-label">{b.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
