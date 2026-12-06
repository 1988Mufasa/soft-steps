import {
  AAC_PLACES,
  timeOfDaySuggestions,
  type AacContextSuggestion,
  type AacPlaceId,
} from '../data/aacTherapist'
import type { AacSensoryTheme } from '../data/aacPresets'

type Props = {
  activePlace: AacPlaceId | null
  partnerUtterance: string
  theme: AacSensoryTheme
  onSelectPlace: (id: AacPlaceId | null) => void
  onPartnerUtterance: (text: string) => void
  onPickSuggestion: (s: AacContextSuggestion) => void
  /** Grown-up only: edit partner utterance */
  canEditPartner: boolean
}

/**
 * Dynamic fringe suggestions — never moves fixed core tiles.
 */
export function AacContextBar({
  activePlace,
  partnerUtterance,
  theme,
  onSelectPlace,
  onPartnerUtterance,
  onPickSuggestion,
  canEditPartner,
}: Props) {
  const place = AAC_PLACES.find((p) => p.id === activePlace)
  const timed = timeOfDaySuggestions()
  const suggestions = [...(place?.suggestions ?? []), ...timed].slice(0, 10)

  return (
    <div className={`aac-context-bar theme-${theme}`} aria-label="Context vocabulary">
      <div className="aac-context-places" role="list" aria-label="Place">
        <button
          type="button"
          className={`aac-context-chip ${!activePlace ? 'is-active' : ''}`}
          onClick={() => onSelectPlace(null)}
          aria-pressed={!activePlace}
        >
          Time
        </button>
        {AAC_PLACES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="listitem"
            className={`aac-context-chip ${activePlace === p.id ? 'is-active' : ''}`}
            onClick={() => onSelectPlace(activePlace === p.id ? null : p.id)}
            aria-pressed={activePlace === p.id}
          >
            <span aria-hidden="true">{p.emoji}</span> {p.label}
          </button>
        ))}
      </div>
      <div className="aac-context-suggestions" role="list" aria-label="Suggested words">
        {suggestions.map((s) => (
          <button
            key={s.id}
            type="button"
            role="listitem"
            className="aac-context-suggest"
            onClick={() => onPickSuggestion(s)}
            aria-label={s.speak}
          >
            <span aria-hidden="true">{s.emoji}</span>
            {s.label}
          </button>
        ))}
      </div>
      {canEditPartner ? (
        <label className="aac-context-partner">
          <span>Partner said</span>
          <input
            type="text"
            value={partnerUtterance}
            maxLength={80}
            placeholder="Optional — type what you modeled"
            onChange={(e) => onPartnerUtterance(e.target.value)}
          />
        </label>
      ) : partnerUtterance.trim() ? (
        <p className="aac-context-partner-ro" aria-label="Last partner utterance">
          Partner: {partnerUtterance}
        </p>
      ) : null}
      <p className="aac-context-note">
        Suggestions stay here — Core Words never move. GPS place detection is off by default
        (Grown-ups can enable later).
      </p>
    </div>
  )
}
