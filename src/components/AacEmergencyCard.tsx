/**
 * Medical / Emergency card — high-contrast phrases for crisis moments.
 * Core board stays underneath (paused, not rearranged). Offline only.
 */

import { AAC_EMERGENCY_PHRASES, type AacEmergencyPhrase } from '../data/aacMoodBoards'

type Props = {
  onSpeak: (phrase: AacEmergencyPhrase) => void
  onBackToBoard: () => void
}

export function AacEmergencyCard({ onSpeak, onBackToBoard }: Props) {
  return (
    <div
      className="aac-emergency-card"
      role="region"
      aria-label="Medical and emergency phrases"
      data-testid="aac-emergency-card"
    >
      <header className="aac-emergency-head">
        <p className="aac-emergency-kicker">Medical / Emergency</p>
        <h2>Need help now</h2>
        <p className="fine-print">
          Core 4×4 is paused underneath — slots stay put. Tap a phrase to speak. Offline only.
        </p>
      </header>
      <div className="aac-emergency-grid" role="list">
        {AAC_EMERGENCY_PHRASES.map((p) => (
          <button
            key={p.id}
            type="button"
            className="aac-emergency-tile"
            role="listitem"
            onClick={() => onSpeak(p)}
            aria-label={p.speak}
          >
            <span aria-hidden="true">{p.emoji}</span>
            <em>{p.label}</em>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-ghost aac-emergency-back"
        data-testid="aac-emergency-back"
        onClick={onBackToBoard}
      >
        Back to Talk board
      </button>
    </div>
  )
}
