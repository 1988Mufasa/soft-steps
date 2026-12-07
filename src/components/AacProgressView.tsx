import {
  encouragementLine,
  masteredPhraseList,
  masteredWordList,
  type AacProgressState,
} from '../data/aacProgress'
import { ageBandLabel } from '../data/aacLevels'

type Props = {
  progress: AacProgressState
  childName?: string
  onClose: () => void
}

/** Simple encouraging progress panel for the child — local data only. */
export function AacProgressView({ progress, childName, onClose }: Props) {
  const words = masteredWordList(progress).slice(0, 8)
  const phrases = masteredPhraseList(progress).slice(0, 5)
  const line = encouragementLine(progress)
  const name = (childName || 'You').trim() || 'You'

  return (
    <div className="aac-progress-overlay" role="dialog" aria-label="My progress">
      <div className="aac-progress-card">
        <header className="aac-progress-head">
          <h2>{name}’s stars</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close">
            Close
          </button>
        </header>
        <p className="aac-progress-cheer">{line}</p>
        <ul className="aac-progress-stats" aria-label="Progress stats">
          <li>
            <strong>{progress.streakDays}</strong>
            <span>day streak</span>
          </li>
          <li>
            <strong>{words.length}</strong>
            <span>words growing</span>
          </li>
          <li>
            <strong>{phrases.length}</strong>
            <span>phrases</span>
          </li>
          <li>
            <strong>{ageBandLabel(progress.level)}</strong>
            <span>level</span>
          </li>
        </ul>
        {words.length ? (
          <div className="aac-progress-block">
            <h3>Words you’re using</h3>
            <div className="aac-progress-chips">
              {words.map((w) => (
                <span key={w.id} className="chip is-active">
                  {w.label}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="fine-print">Tap words on Talk — Soft Steps cheers you on as you practice.</p>
        )}
        {phrases.length ? (
          <div className="aac-progress-block">
            <h3>Phrases you spoke</h3>
            <ul className="aac-progress-phrases">
              {phrases.map((p) => (
                <li key={p.id}>{p.label}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="fine-print aac-progress-privacy">
          Progress stays on this device only. Soft Steps does not upload it.
        </p>
      </div>
    </div>
  )
}
