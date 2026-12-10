import { useState } from 'react'
import {
  AAC_LEVELS,
  applyUserAgeSettingToLibrary,
  type AacLevelId,
} from '../../data/aacLevels'
import {
  AAC_COMM_LEVELS,
  DEFAULT_AAC_COMM_LEVEL,
  normalizeCommLevel,
  type AacCommLevel,
} from '../../data/aacCommunicationLevels'
import { copyForProfile, profileKindFromAge } from '../../data/aacProfileChrome'
import {
  ADULT_AGE_META,
  AGE_BAND_META,
  isAdultAgeSetting,
  normalizeAgeSetting,
  type AgeSetting,
} from '../../data/ageBands'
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
 * Parent / SLP / educator AAC setup — child age bands 3–13 or adult + starting level.
 * Levels mask / size / voice only — core slots never move.
 */
export function AacSetup({ onDone, embedded }: Props) {
  const { settings, updateSettings } = useApp()
  const initialAge = normalizeAgeSetting(
    settings.ageBand || settings.aacLibrary.prefs.ageRange,
  )
  const [ageSetting, setAgeSetting] = useState<AgeSetting>(initialAge)
  const [commLevel, setCommLevel] = useState<AacCommLevel>(
    normalizeCommLevel(
      settings.profiles.find((p) => p.id === settings.activeProfileId)?.communicationLevel ??
        settings.aacLibrary.prefs.communicationLevel ??
        DEFAULT_AAC_COMM_LEVEL,
    ),
  )

  const kind = profileKindFromAge(ageSetting)
  const copy = copyForProfile(kind)
  const childMeta = AAC_LEVELS.find((l) => l.id === ageSetting) ?? AAC_LEVELS[1]
  const adultMeta = AAC_COMM_LEVELS.find((l) => l.id === commLevel) ?? AAC_COMM_LEVELS[1]

  const apply = () => {
    const nextLib = applyUserAgeSettingToLibrary(
      settings.aacLibrary,
      ageSetting,
      commLevel,
    )
    const profiles = settings.profiles.map((p) =>
      p.id === settings.activeProfileId
        ? {
            ...p,
            ageBand: ageSetting,
            communicationLevel: isAdultAgeSetting(ageSetting) ? commLevel : undefined,
          }
        : p,
    )
    updateSettings({
      ageBand: ageSetting,
      aacLibrary: nextLib,
      profiles,
      sensory: {
        ...settings.sensory,
        ...(kind === 'adult'
          ? { voiceStyle: 'clear' as const, muteCelebrations: true, mutedPalette: true }
          : {}),
      },
    })
    const progressLevel = isAdultAgeSetting(ageSetting) ? '5-6' : (ageSetting as AacLevelId)
    const prog = setAacProgressLevel(
      loadAacProgress(settings.activeProfileId, progressLevel),
      progressLevel,
    )
    saveAacProgress(prog)
    onDone?.()
  }

  return (
    <article
      className={`dash-card aac-setup profile-${kind} ${embedded ? 'is-embedded' : 'is-gate'}`}
      data-testid="aac-setup"
    >
      <h2>{embedded ? copy.ageLevelHeading : copy.setupTitle}</h2>
      <p className="prompt">{copy.setupBlurb}</p>

      <p className="fine-print">Who uses this device?</p>
      <div className="toggle-row wrap">
        <button
          type="button"
          className={`chip ${!isAdultAgeSetting(ageSetting) ? 'is-active' : ''}`}
          onClick={() => setAgeSetting(ageSetting === 'adult' ? '5-6' : ageSetting)}
        >
          Child (3–13)
        </button>
        <button
          type="button"
          className={`chip ${isAdultAgeSetting(ageSetting) ? 'is-active' : ''}`}
          onClick={() => setAgeSetting('adult')}
        >
          {ADULT_AGE_META.label}
        </button>
      </div>

      {!isAdultAgeSetting(ageSetting) ? (
        <>
          <p className="fine-print">Age band</p>
          <div className="toggle-row wrap">
            {AGE_BAND_META.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${ageSetting === s.id ? 'is-active' : ''}`}
                onClick={() => setAgeSetting(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="aac-setup-rec">
            <h3>
              {childMeta.label} · {childMeta.stage} stage
            </h3>
            <p>{childMeta.blurb}</p>
            <p className="fine-print">
              Voice: {childMeta.voiceAgeBand} · peer packs{' '}
              {childMeta.peerPacksEnabled ? 'on' : 'off'} · mask {childMeta.maskPreset}
            </p>
          </div>
        </>
      ) : (
        <>
          <p className="fine-print">Starting communication level</p>
          <div className="toggle-row wrap">
            {AAC_COMM_LEVELS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${commLevel === s.id ? 'is-active' : ''}`}
                onClick={() => setCommLevel(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="aac-setup-rec">
            <h3>
              Adult · {adultMeta.label} · {adultMeta.stage} stage
            </h3>
            <p>{adultMeta.blurb}</p>
            <p className="fine-print">
              Adults do not follow child age progression. Raise the level later in Grown-ups when
              ready. Core 4×4 never rearranges.
            </p>
          </div>
        </>
      )}

      <p className="fine-print" role="status">
        Saving may hide tiles that are not in this starter set. Change anytime in Grown-ups →{' '}
        {copy.ageLevelHeading}, or unmask in Quick-Edit.
      </p>
      <div className="confirm-row">
        <button type="button" className="btn btn-primary" onClick={apply}>
          Save {isAdultAgeSetting(ageSetting) ? 'adult setup' : 'age level'}
        </button>
      </div>
      <p className="fine-print">
        Soft Steps never rearranges the fixed 4×4 core when you change levels.
      </p>
    </article>
  )
}
