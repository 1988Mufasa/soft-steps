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
import {
  AAC_ONBOARDING_PRESETS,
  applyOnboardingPresetToLibrary,
  normalizeOnboardingPresetId,
  type AacOnboardingPresetId,
} from '../../data/aacOnboardingPresets'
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
import { AutoAgeProfileControls } from '../../components/AutoAgeProfileControls'
import { useApp } from '../../store/AppContext'

type Props = {
  onDone?: () => void
  /** Compact card inside the editor vs full-page gate */
  embedded?: boolean
}

type SetupStep = 'presets' | 'fine-tune'

/**
 * Parent / SLP / educator AAC setup — guided presets + optional fine age/level.
 * Levels mask / size / voice only — core slots never move.
 * Keyboard surface is additive; symbol modes keep fixed 4×4.
 */
export function AacSetup({ onDone, embedded }: Props) {
  const { settings, updateSettings, upsertProfile } = useApp()
  const initialAge = normalizeAgeSetting(
    settings.ageBand || settings.aacLibrary.prefs.ageRange,
  )
  const savedPreset = normalizeOnboardingPresetId(
    settings.aacLibrary.prefs.onboardingPresetId,
  )
  const [step, setStep] = useState<SetupStep>(
    settings.aacLibrary.prefs.setupComplete ? 'fine-tune' : 'presets',
  )
  const [presetId, setPresetId] = useState<AacOnboardingPresetId | null>(savedPreset)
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

  const applyPreset = (id: AacOnboardingPresetId) => {
    const { library, sensoryPatch } = applyOnboardingPresetToLibrary(settings.aacLibrary, id)
    const preset = AAC_ONBOARDING_PRESETS.find((p) => p.id === id)!
    const profiles = settings.profiles.map((p) =>
      p.id === settings.activeProfileId
        ? {
            ...p,
            ageBand: preset.ageSetting,
            communicationLevel: isAdultAgeSetting(preset.ageSetting)
              ? preset.communicationLevel ?? undefined
              : undefined,
          }
        : p,
    )
    updateSettings({
      ageBand: preset.ageSetting,
      aacLibrary: library,
      profiles,
      sensory: {
        ...settings.sensory,
        ...sensoryPatch,
      },
    })
    const progressLevel = isAdultAgeSetting(preset.ageSetting)
      ? '5-6'
      : (preset.ageSetting as AacLevelId)
    const prog = setAacProgressLevel(
      loadAacProgress(settings.activeProfileId, progressLevel),
      progressLevel,
    )
    saveAacProgress(prog)
    setPresetId(id)
    setAgeSetting(preset.ageSetting)
    if (preset.communicationLevel) setCommLevel(preset.communicationLevel)
    onDone?.()
  }

  const applyFineTune = () => {
    const nextLib = applyUserAgeSettingToLibrary(
      settings.aacLibrary,
      ageSetting,
      commLevel,
    )
    // Preserve dual-mode prefs chosen earlier; only clear preset id if fine-tuned away.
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
      aacLibrary: {
        ...nextLib,
        prefs: {
          ...nextLib.prefs,
          onboardingPresetId: presetId,
          setupComplete: true,
          talkSurface: settings.aacLibrary.prefs.talkSurface ?? nextLib.prefs.talkSurface,
          stripShowSymbols:
            settings.aacLibrary.prefs.stripShowSymbols ?? nextLib.prefs.stripShowSymbols,
          quickPhraseBanksEnabled:
            settings.aacLibrary.prefs.quickPhraseBanksEnabled ??
            nextLib.prefs.quickPhraseBanksEnabled,
          textOnlyButtonIds: settings.aacLibrary.prefs.textOnlyButtonIds ?? [],
        },
      },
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
      <p className="prompt">
        {step === 'presets'
          ? 'Pick a starting profile. You can change everything later behind the Grown-ups math gate. Core 4×4 never rearranges.'
          : copy.setupBlurb}
      </p>

      {!settings.aacLibrary.prefs.setupComplete || step === 'presets' ? (
        <>
          <p className="fine-print">Starting profile</p>
          <div className="aac-setup-presets" role="list" data-testid="aac-setup-presets">
            {AAC_ONBOARDING_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="listitem"
                className={`aac-setup-preset ${presetId === p.id ? 'is-active' : ''} profile-${p.profileKind}`}
                data-testid={`aac-preset-${p.id}`}
                onClick={() => applyPreset(p.id)}
              >
                <strong>{p.label}</strong>
                <span>{p.blurb}</span>
                {p.talkSurface === 'keyboard' ? (
                  <em className="fine-print">
                    Opens keyboard surface — symbol 4×4 remains available via Mix / Symbols.
                  </em>
                ) : null}
              </button>
            ))}
          </div>
          {settings.aacLibrary.prefs.setupComplete ? (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep('fine-tune')}
            >
              Fine-tune age / level instead
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep('fine-tune')}
            >
              Skip presets — choose age / level
            </button>
          )}
        </>
      ) : null}

      {step === 'fine-tune' ? (
        <>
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
              {(() => {
                const active =
                  settings.profiles.find((p) => p.id === settings.activeProfileId) ??
                  settings.profiles[0]
                if (!active) return null
                return (
                  <AutoAgeProfileControls
                    embedded
                    profile={{ ...active, ageBand: ageSetting }}
                    boardLang={settings.aacLibrary.prefs.boardLang === 'es' ? 'es' : 'en'}
                    onChange={(next) => {
                      upsertProfile({ ...next, ageBand: ageSetting })
                    }}
                  />
                )
              })()}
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
            {copy.ageLevelHeading}, or unmask in Quick-Edit. Re-open guided presets above anytime.
          </p>
          <div className="confirm-row">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep('presets')}
            >
              Guided presets
            </button>
            <button type="button" className="btn btn-primary" onClick={applyFineTune}>
              Save {isAdultAgeSetting(ageSetting) ? 'adult setup' : 'age level'}
            </button>
          </div>
        </>
      ) : null}

      <p className="fine-print">
        Soft Steps never rearranges the fixed 4×4 core when you change levels or presets.
      </p>
      <p className="fine-print" data-testid="aac-setup-soft-gate-note" role="note">
        Grown-ups math and PIN checks deter curious taps — they are not device security. After setup,
        use the Guided Access guide (padlock → tips) to turn on <strong>iOS Guided Access</strong> or{' '}
        <strong>Android screen pinning</strong> so kids stay on Talk. Soft Steps stays offline with no
        cloud accounts.
      </p>
    </article>
  )
}
