import type { AacGestalt, AacProsodyMood } from '../data/aacTherapist'
import { PROSODY_MOODS } from '../data/aacTherapist'
import type { AacSensoryTheme } from '../data/aacPresets'

type Props = {
  gestalts: AacGestalt[]
  prosodyMood: AacProsodyMood
  theme: AacSensoryTheme
  canEdit: boolean
  onSpeakGestalt: (g: AacGestalt) => void
  onAddToStrip: (g: AacGestalt) => void
  onSaveStripAsGestalt: () => void
  onDelete: (id: string) => void
  onProsody: (mood: AacProsodyMood) => void
  stripHasWords: boolean
}

/**
 * GLP chunk/script bar — whole phrases spoken as one unit, with prosody chips.
 * Device voices vary; pitch/rate/volume use Web Speech only.
 */
export function AacGestaltBar({
  gestalts,
  prosodyMood,
  theme,
  canEdit,
  onSpeakGestalt,
  onAddToStrip,
  onSaveStripAsGestalt,
  onDelete,
  onProsody,
  stripHasWords,
}: Props) {
  return (
    <div className={`aac-gestalt-bar theme-${theme}`} aria-label="Gestalt phrases">
      <div className="aac-prosody-row" role="group" aria-label="Voice feeling">
        <span className="aac-section-label">Voice</span>
        {PROSODY_MOODS.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`aac-prosody-chip ${prosodyMood === m.id ? 'is-active' : ''}`}
            onClick={() => onProsody(m.id)}
            aria-pressed={prosodyMood === m.id}
            title={m.blurb}
          >
            <span aria-hidden="true">{m.emoji}</span> {m.label}
          </button>
        ))}
      </div>
      <div className="aac-gestalt-row">
        <span className="aac-section-label">Chunks</span>
        {canEdit ? (
          <button
            type="button"
            className="aac-gestalt-save"
            disabled={!stripHasWords}
            onClick={onSaveStripAsGestalt}
          >
            Save strip as chunk
          </button>
        ) : null}
        <div className="aac-gestalt-list" role="list">
          {gestalts.length === 0 ? (
            <span className="aac-sentence-placeholder">Save whole phrases here for gestalt speakers</span>
          ) : (
            gestalts.map((g) => (
              <div key={g.id} className="aac-gestalt-item" role="listitem">
                <button
                  type="button"
                  className="aac-gestalt-speak"
                  onClick={() => onSpeakGestalt(g)}
                  aria-label={`Speak chunk: ${g.speak}`}
                >
                  <span aria-hidden="true">{g.emoji}</span>
                  {g.label}
                </button>
                <button
                  type="button"
                  className="aac-gestalt-add"
                  onClick={() => onAddToStrip(g)}
                  aria-label={`Add chunk to sentence: ${g.label}`}
                  title="Add to strip"
                >
                  +
                </button>
                {canEdit ? (
                  <button
                    type="button"
                    className="aac-gestalt-del"
                    onClick={() => onDelete(g.id)}
                    aria-label={`Delete chunk ${g.label}`}
                  >
                    ×
                  </button>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
      <p className="aac-context-note">
        Prosody uses on-device Web Speech (pitch/rate/volume). Exact sound depends on the device
        voice — Soft Steps does not train or upload voices.
      </p>
    </div>
  )
}
