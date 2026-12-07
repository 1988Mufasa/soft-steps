import { ADVOCACY_STRIP, type AacContextSuggestion } from '../data/aacTherapist'
import type { AacSensoryTheme } from '../data/aacPresets'

type Props = {
  theme: AacSensoryTheme
  onActivate: (s: AacContextSuggestion) => void
  /** Open full Regulate board (optional) */
  onOpenRegulate?: () => void
}

/**
 * Always-visible self-advocacy / boundary strip on Talk.
 * Immediate access — not buried in folders. Core 4×4 never moves.
 */
export function AacAdvocacyStrip({ theme, onActivate, onOpenRegulate }: Props) {
  return (
    <div
      className={`aac-advocacy-strip theme-${theme}`}
      role="region"
      aria-label="Self-advocacy phrases"
    >
      <span className="aac-advocacy-kicker" aria-hidden="true">
        Say
      </span>
      <div className="aac-advocacy-row" role="list">
        {ADVOCACY_STRIP.map((s) => (
          <button
            key={s.id}
            type="button"
            className="aac-advocacy-chip"
            role="listitem"
            onClick={() => onActivate(s)}
            aria-label={s.speak}
          >
            <span aria-hidden="true">{s.emoji}</span>
            <em>{s.label}</em>
          </button>
        ))}
      </div>
      {onOpenRegulate ? (
        <button
          type="button"
          className="aac-advocacy-more"
          onClick={onOpenRegulate}
          aria-label="Open Regulate board"
          title="More quiet self-advocacy"
        >
          More
        </button>
      ) : null}
    </div>
  )
}
