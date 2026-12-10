import { useState } from 'react'
import { AAC_LEVELS, applyAgeLevelToLibrary, type AacLevelId } from '../../data/aacLevels'
import { normalizeAgeBand } from '../../data/ageBands'
import {
  loadAacProgress,
  saveAacProgress,
  setAacProgressLevel,
} from '../../data/aacProgress'
import { useApp } from '../../store/AppContext'

type Props = {
  onDone?: () => void
  /** Compact card inside the editor vs full-page gate */
  embedded?: boolean
}

/**
 * Parent / SLP / educator AAC setup — age bands 3–13.
 * Levels mask / size / voice only — core slots never move.
 */
export function AacSetup({ onDone, embedded }: Props) {
  const { settings, updateSettings } = useApp()
  const [levelId, setLevelId] = useState<AacLevelId>(
    normalizeAgeBand(settings.ageBand || settings.aacLibrary.prefs.ageRange),
  )
  const meta = AAC_LEVELS.find((l) => l.id === levelId) ?? AAC_LEVELS[1]

  const apply = () => {
    const next = applyAgeLevelToLibrary(settings.aacLibrary, levelId)
    updateSettings({ ageBand: levelId, aacLibrary: next })
    const prog = setAacProgressLevel(
      loadAacProgress(settings.activeProfileId, levelId),
      levelId,
    )
    saveAacProgress(prog)
    onDone?.()
  }

  return (
    <article className={`dash-card aac-setup ${embedded ? 'is-embedded' : 'is-gate'}`}>
      <h2>{embedded ? 'Change age level' : 'Set up Talk AAC'}</h2>
      <p className="prompt">
        Parents, speech therapists, and educators: pick the age band that fits your learner.
        Younger levels <strong>hide</strong> some tiles (they stay in place — tap Age level later to
        bring them back) and use larger symbols. Older levels open more words and peer packs. The
        fixed 4×4 core never rearranges.
      </p>

      <p className="fine-print">Age band</p>
      <div className="toggle-row wrap">
        {AAC_LEVELS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`chip ${levelId === s.id ? 'is-active' : ''}`}
            onClick={() => setLevelId(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="aac-setup-rec">
        <h3>
          {meta.label} · {meta.stage} stage
        </h3>
        <p>{meta.blurb}</p>
        <p className="fine-print">
          Voice: {meta.voiceAgeBand} · peer packs {meta.peerPacksEnabled ? 'on' : 'off'} · mask{' '}
          {meta.maskPreset}
        </p>
      </div>

      <p className="fine-print" role="status">
        Saving <strong>{meta.label}</strong> may hide tiles that are not in this starter set. Change
        anytime in Grown-ups → Age level, or unmask in Quick-Edit.
      </p>
      <div className="confirm-row">
        <button type="button" className="btn btn-primary" onClick={apply}>
          Save age level
        </button>
      </div>
      <p className="fine-print">
        Soft Steps never rearranges the fixed 4×4 core when you change levels.
      </p>
    </article>
  )
}
