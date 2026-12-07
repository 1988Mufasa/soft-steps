import type { AacMessageHistoryState } from '../data/aacMessageHistory'

type Props = {
  history: AacMessageHistoryState
  onPause: (paused: boolean) => void
  onClear: () => void
  onRespeak: (text: string) => void
  onClose: () => void
}

/** Partner-facing last utterances — local, profile-keyed, no upload. */
export function AacMessageHistoryPanel({
  history,
  onPause,
  onClear,
  onRespeak,
  onClose,
}: Props) {
  return (
    <div className="aac-message-history" role="dialog" aria-label="Message history">
      <header className="aac-speech-map-head">
        <h2>Message history</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Last spoken sentences for partners on this child profile. Stored only on this device — Soft
        Steps never uploads.
      </p>
      <label className="check-line">
        <input
          type="checkbox"
          checked={history.paused}
          onChange={(e) => onPause(e.target.checked)}
        />
        Pause message logging
      </label>
      <div className="confirm-row" style={{ marginTop: '0.5rem' }}>
        <button type="button" className="btn btn-secondary" onClick={onClear} disabled={!history.entries.length}>
          Clear history
        </button>
      </div>
      <ul className="aac-message-history-list">
        {history.entries.map((e) => (
          <li key={e.id}>
            <time dateTime={new Date(e.at).toISOString()}>
              {new Date(e.at).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </time>
            <p>{e.text}</p>
            <button type="button" className="btn btn-ghost" onClick={() => onRespeak(e.text)}>
              Speak again
            </button>
          </li>
        ))}
      </ul>
      {!history.entries.length ? (
        <p className="empty-note">No utterances yet. Press Speak on the sentence strip to log one.</p>
      ) : null}
    </div>
  )
}
