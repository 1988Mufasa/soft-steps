import { useMemo, useState } from 'react'
import type { AacButton } from '../data/aacPresets'
import { resolveAacLabel, type AacBoardLang } from '../data/aacI18n'

type Props = {
  /** Collapsed by default so first viewport stays calm */
  open: boolean
  onToggle: () => void
  searchText: string
  onSearchText: (q: string) => void
  results: AacButton[]
  recentWords: AacButton[]
  boardLang: AacBoardLang
  onPick: (btn: AacButton) => void
  /** When Find has no visible hit but a masked / age-hidden word matches */
  hiddenMatchHint?: string | null
}

/**
 * Thin Find / recent-words strip — adds to the sentence without leaving Core or rearranging slots.
 */
export function AacFindStrip({
  open,
  onToggle,
  searchText,
  onSearchText,
  results,
  recentWords,
  boardLang,
  onPick,
  hiddenMatchHint = null,
}: Props) {
  const [showAllRecent, setShowAllRecent] = useState(false)
  const recentShown = useMemo(
    () => (showAllRecent ? recentWords : recentWords.slice(0, 8)),
    [recentWords, showAllRecent],
  )
  const q = searchText.trim()
  const showResults = q.length > 0

  if (!open) {
    return (
      <div className="aac-find-strip is-collapsed" role="group" aria-label="Find words">
        <button type="button" className="aac-find-toggle" onClick={onToggle}>
          ⋯ Find / recent
        </button>
      </div>
    )
  }

  return (
    <div className="aac-find-strip" role="region" aria-label="Find and recent words">
      <div className="aac-find-strip-row">
        <input
          className="aac-find-input"
          type="search"
          value={searchText}
          onChange={(e) => onSearchText(e.target.value)}
          placeholder="Find a word…"
          aria-label="Find a word — adds to sentence, core stays put"
          autoFocus
        />
        <button type="button" className="btn btn-ghost aac-find-close" onClick={onToggle}>
          Hide
        </button>
      </div>
      {showResults ? (
        <div className="aac-find-chips" role="list" aria-label="Search results">
          {results.length ? (
            results.slice(0, 12).map((btn) => {
              const loc = resolveAacLabel(btn, boardLang)
              return (
                <button
                  key={btn.id}
                  type="button"
                  className="chip aac-find-chip"
                  role="listitem"
                  onClick={() => onPick(btn)}
                >
                  {btn.emoji ? `${btn.emoji} ` : ''}
                  {loc.label}
                </button>
              )
            })
          ) : (
            <span className="fine-print">
              {hiddenMatchHint || 'No match — try another spelling.'}
            </span>
          )}
        </div>
      ) : (
        <div className="aac-find-chips" role="list" aria-label="Recent words">
          {recentShown.length ? (
            <>
              {recentShown.map((btn) => {
                const loc = resolveAacLabel(btn, boardLang)
                return (
                  <button
                    key={`r-${btn.id}`}
                    type="button"
                    className="chip aac-find-chip"
                    role="listitem"
                    onClick={() => onPick(btn)}
                  >
                    {btn.emoji ? `${btn.emoji} ` : ''}
                    {loc.label}
                  </button>
                )
              })}
              {recentWords.length > 8 ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowAllRecent((v) => !v)}
                >
                  {showAllRecent ? 'Less' : 'More'}
                </button>
              ) : null}
            </>
          ) : (
            <span className="fine-print">Recent words appear here after taps. Core slots stay fixed.</span>
          )}
        </div>
      )}
    </div>
  )
}
