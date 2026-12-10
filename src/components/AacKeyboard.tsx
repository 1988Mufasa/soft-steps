/**
 * Offline QWERTY keyboard for Adult Literate / dual-mode Talk.
 * Predictive suggestions are local only. Does not rearrange the 4×4 core.
 */

import { useMemo, useState } from 'react'
import {
  applyPrediction,
  buildPredictiveLexicon,
  predictText,
} from '../data/aacPredictiveText'
import {
  AAC_QUICK_PHRASE_BANKS,
  normalizeQuickPhraseBankId,
  type AacQuickPhrase,
  type AacQuickPhraseBankId,
} from '../data/aacQuickPhraseBanks'

const ROW1 = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']
const ROW2 = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l']
const ROW3 = ['z', 'x', 'c', 'v', 'b', 'n', 'm']

type Props = {
  lexiconWords?: string[]
  showPhraseBanks?: boolean
  activeBankId?: AacQuickPhraseBankId
  onActiveBankChange?: (id: AacQuickPhraseBankId) => void
  onCommitWord: (word: string) => void
  onCommitPhrase: (phrase: AacQuickPhrase) => void
  onSpeakBuffer?: (text: string) => void
  className?: string
}

export function AacKeyboard({
  lexiconWords = [],
  showPhraseBanks = true,
  activeBankId = 'social',
  onActiveBankChange,
  onCommitWord,
  onCommitPhrase,
  onSpeakBuffer,
  className = '',
}: Props) {
  const [buffer, setBuffer] = useState('')
  const [shifted, setShifted] = useState(true)
  const bankId = normalizeQuickPhraseBankId(activeBankId)
  const bank = AAC_QUICK_PHRASE_BANKS.find((b) => b.id === bankId) ?? AAC_QUICK_PHRASE_BANKS[0]

  const lexicon = useMemo(
    () => buildPredictiveLexicon(lexiconWords),
    [lexiconWords],
  )
  const suggestions = useMemo(() => predictText(buffer, lexicon, 5), [buffer, lexicon])

  const pushChar = (ch: string) => {
    setBuffer((b) => b + ch)
    setShifted(false)
  }

  const pushSpace = () => {
    const trimmed = buffer.trimEnd()
    if (!trimmed) {
      setBuffer((b) => (b.endsWith(' ') ? b : `${b} `))
      return
    }
    const parts = trimmed.split(/\s+/)
    const last = parts[parts.length - 1]
    if (last) onCommitWord(last)
    setBuffer('')
    setShifted(true)
  }

  const backspace = () => {
    setBuffer((b) => b.slice(0, -1))
  }

  const commitBuffer = () => {
    const words = buffer.trim().split(/\s+/).filter(Boolean)
    for (const w of words) onCommitWord(w)
    setBuffer('')
    setShifted(true)
  }

  const applySuggestion = (s: string) => {
    setBuffer(applyPrediction(buffer, s))
    setShifted(false)
  }

  const renderKey = (letter: string) => {
    const label = shifted ? letter.toUpperCase() : letter
    return (
      <button
        key={letter}
        type="button"
        className="aac-kb-key"
        onClick={() => pushChar(shifted ? letter.toUpperCase() : letter)}
        aria-label={label}
      >
        {label}
      </button>
    )
  }

  return (
    <div className={`aac-keyboard ${className}`.trim()} data-testid="aac-keyboard" role="group" aria-label="Keyboard">
      {showPhraseBanks ? (
        <div className="aac-kb-banks" role="tablist" aria-label="Quick phrase banks">
          {AAC_QUICK_PHRASE_BANKS.map((b) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={b.id === bankId}
              className={`chip ${b.id === bankId ? 'is-active' : ''}`}
              onClick={() => onActiveBankChange?.(b.id)}
            >
              {b.label}
            </button>
          ))}
        </div>
      ) : null}

      {showPhraseBanks ? (
        <div className="aac-kb-phrases" role="list" aria-label={`${bank.label} phrases`}>
          {bank.phrases.map((p) => (
            <button
              key={p.id}
              type="button"
              className="aac-kb-phrase"
              role="listitem"
              onClick={() => onCommitPhrase(p)}
            >
              {p.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="aac-kb-buffer" aria-live="polite">
        <span className="aac-kb-buffer-text">{buffer || ' '}</span>
        {!buffer ? (
          <span className="aac-kb-buffer-placeholder">Type a word…</span>
        ) : null}
      </div>

      <div className="aac-kb-suggestions" role="list" aria-label="Predictions">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            className="aac-kb-suggestion"
            role="listitem"
            onClick={() => applySuggestion(s)}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="aac-kb-rows">
        <div className="aac-kb-row">{ROW1.map(renderKey)}</div>
        <div className="aac-kb-row is-offset">{ROW2.map(renderKey)}</div>
        <div className="aac-kb-row">
          <button
            type="button"
            className={`aac-kb-key is-mod ${shifted ? 'is-active' : ''}`}
            onClick={() => setShifted((v) => !v)}
            aria-pressed={shifted}
            aria-label="Shift"
          >
            ⇧
          </button>
          {ROW3.map(renderKey)}
          <button
            type="button"
            className="aac-kb-key is-mod"
            onClick={backspace}
            aria-label="Backspace"
          >
            ⌫
          </button>
        </div>
        <div className="aac-kb-row is-bottom">
          <button
            type="button"
            className="aac-kb-key is-mod"
            onClick={() => pushChar("'")}
            aria-label="Apostrophe"
          >
            '
          </button>
          <button
            type="button"
            className="aac-kb-key is-mod"
            onClick={() => pushChar('?')}
            aria-label="Question mark"
          >
            ?
          </button>
          <button
            type="button"
            className="aac-kb-key is-space"
            onClick={pushSpace}
            aria-label="Space — add word to strip"
          >
            space
          </button>
          <button
            type="button"
            className="aac-kb-key is-mod is-primary"
            onClick={commitBuffer}
            disabled={!buffer.trim()}
            aria-label="Add typed words to sentence strip"
          >
            Add
          </button>
          {onSpeakBuffer ? (
            <button
              type="button"
              className="aac-kb-key is-mod"
              onClick={() => {
                const text = buffer.trim()
                if (text) onSpeakBuffer(text)
              }}
              disabled={!buffer.trim()}
              aria-label="Speak typed text"
            >
              Speak
            </button>
          ) : null}
        </div>
      </div>
      <p className="fine-print aac-kb-note">
        Offline predictions only. Symbol grid stays available via Symbols / Mix — core 4×4 never moves.
      </p>
    </div>
  )
}
