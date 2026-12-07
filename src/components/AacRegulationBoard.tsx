import { REGULATION_BUTTONS, type AacContextSuggestion } from '../data/aacTherapist'

type Props = {
  onActivate: (s: AacContextSuggestion) => void
  onExit: () => void
  onOpenCalm: () => void
}

/**
 * Low-stim self-advocacy board — dim colors, decluttered, 4–6 high-contrast buttons.
 * Core motor-planning grid is hidden while this mode is on (not reordered).
 */
export function AacRegulationBoard({ onActivate, onExit, onOpenCalm }: Props) {
  return (
    <div className="aac-regulation is-dim" role="region" aria-label="Regulation mode">
      <header className="aac-regulation-head">
        <p className="aac-regulation-kicker">Quiet corner</p>
        <h2>Regulation</h2>
        <p>
          High-contrast self-advocacy only. Core board is paused — slots stay exactly where they
          were.
        </p>
        <div className="aac-regulation-actions">
          <button type="button" className="btn btn-secondary" onClick={onOpenCalm}>
            Stay in quiet mode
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
