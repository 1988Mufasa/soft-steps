/**
 * Symbols / Keyboard / Mix switcher for dual-mode Talk.
 * User-reachable without caregiver settings. Does not expose the math gate.
 */

import {
  talkSurfaceLabel,
  type AacTalkSurface,
} from '../data/aacOnboardingPresets'

const SURFACES: AacTalkSurface[] = ['symbols', 'keyboard', 'mixed']

type Props = {
  value: AacTalkSurface
  onChange: (next: AacTalkSurface) => void
  /** Compact row under the sentence strip */
  className?: string
}

export function AacTalkSurfaceSwitch({ value, onChange, className = '' }: Props) {
  return (
    <div
      className={`aac-surface-switch ${className}`.trim()}
      role="group"
      aria-label="Communication mode"
      data-testid="aac-surface-switch"
    >
      {SURFACES.map((s) => (
        <button
          key={s}
          type="button"
          className={`aac-surface-chip ${value === s ? 'is-active' : ''}`}
          aria-pressed={value === s}
          data-testid={`aac-surface-${s}`}
          onClick={() => onChange(s)}
        >
          {talkSurfaceLabel(s)}
        </button>
      ))}
    </div>
  )
}
