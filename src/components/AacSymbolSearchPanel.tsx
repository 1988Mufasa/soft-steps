import { useEffect, useMemo, useState } from 'react'
import {
  loadMulberryIndex,
  mulberryUrl,
  searchMulberrySymbols,
  type MulberrySymbolMeta,
} from '../data/mulberrySymbols'

type Props = {
  onAddFringe: (symbol: MulberrySymbolMeta) => void
  onClose: () => void
}

/**
 * Offline Mulberry search — add to fringe without rearranging core slots.
 */
export function AacSymbolSearchPanel({ onAddFringe, onClose }: Props) {
  const [query, setQuery] = useState('')
  const [symbols, setSymbols] = useState<MulberrySymbolMeta[]>([])
  const [ready, setReady] = useState(false)
  const [added, setAdded] = useState<string | null>(null)

  useEffect(() => {
    void loadMulberryIndex().then((idx) => {
      if (!idx) return
      setSymbols(idx.symbols)
      setReady(true)
    })
  }, [])

  const results = useMemo(() => {
    if (!ready) return []
    const fakeIndex = {
      source: '',
      version: '',
      license: '',
      attribution: '',
      count: symbols.length,
      symbols,
    }
    return searchMulberrySymbols(fakeIndex, query, 48)
  }, [query, ready, symbols])

  return (
    <div className="aac-overlay-scrim" role="presentation" onClick={onClose}>
      <div
        className="aac-symbol-search dash-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="symbol-search-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="aac-speech-map-head">
          <h2 id="symbol-search-title">Offline symbol search</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </header>
        <p className="fine-print">
          Find Mulberry by meaning, tags, or text — adds a fringe word only. Core 4×4 stays put.
          Works offline after symbols load.
        </p>
        <input
          className="field"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search: water, school, hug…"
          aria-label="Search Mulberry symbols offline"
          autoFocus
        />
        {!ready ? <p className="fine-print">Loading symbol index…</p> : null}
        {added ? <p className="fine-print">Added “{added}” to Family / fringe words.</p> : null}
        <div className="aac-mulberry-grid" role="list">
          {results.map((s) => (
            <button
              key={s.file}
              type="button"
              className="aac-mulberry-item"
              role="listitem"
              onClick={() => {
                onAddFringe(s)
                setAdded(s.label)
              }}
              title={`Add ${s.label} to fringe`}
            >
              <img src={mulberryUrl(s.file)} alt="" loading="lazy" />
              <span>{s.label}</span>
            </button>
          ))}
        </div>
        {ready && query.trim() && !results.length ? (
          <p className="empty-note">No symbols match — try another word or tag.</p>
        ) : null}
      </div>
    </div>
  )
}
