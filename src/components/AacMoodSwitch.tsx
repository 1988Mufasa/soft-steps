/**
 * One-tap environment / mood switch — user-reachable, no caregiver gate.
 * Core 4×4 slots stay put; moods change fringe context + masks + emergency card.
 */

import {
  AAC_MOOD_BOARDS,
  type AacMoodBoardId,
} from '../data/aacMoodBoards'

type Props = {
  value: AacMoodBoardId | null
  onChange: (next: AacMoodBoardId | null) => void
  className?: string
}

export function AacMoodSwitch({ value, onChange, className = '' }: Props) {
  return (
    <div
      className={`aac-mood-switch ${className}`.trim()}
      role="group"
      aria-label="Environment and mood"
      data-testid="aac-mood-switch"
    >
      <button
        type="button"
        className={`aac-mood-chip ${value == null ? 'is-active' : ''}`}
        aria-pressed={value == null}
        data-testid="aac-mood-everyday"
        onClick={() => onChange(null)}
      >
        Everyday
      </button>
      {AAC_MOOD_BOARDS.map((m) => (
        <button
          key={m.id}
          type="button"
          className={`aac-mood-chip ${value === m.id ? 'is-active' : ''} is-${m.kind}`}
          aria-pressed={value === m.id}
          title={m.blurb}
          data-testid={`aac-mood-${m.id}`}
          onClick={() => onChange(m.id)}
        >
          {m.shortLabel}
        </button>
      ))}
    </div>
  )
}
