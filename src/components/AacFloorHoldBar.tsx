import { useState } from 'react'
import {
  FLOOR_HOLD_PHRASES,
  REPAIR_MENU_LABEL,
  REPAIR_PHRASES,
  type AacBoardLang,
} from '../data/aacI18n'

type Props = {
  lang: AacBoardLang
  onSpeak: (text: string) => void
  /** Re-speak current sentence strip without clearing it */
  onListenAgain: () => void
}

/**
 * Ultra-fast floor-holding + one-tap social repair.
 * Speaks phrases without clearing the sentence strip.
 */
export function AacFloorHoldBar({ lang, onSpeak, onListenAgain }: Props) {
  const [repairOpen, setRepairOpen] = useState(false)

  return (
    <div className="aac-floor-hold" role="toolbar" aria-label="Floor hold and repair">
      {FLOOR_HOLD_PHRASES.map((p) => {
        const t = lang === 'es' ? p.es : p.en
        return (
          <button
            key={p.id}
            type="button"
            className="aac-floor-chip"
            title={t.label}
            onClick={() => onSpeak(t.speak)}
          >
            <span aria-hidden="true">{p.emoji}</span>
            <em>{t.label}</em>
          </button>
        )
      })}
      <div className="aac-repair-wrap">
        <button
          type="button"
          className={`aac-floor-chip is-repair ${repairOpen ? 'is-open' : ''}`}
          aria-expanded={repairOpen}
          onClick={() => setRepairOpen((v) => !v)}
        >
          <span aria-hidden="true">🔧</span>
          <em>{lang === 'es' ? REPAIR_MENU_LABEL.es : REPAIR_MENU_LABEL.en}</em>
        </button>
        {repairOpen ? (
          <div className="aac-repair-menu" role="menu">
            {REPAIR_PHRASES.map((p) => {
              const t = lang === 'es' ? p.es : p.en
              return (
                <button
                  key={p.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    if (p.id === 'listen-again') onListenAgain()
                    else onSpeak(t.speak)
                    setRepairOpen(false)
                  }}
                >
                  <span aria-hidden="true">{p.emoji}</span> {t.label}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>
    </div>
  )
}
