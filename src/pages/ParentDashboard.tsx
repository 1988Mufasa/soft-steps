import { keepLocalRecentPhrases } from '../utils/aacExportSanitize'
import { DEVICE_LOCK_COPY } from '../security/destructiveActions'
import { purgeBoardSideData } from '../utils/localDataCleanup'
import { SecureStoragePanel } from '../components/SecureStorageStatus'
import { PinGate } from '../components/PinGate'
import { withSystemDialog } from '../security/backgroundSession'
import { usePlaintextExportWarning } from '../hooks/usePlaintextExportWarning'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GuidedAccessGuide } from '../components/GuidedAccessGuide'
import { GuidedSetupChecklist } from '../components/GuidedSetupChecklist'
import { StrictLockEnableModal } from '../components/StrictLockEnableModal'
import { TherapistEducatorGuideModal } from '../components/TherapistEducatorGuideModal'
import { VoicePicker } from '../components/VoicePicker'
import { useParentalGate } from '../hooks/useParentalGate'
import { useDestructiveConfirm } from '../hooks/useDestructiveConfirm'
import { createDefaultAacLibrary } from '../data/aacPresets'
import { SOFT_GATE_HONEST_COPY } from '../security/destructiveActions'
import {
  isStrictLockEnabled,
  STRICT_LOCK_HONEST_COPY,
} from '../security/strictLockMode'
import { getGuidedAccessStatus, type GuidedAccessStatus } from '../native/guidedAccess'
import { getScreenPinningCapability } from '../native/screenPinning'
import { loadCheckInHistory } from '../data/checkIn'
import { readCiScreenshotTarget } from '../ciScreenshot'
import {
  ParentSessionGate,
  useParentSessionGuard,
} from '../hooks/useParentSessionGuard'
import { clearParentSession } from '../security/parentSession'
import { useApp, unlockNewSession } from '../store/AppContext'
import { AacUsageLogPanel } from '../components/AacUsageLogPanel'
import { AutoAgeProfileControls } from '../components/AutoAgeProfileControls'

const AacBackupPanel = lazy(() =>
  import('../components/AacBackupPanel').then((m) => ({ default: m.AacBackupPanel })),
)
import {
  AAC_LEVELS,
  applyUserAgeSettingToLibrary,
  ageBandLabel,
} from '../data/aacLevels'
import {
  AAC_COMM_LEVELS,
  DEFAULT_AAC_COMM_LEVEL,
  normalizeCommLevel,
  type AacCommLevel,
} from '../data/aacCommunicationLevels'
import { copyForProfile, profileKindFromAge } from '../data/aacProfileChrome'
import {
  ADULT_AGE_META,
  AGE_BAND_META,
  isAdultAgeSetting,
  type AgeSetting,
} from '../data/ageBands'
import {
  loadAacProgress,
  saveAacProgress,
  setAacProgressLevel,
} from '../data/aacProgress'
import {
  clampSpeechRate,
  clampSpeechVolume,
  normalizeKidAacVoice,
} from '../data/aacProfileVoice'
import type { KidProfile } from '../types'
import {
  DEFAULT_HOME,
  ROUTINE_HOUR_PRESETS,
} from '../types'
import { downloadText } from '../utils/backup'
import {
  applyFlexibleAacImport,
  downloadDevicePackage,
  parseFlexibleAacImport,
} from '../utils/aacDevicePackage'
import {
  AAC_BOARD_IMPORT_MAX_CHARS,
  importFileExceedsCap,
} from '../utils/aacImportValidate'
import { AacDeviceHandoff } from '../components/AacDeviceHandoff'
import { buildWeekInsightsText } from '../utils/insights'

/** AAC-only: legacy care routes redirect to Talk — do not expose dead toggles. */


const PROFILE_EMOJIS = ['🧒', '👧', '👦', '🧑', '🦊', '🐻', '⭐', '🌈']

function newProfileId() {
  return `kid-${Date.now().toString(36)}`
}

export function ParentDashboard() {
  const navigate = useNavigate()
  const {
    settings,
    progress,
    updateSettings,
    changePin,
    checkPin,
    activeProfile,
    switchProfile,
    upsertProfile,
    removeProfile,
    applyQuietMode,
  } = useApp()
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [saved, setSaved] = useState('')
  const [gaStatus, setGaStatus] = useState<GuidedAccessStatus | null>(null)
  const [showGaGuide, setShowGaGuide] = useState(false)
  const [showStrictLockEnable, setShowStrictLockEnable] = useState(false)
  const [showGuidedSetup, setShowGuidedSetup] = useState(false)
  const [showTherapistGuide, setShowTherapistGuide] = useState(false)
  const pinCap = getScreenPinningCapability()
  const backupCardRef = useRef<HTMLElement | null>(null)
  const { requestGate: requestPrivacyGate, gateModal: privacyGateModal } = useParentalGate({
    title: 'Privacy',
    blurb: 'Grown-ups confirm before opening the privacy policy.',
  })
  const { requestDestructive, destructiveModal } = useDestructiveConfirm()
  const { confirmPlaintextExport, plaintextExportModal } = usePlaintextExportWarning()

  useEffect(() => {
    let cancelled = false
    const refresh = () => {
      void getGuidedAccessStatus().then((s) => {
        if (!cancelled) setGaStatus(s)
      })
    }
    refresh()
    const id = window.setInterval(refresh, 4000)
    const onVis = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  const [checkIns] = useState(() => loadCheckInHistory())
  const [editName, setEditName] = useState(activeProfile?.name ?? '')
  const [editEmoji, setEditEmoji] = useState(activeProfile?.emoji ?? '🧒')
  const aacPackageRef = useRef<HTMLInputElement>(null)
  const { remainingMs, allowed } = useParentSessionGuard()

  useEffect(() => {
    setEditName(activeProfile?.name ?? '')
    setEditEmoji(activeProfile?.emoji ?? '🧒')
  }, [activeProfile?.id, activeProfile?.name, activeProfile?.emoji])

  if (!allowed) {
    return (
      <ParentSessionGate>
        <p className="fine-print" role="status">
          Checking grown-up unlock…
        </p>
      </ParentSessionGate>
    )
  }

  const onSavePin = async (e: FormEvent) => {
    e.preventDefault()
    if (newPin.length < 4) {
      setSaved('PIN needs at least 4 digits.')
      return
    }
    if (newPin === '1234') {
      setSaved('Choose a PIN other than the starter default 1234.')
      return
    }
    if (settings.pinIsDefault || confirmPin) {
      if (confirmPin !== newPin) {
        setSaved('PIN and confirm do not match.')
        return
      }
    }
    await changePin(newPin)
    setNewPin('')
    setConfirmPin('')
    setSaved('PIN updated — salted PBKDF2 hash stored on this device only.')
  }

  // Block the rest of Grown-ups until the starter PIN is replaced
  // (CI settings screenshot skips this so the Controls surface is visible.)
  if (settings.pinIsDefault && readCiScreenshotTarget() !== 'settings') {
    return (
      <section className="parent-dash">
        <header className="activity-header">
          <Link to="/" className="back-link" onClick={() => clearParentSession()}>
            ← Talk
          </Link>
          <div className="activity-meta">
            <p className="eyebrow">Security first</p>
            <h1>Set your PIN</h1>
          </div>
        </header>
        <article className="dash-card security-card">
          <h2>Change the starter PIN</h2>
          <p>
            Soft Steps still uses the starter PIN from your setup guide. Choose a new 4–6 digit PIN
            before you can open settings or backups.
          </p>
          <form onSubmit={(e) => void onSavePin(e)} className="pin-form">
            <label className="field-label">
              New PIN
              <input
                className="pin-input"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                autoComplete="new-password"
                aria-label="New PIN"
              />
            </label>
            <label className="field-label">
              Confirm PIN
              <input
                className="pin-input"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                autoComplete="new-password"
                aria-label="Confirm PIN"
              />
            </label>
            <button type="submit" className="btn btn-primary">
              Save PIN &amp; continue
            </button>
          </form>
          {saved ? (
            <p className="form-error" role="status">
              {saved}
            </p>
          ) : null}
        </article>
      </section>
    )
  }

  const exportInsights = () => {
    const name = activeProfile?.name ?? 'Kid'
    const text = buildWeekInsightsText(settings, progress, name)
    const stamp = new Date().toISOString().slice(0, 10)
    downloadText(`soft-steps-week-${stamp}.txt`, text)
    setSaved('Week summary downloaded as text.')
  }

  const shareInsights = async () => {
    const name = activeProfile?.name ?? 'Kid'
    const text = buildWeekInsightsText(settings, progress, name)
    if (navigator.share) {
      try {
        await withSystemDialog(() =>
          navigator.share({ title: 'Soft Steps week summary', text }),
        )
        setSaved('Week summary shared.')
        return
      } catch {
        /* fall through to download */
      }
    }
    exportInsights()
  }

  const saveActiveProfile = () => {
    if (!activeProfile) return
    const next: KidProfile = {
      ...activeProfile,
      name: editName.trim() || activeProfile.name,
      emoji: editEmoji || activeProfile.emoji,
      ageBand: settings.ageBand,
      home: settings.home,
      interestTheme: settings.interestTheme,
      aacVoice: normalizeKidAacVoice(activeProfile.aacVoice, {
        speechRate: settings.aacLibrary.prefs.speechRate,
        speechVolume: settings.aacLibrary.prefs.speechVolume,
      }),
    }
    upsertProfile(next)
    setSaved(`Saved profile “${next.name}”.`)
  }

  const patchActiveVoice = (patch: { speechRate?: number; speechVolume?: number }) => {
    if (!activeProfile) return
    const aacVoice = normalizeKidAacVoice({
      ...normalizeKidAacVoice(activeProfile.aacVoice, {
        speechRate: settings.aacLibrary.prefs.speechRate,
        speechVolume: settings.aacLibrary.prefs.speechVolume,
      }),
      ...patch,
    })
    upsertProfile({ ...activeProfile, aacVoice })
    setSaved(
      `Speak rate ${aacVoice.speechRate.toFixed(2)} · volume ${Math.round(aacVoice.speechVolume * 100)}% for ${activeProfile.name}.`,
    )
  }

  const addSibling = () => {
    const id = newProfileId()
    const nextNumber = settings.profiles.length + 1
    const profile: KidProfile = {
      id,
      name: `Child ${nextNumber}`,
      emoji: PROFILE_EMOJIS[settings.profiles.length % PROFILE_EMOJIS.length],
      ageBand: '5-6',
      autoAgeEnabled: false,
      home: { ...DEFAULT_HOME, favorites: [...DEFAULT_HOME.favorites] },
      interestTheme: 'animals',
      aacVoice: normalizeKidAacVoice(undefined, {
        speechRate: settings.aacLibrary.prefs.speechRate,
        speechVolume: settings.aacLibrary.prefs.speechVolume,
      }),
    }
    upsertProfile(profile)
    switchProfile(id)
    setEditName(profile.name)
    setEditEmoji(profile.emoji)
    setSaved(
      `Added ${profile.name}. Rename them below, then optionally turn on birthday age updates.`,
    )
  }

  const applyAgeOrAdult = (age: AgeSetting, comm?: AacCommLevel) => {
    const level = normalizeCommLevel(
      comm ??
        activeProfile?.communicationLevel ??
        settings.aacLibrary.prefs.communicationLevel ??
        DEFAULT_AAC_COMM_LEVEL,
    )
    const library = applyUserAgeSettingToLibrary(settings.aacLibrary, age, level)
    const profiles = settings.profiles.map((p) =>
      p.id === settings.activeProfileId
        ? {
            ...p,
            ageBand: age,
            communicationLevel: isAdultAgeSetting(age) ? level : undefined,
          }
        : p,
    )
    updateSettings({
      ageBand: age,
      aacLibrary: library,
      profiles,
      sensory: {
        ...settings.sensory,
        ...(isAdultAgeSetting(age)
          ? { voiceStyle: 'clear' as const, muteCelebrations: true, mutedPalette: true }
          : { voiceStyle: settings.sensory.voiceStyle }),
      },
    })
    if (!isAdultAgeSetting(age)) {
      const prog = setAacProgressLevel(loadAacProgress(settings.activeProfileId, age), age)
      saveAacProgress(prog)
      setSaved(
        `${ageBandLabel(age)} — ${AAC_LEVELS.find((l) => l.id === age)?.blurb ?? ''}`,
      )
    } else {
      setSaved(
        `Adult · ${AAC_COMM_LEVELS.find((l) => l.id === level)?.label ?? level} — adult vocabulary and calmer board look.`,
      )
    }
  }

  return (
    <section className="parent-dash">
      <header className="activity-header">
        <Link to="/" className="back-link">
          ← Talk
        </Link>
        <div className="activity-meta">
          <p className="eyebrow">Parent / Teacher</p>
          <h1>Controls</h1>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            clearParentSession()
            navigate('/')
          }}
        >
          Lock
        </button>
      </header>

      <p className="fine-print session-timer" role="status">
        Grown-up session · locks in ~{Math.max(1, Math.ceil(remainingMs / 60_000))} min of idle or when
        the 15‑minute limit ends.
      </p>

      <div className="confirm-row therapist-guide-launch">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setShowTherapistGuide(true)}
        >
          For Therapists &amp; Educators
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          data-testid="open-guided-setup"
          onClick={() => setShowGuidedSetup(true)}
        >
          Guided setup checklist
        </button>
      </div>

      {showTherapistGuide ? (
        <TherapistEducatorGuideModal onClose={() => setShowTherapistGuide(false)} />
      ) : null}

      {showGuidedSetup ? (
        <GuidedSetupChecklist
          profileId={settings.activeProfileId}
          profileName={activeProfile?.name}
          onClose={() => setShowGuidedSetup(false)}
          onOpenBackup={() => {
            setShowGuidedSetup(false)
            backupCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}
          onOpenGuidedAccess={() => {
            setShowGuidedSetup(false)
            setShowGaGuide(true)
          }}
          onOpenOsDocs={() => {
            setShowGuidedSetup(false)
            setShowGaGuide(true)
          }}
        />
      ) : null}

      <div className="dash-grid">
        <article className="dash-card quiet-card">
          <h2>Quiet mode</h2>
          <p className="fine-print">
            One tap: mute celebrations, reduce motion, soft audio, and muted colors — good with
            VoiceOver.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              applyQuietMode()
              setSaved(
                'Quiet mode on — celebrations muted, motion reduced, soft audio, palette softened.',
              )
            }}
          >
            Turn on quiet mode
          </button>
        </article>

        <article className="dash-card">
          <h2>{copyForProfile(profileKindFromAge(settings.ageBand)).profilesHeading}</h2>
          <p className="fine-print">
            Siblings get their own AAC board prefs, age band, and check-in history.
            {activeProfile ? (
              <>
                {' '}
                Editing: <strong>{activeProfile.emoji} {activeProfile.name}</strong>
              </>
            ) : null}
          </p>
          <div className="toggle-row wrap">
            {settings.profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`chip ${p.id === settings.activeProfileId ? 'is-active' : ''}`}
                onClick={() => switchProfile(p.id)}
              >
                {p.emoji} {p.name}
              </button>
            ))}
          </div>
          {activeProfile ? (
            <>
              <label className="field-label">
                Name
                <input
                  className="text-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </label>
              <p className="fine-print">Emoji</p>
              <div className="toggle-row wrap">
                {PROFILE_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    className={`chip ${editEmoji === em ? 'is-active' : ''}`}
                    onClick={() => setEditEmoji(em)}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <p className="field-label" style={{ marginTop: '0.75rem' }}>
                Speak rate &amp; volume (this child)
              </p>
              <p className="fine-print">
                Persists on this profile. Grown-ups set defaults here — kids cannot change them.
              </p>
              {(() => {
                const voice = normalizeKidAacVoice(activeProfile.aacVoice, {
                  speechRate: settings.aacLibrary.prefs.speechRate,
                  speechVolume: settings.aacLibrary.prefs.speechVolume,
                })
                return (
                  <>
                    <label className="field-label">
                      Rate ({voice.speechRate.toFixed(2)})
                      <input
                        type="range"
                        min={0.6}
                        max={1.2}
                        step={0.02}
                        value={voice.speechRate}
                        onChange={(e) =>
                          patchActiveVoice({ speechRate: clampSpeechRate(Number(e.target.value)) })
                        }
                      />
                    </label>
                    <label className="field-label">
                      Volume ({Math.round(voice.speechVolume * 100)}%)
                      <input
                        type="range"
                        min={0.35}
                        max={1}
                        step={0.05}
                        value={voice.speechVolume}
                        onChange={(e) =>
                          patchActiveVoice({
                            speechVolume: clampSpeechVolume(Number(e.target.value)),
                          })
                        }
                      />
                    </label>
                  </>
                )
              })()}
              <div className="confirm-row">
                <button type="button" className="btn btn-secondary" onClick={saveActiveProfile}>
                  Save name &amp; emoji
                </button>
                <button type="button" className="btn btn-ghost" onClick={addSibling}>
                  + Add sibling
                </button>
                {settings.profiles.length > 1 ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    data-testid="remove-profile"
                    onClick={() => {
                      const result = requestDestructive(
                        'remove-profile',
                        () => {
                          removeProfile(activeProfile.id)
                          setSaved('Profile removed.')
                        },
                        { detail: `Profile: ${activeProfile.name}` },
                      )
                      if (!result.ok) setSaved(result.reason)
                    }}
                  >
                    Remove this profile
                  </button>
                ) : null}
              </div>
              <AutoAgeProfileControls
                profile={activeProfile}
                boardLang={settings.aacLibrary.prefs.boardLang === 'es' ? 'es' : 'en'}
                onChange={(next) => {
                  upsertProfile(next)
                  setSaved(
                    next.autoAgeEnabled
                      ? 'Birthday age updates saved for this profile.'
                      : 'Birthday age updates turned off for this profile.',
                  )
                }}
              />
            </>
          ) : null}
        </article>

        <article className="dash-card insights-card">
          <h2>Parent insights</h2>
          <ul className="insights-stats">
            <li>
              <strong>{settings.careStats.routinesCompletedToday}</strong>
              <span>routines done today</span>
            </li>
            <li>
              <strong>{settings.careStats.routinesCompleted}</strong>
              <span>routines all time</span>
            </li>
            <li>
              <strong>{settings.routinePrefs.tokensEarned}</strong>
              <span>First/Then stars</span>
            </li>
            <li>
              <strong>{checkIns.length}</strong>
              <span>saved check-ins</span>
            </li>
            <li>
              <strong>{settings.customAacCards.length}</strong>
              <span>family AAC phrases</span>
            </li>
          </ul>
          {settings.careStats.lastRoutineAt ? (
            <p className="fine-print">
              Last routine finished{' '}
              {new Date(settings.careStats.lastRoutineAt).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          ) : (
            <p className="fine-print">No routines finished yet — open Talk → Topics → First / Then.</p>
          )}
          <div className="confirm-row">
            <button type="button" className="btn btn-secondary" onClick={() => confirmPlaintextExport('week-summary', exportInsights)}>
              Export week (text)
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => confirmPlaintextExport('week-summary', () => void shareInsights())}>
              Share week summary
            </button>
          </div>
          <h3>Recent AAC check-ins</h3>
          {checkIns.length === 0 ? (
            <p>No check-ins yet. Open Talk → Topics → Feelings.</p>
          ) : (
            <PinGate title="PIN for check-ins">
            <ul className="checkin-history">
              {checkIns.slice(0, 5).map((c) => (
                <li key={c.at}>
                  <strong>
                    {c.feelingLabel} · {c.needLabel}
                  </strong>
                  <span className="fine-print">
                    {new Date(c.at).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                  <p>{c.sentence}</p>
                </li>
              ))}
            </ul>
            </PinGate>
          )}
        </article>

        <article className="dash-card" ref={backupCardRef} data-testid="backup-restore-card">
          <h2>Backup &amp; restore</h2>
          <AacDeviceHandoff
            onExportPackage={() => {
              downloadDevicePackage(settings.aacLibrary)
              setSaved('Downloaded AAC board + progress JSON (share offline).')
            }}
            onImportPackage={() => {
              const gate = requestDestructive(
                'import-board',
                () => aacPackageRef.current?.click(),
                { confirmLabel: 'Pick package file…' },
              )
              if (!gate.ok) setSaved(gate.reason)
            }}
          />
          <input
            ref={aacPackageRef}
            type="file"
            accept="application/json,.json"
            hidden
            data-testid="aac-package-import-input"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              if (importFileExceedsCap(file, AAC_BOARD_IMPORT_MAX_CHARS)) {
                setSaved('That board file is too large to import safely on this device.')
                return
              }
              const reader = new FileReader()
              reader.onload = () => {
                const parsed = parseFlexibleAacImport(String(reader.result ?? ''))
                if (!parsed) {
                  setSaved('That file is not a Soft Steps AAC package.')
                  return
                }
                const gate = requestDestructive(
                  'import-board',
                  () => {
                    const library = applyFlexibleAacImport(parsed)
                    updateSettings({ aacLibrary: keepLocalRecentPhrases(library, settings.aacLibrary) })
                    setSaved(
                      parsed.hasProgress
                        ? 'AAC board + progress restored.'
                        : 'AAC board restored (no progress in file).',
                    )
                  },
                  { confirmLabel: 'Import now' },
                )
                if (!gate.ok) setSaved(gate.reason)
              }
              reader.readAsText(file)
            }}
          />
          <Suspense fallback={<p className="fine-print">Loading encrypted backup tools…</p>}>
            <AacBackupPanel
              settings={settings}
              checkPin={checkPin}
              onStatus={setSaved}
            />
          </Suspense>
        </article>

        <article className="dash-card">
          <h2>Routines by time of day</h2>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.autoSwitchRoutines}
              onChange={(e) => updateSettings({ autoSwitchRoutines: e.target.checked })}
            />
            Auto-switch morning / after-school / bedtime by clock
          </label>
          <ul className="progress-list">
            {settings.routines.map((r) => {
              const hours = r.hours ?? ROUTINE_HOUR_PRESETS[r.templateId]
              return (
                <li key={r.id}>
                  <strong>
                    {r.title}
                    {r.id === settings.activeRoutineId ? ' · active' : ''}
                  </strong>
                  <span>
                    {hours.startHour}:00–{hours.endHour}:00
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="fine-print">
            Edit steps in First / Then → Builder. Soft Steps picks the matching window when
            auto-switch is on.
          </p>
        </article>

        <article className="dash-card" data-testid="aac-age-level-card">
          <h2>
            {copyForProfile(profileKindFromAge(settings.ageBand)).ageLevelHeading}
          </h2>
          <p className="fine-print">
            Child bands (3–18) keep age-based progression. Adult (18+) uses a caregiver-picked starting
            level with adult vocabulary — they do not follow child age progression. Core slots never
            rearrange.
          </p>
          <p className="fine-print">Who uses this device?</p>
          <div className="toggle-row wrap">
            <button
              type="button"
              className={`chip ${!isAdultAgeSetting(settings.ageBand) ? 'is-active' : ''}`}
              onClick={() => {
                const band = isAdultAgeSetting(settings.ageBand) ? '5-6' : settings.ageBand
                applyAgeOrAdult(band as AgeSetting)
              }}
            >
              Child (3–18)
            </button>
            <button
              type="button"
              className={`chip ${isAdultAgeSetting(settings.ageBand) ? 'is-active' : ''}`}
              onClick={() => applyAgeOrAdult('adult')}
            >
              {ADULT_AGE_META.label}
            </button>
          </div>
          {!isAdultAgeSetting(settings.ageBand) ? (
            <div className="toggle-row wrap">
              {AGE_BAND_META.map((band) => (
                <button
                  key={band.id}
                  type="button"
                  className={`chip ${settings.ageBand === band.id ? 'is-active' : ''}`}
                  onClick={() => applyAgeOrAdult(band.id)}
                >
                  {band.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="toggle-row wrap">
              {AAC_COMM_LEVELS.map((level) => {
                const activeLevel = normalizeCommLevel(
                  activeProfile?.communicationLevel ??
                    settings.aacLibrary.prefs.communicationLevel ??
                    DEFAULT_AAC_COMM_LEVEL,
                )
                return (
                  <button
                    key={level.id}
                    type="button"
                    className={`chip ${activeLevel === level.id ? 'is-active' : ''}`}
                    onClick={() => applyAgeOrAdult('adult', level.id)}
                  >
                    {level.label}
                  </button>
                )
              })}
            </div>
          )}
          <p className="fine-print">
            Current: <strong>{ageBandLabel(settings.ageBand)}</strong>
            {isAdultAgeSetting(settings.ageBand)
              ? ` · ${normalizeCommLevel(activeProfile?.communicationLevel ?? settings.aacLibrary.prefs.communicationLevel)}`
              : ''}{' '}
            · voice {settings.aacLibrary.prefs.voiceAgeBand} · peer packs{' '}
            {settings.aacLibrary.prefs.peerPacksEnabled ? 'on' : 'off'}
          </p>
        </article>

        {/* Grown-up gate already required to reach this dashboard — never expose on Talk. */}
        <AacUsageLogPanel gated />

        <article className="dash-card">
          <h2>AAC supports</h2>
          <p className="fine-print">
            Soft Steps is AAC-only. Kids land on Talk. Use the Talk board for Regulate, First–Then,
            Feelings/Body check, Visual scenes, and peer packs (Topics). Open{' '}
            <strong>Talk → ⋯ → Quick-Edit / Full Admin</strong> (grown-up gate) to tune chrome —
            there are no separate Calm / Stories / Schedule apps anymore.
          </p>
          <ul className="module-toggles aac-dash-hints">
            <li>Regulate FAB — quiet self-advocacy tiles on Talk</li>
            <li>Topics → First–Then / Feelings / Visual scenes / peer packs</li>
            <li>Quick-Edit — mask presets, Snap &amp; Add, coaching</li>
            <li>Full Admin — reports, gatekeeper, QR, motor sandbox</li>
          </ul>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
            Open Talk board
          </button>
        </article>

        <article className="dash-card" id="accessibility">
          <h2>Accessibility</h2>
          <p className="fine-print">
            Vision, motion, sound, and tap size for the whole app. Changes apply right away.
          </p>

          <h3 className="dash-subhead">Vision</h3>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.largeText}
              onChange={(e) =>
                updateSettings({ sensory: { ...settings.sensory, largeText: e.target.checked } })
              }
            />
            Larger text
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.highContrast}
              onChange={(e) =>
                updateSettings({ sensory: { ...settings.sensory, highContrast: e.target.checked } })
              }
            />
            High contrast
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.dimColors}
              onChange={(e) =>
                updateSettings({ sensory: { ...settings.sensory, dimColors: e.target.checked } })
              }
            />
            Dim colors
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.mutedPalette}
              onChange={(e) =>
                updateSettings({
                  sensory: { ...settings.sensory, mutedPalette: e.target.checked },
                  routinePrefs: {
                    ...settings.routinePrefs,
                    mutedPalette: e.target.checked,
                  },
                })
              }
            />
            Muted palette
          </label>

          <h3 className="dash-subhead">Touch &amp; focus</h3>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.largeTapTargets}
              onChange={(e) =>
                updateSettings({
                  sensory: { ...settings.sensory, largeTapTargets: e.target.checked },
                })
              }
            />
            Larger buttons / tap targets
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.showFocusOutlines}
              onChange={(e) =>
                updateSettings({
                  sensory: { ...settings.sensory, showFocusOutlines: e.target.checked },
                })
              }
            />
            Always show focus outlines
          </label>

          <h3 className="dash-subhead">Motion</h3>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.followSystemMotion}
              onChange={(e) =>
                updateSettings({
                  sensory: { ...settings.sensory, followSystemMotion: e.target.checked },
                })
              }
            />
            Follow system Reduce Motion (iOS / macOS / Android)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.reducedMotion}
              onChange={(e) =>
                updateSettings({
                  sensory: {
                    ...settings.sensory,
                    reducedMotion: e.target.checked,
                    followSystemMotion: e.target.checked ? settings.sensory.followSystemMotion : false,
                  },
                })
              }
            />
            Reduced motion
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.disableSuddenAnimations}
              onChange={(e) =>
                updateSettings({
                  sensory: { ...settings.sensory, disableSuddenAnimations: e.target.checked },
                })
              }
            />
            No sudden animations
          </label>

          <h3 className="dash-subhead">Sound</h3>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.soundOn}
              onChange={(e) =>
                updateSettings({ sensory: { ...settings.sensory, soundOn: e.target.checked } })
              }
            />
            Soft sound / voice
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.softAudio}
              onChange={(e) =>
                updateSettings({
                  sensory: { ...settings.sensory, softAudio: e.target.checked },
                })
              }
            />
            Sensory-friendly audio (quieter tones, slower softer speech)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.sensory.muteCelebrations}
              onChange={(e) =>
                updateSettings({
                  sensory: { ...settings.sensory, muteCelebrations: e.target.checked },
                  routinePrefs: {
                    ...settings.routinePrefs,
                    celebrateSounds: !e.target.checked,
                  },
                })
              }
            />
            Mute celebrations
          </label>
          <p className="fine-print">
            VoiceOver tip: leave focus outlines on, use Quiet mode or soft audio so Soft Steps
            speech does not fight screen-reader speech. Skip to main content is at the top of each
            page.
          </p>
        </article>

        <article className="dash-card">
          <h2>Speaking voice</h2>
          <VoicePicker
            voiceURI={settings.sensory.voiceURI}
            voiceStyle={settings.sensory.voiceStyle}
            voiceRegion={settings.aacLibrary.prefs.voiceRegion}
            onChange={({ voiceURI, voiceStyle, voiceRegion }) => {
              updateSettings({
                sensory: { ...settings.sensory, voiceURI, voiceStyle },
                aacLibrary: {
                  ...settings.aacLibrary,
                  prefs: {
                    ...settings.aacLibrary.prefs,
                    voiceRegion: voiceRegion ?? settings.aacLibrary.prefs.voiceRegion,
                  },
                },
              })
              setSaved('Voice updated — tap Preview to hear it.')
            }}
          />
        </article>


        <article className="dash-card">
          <h2>Session limit</h2>
          <div className="toggle-row wrap">
            {[null, 10, 15, 20].map((mins) => (
              <button
                key={String(mins)}
                type="button"
                className={`chip ${settings.sessionLimitMinutes === mins ? 'is-active' : ''}`}
                onClick={() => {
                  updateSettings({ sessionLimitMinutes: mins })
                  unlockNewSession()
                  setSaved(mins ? `Session limit ${mins} minutes.` : 'Session limit cleared.')
                }}
              >
                {mins ? `${mins} min` : 'No limit'}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              unlockNewSession()
              setSaved('New session started.')
            }}
          >
            Start new session now
          </button>
        </article>


        <article className="dash-card">
          <h2>Change PIN</h2>
          {settings.pinIsDefault ? (
            <p className="form-error">Still using the first-time default — change it now.</p>
          ) : (
            <p>PIN is hashed with PBKDF2. Soft Steps never stores the digits in plain text.</p>
          )}
          <form onSubmit={(e) => void onSavePin(e)} className="pin-form inline">
            <input
              className="pin-input"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
              aria-label="New PIN"
              autoComplete="new-password"
            />
            <input
              className="pin-input"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
              aria-label="Confirm new PIN"
              placeholder="Confirm"
              autoComplete="new-password"
            />
            <button type="submit" className="btn btn-secondary">
              Save PIN
            </button>
          </form>
        </article>

        <article className="dash-card security-card">
          <h2>Install Soft Steps as an app</h2>
          <p className="fine-print">
            Soft Steps is built as an app — not a website to leave open in a browser tab. Kids get a
            full-screen, offline Talk board from the Home Screen icon or a native install.
          </p>
          <ol className="onboard-steps">
            <li>
              <strong>Phone (fastest):</strong> Safari → Share → Add to Home Screen (iPhone), or
              Chrome → Install app (Android).
            </li>
            <li>
              <strong>Mac → iPhone:</strong> run <code>npm run mobile:ios</code>, then Run in Xcode.
            </li>
            <li>
              <strong>Mac → Android:</strong> run <code>npm run mobile:android</code>, then Run in
              Android Studio.
            </li>
          </ol>
          <p className="fine-print">
            App id <code>com.softsteps.aac</code>. Native projects live in <code>ios/</code> and{' '}
            <code>android/</code>.
          </p>
        </article>

        <article className="dash-card security-card">
          <h2>Adult Communication Lock</h2>
          <p className="fine-print">
            When locked, Talk hides Edit and grown-up chrome so only communication tiles and the
            sentence strip stay interactive. Unlock requires a quick grown-up math check
            (add or subtract).
          </p>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.boardLocked}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      boardLocked: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Talk board locked from Parent Controls.'
                    : 'Talk board unlocked from Parent Controls.',
                )
              }}
            />
            Lock Talk AAC board now
          </label>
          <p className="field-label" style={{ marginTop: '0.85rem' }}>
            Sensory Theme
          </p>
          <p className="fine-print">
            Board lighting for the Talk board, sentence strip, and First–Then bar. Saved on this
            device.
          </p>
          <div className="toggle-row wrap" role="radiogroup" aria-label="Sensory Theme">
            {(
              [
                {
                  id: 'calm-light' as const,
                  label: 'Calm Light',
                  hint: 'Soft off-white board',
                },
                {
                  id: 'soft-palette' as const,
                  label: 'Softer palette',
                  hint: 'Quieter, desaturated tiles',
                },
                {
                  id: 'high-contrast' as const,
                  label: 'High contrast',
                  hint: 'Bright fills · black borders',
                },
                {
                  id: 'sensory-dark' as const,
                  label: 'Sensory Dark',
                  hint: 'Charcoal board · less glare',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={settings.aacLibrary.prefs.sensoryTheme === opt.id}
                className={`chip ${
                  settings.aacLibrary.prefs.sensoryTheme === opt.id ? 'is-active' : ''
                }`}
                onClick={() => {
                  updateSettings({
                    aacLibrary: {
                      ...settings.aacLibrary,
                      prefs: {
                        ...settings.aacLibrary.prefs,
                        sensoryTheme: opt.id,
                      },
                    },
                  })
                  setSaved(`${opt.label} on for Talk board.`)
                }}
              >
                {opt.label}
                <span className="chip-hint">{opt.hint}</span>
              </button>
            ))}
          </div>
          <label className="check-line" style={{ marginTop: '0.85rem' }}>
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.showFolders}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      showFolders: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Category folders shown on Talk board.'
                    : 'Category folders hidden on Talk board.',
                )
              }}
            />
            Show category folders (Food & Drink, Toys & Play, Places, Body & Pain…)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.autoReturnFromFolder}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      autoReturnFromFolder: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Auto-return to core board after a folder word.'
                    : 'Stay in folder after selecting a word.',
                )
              }}
            />
            Auto-Return to Core Board after selecting a folder word
          </label>
          <p className="fine-print">
            Default on. Helps kids build sentences like I + want + apple faster.
          </p>
          <p className="field-label" style={{ marginTop: '0.85rem' }}>
            Repeat tap cooldown
          </p>
          <p className="fine-print">
            Anti-stimming: ignore rapid repeats on the same AAC tile. Other tiles stay instant.
          </p>
          <div className="toggle-row wrap" role="group" aria-label="Repeat tap cooldown">
            {(
              [
                { ms: 0 as const, label: 'Off' },
                { ms: 1000 as const, label: '1s' },
                { ms: 1500 as const, label: '1.5s' },
                { ms: 2000 as const, label: '2s' },
                { ms: 3000 as const, label: '3s' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.ms}
                type="button"
                className={`chip ${
                  settings.aacLibrary.prefs.repeatCooldownMs === opt.ms ? 'is-active' : ''
                }`}
                onClick={() => {
                  updateSettings({
                    aacLibrary: {
                      ...settings.aacLibrary,
                      prefs: {
                        ...settings.aacLibrary.prefs,
                        repeatCooldownMs: opt.ms,
                      },
                    },
                  })
                  setSaved(
                    opt.ms === 0
                      ? 'Repeat tap cooldown off.'
                      : `Repeat tap cooldown set to ${opt.ms / 1000}s.`,
                  )
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <label className="check-line" style={{ marginTop: '0.65rem' }}>
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.classroomVolumeBoost}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      classroomVolumeBoost: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Classroom volume boost on.'
                    : 'Classroom volume boost off.',
                )
              }}
            />
            Classroom volume boost
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.strongTapHighlight}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      strongTapHighlight: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Strong tap highlight on.'
                    : 'Strong tap highlight off.',
                )
              }}
            />
            Strong tap highlight (teacher visibility)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.firstThenBarEnabled}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      firstThenBarEnabled: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'First–Then Schedule Bar shown on Talk.'
                    : 'First–Then Schedule Bar hidden.',
                )
              }}
            />
            Show First–Then Schedule Bar
          </label>
          <p className="fine-print">
            Default off. Unlock a parent session, open Talk, and tap FIRST / THEN to pick AAC
            tiles, presets, or a custom photo.
          </p>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.phrasesBarEnabled}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      phrasesBarEnabled: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked ? 'Phrases bar shown on Talk.' : 'Phrases bar hidden.',
                )
              }}
            />
            Show phrases bar (saved + recent)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.scriptsFolderEnabled}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      scriptsFolderEnabled: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked ? 'Scripts folder shown on Talk.' : 'Scripts folder hidden.',
                )
              }}
            />
            Show Scripts folder
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.partnerModelEnabled}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      partnerModelEnabled: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Partner modeling path highlight on.'
                    : 'Partner modeling path highlight off.',
                )
              }}
            />
            Partner modeling path highlight
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.scanningEnabled}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      scanningEnabled: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked ? 'Switch scanning enabled.' : 'Switch scanning off.',
                )
              }}
            />
            Switch scanning access
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.showDeviceStatus}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      showDeviceStatus: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Device status chip shown.'
                    : 'Device status chip hidden.',
                )
              }}
            />
            Show battery + offline status chip
          </label>
          <p className="field-label" style={{ marginTop: '0.65rem' }}>
            Dwell activation
          </p>
          <div className="toggle-row wrap" role="group" aria-label="Dwell activation">
            {(
              [
                { ms: 0 as const, label: 'Off' },
                { ms: 500 as const, label: '0.5s' },
                { ms: 800 as const, label: '0.8s' },
                { ms: 1200 as const, label: '1.2s' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.ms}
                type="button"
                className={`chip ${
                  settings.aacLibrary.prefs.dwellMs === opt.ms ? 'is-active' : ''
                }`}
                onClick={() => {
                  updateSettings({
                    aacLibrary: {
                      ...settings.aacLibrary,
                      prefs: {
                        ...settings.aacLibrary.prefs,
                        dwellMs: opt.ms,
                      },
                    },
                  })
                  setSaved(
                    opt.ms === 0
                      ? 'Dwell activation off.'
                      : `Dwell activation set to ${opt.ms}ms.`,
                  )
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Link to="/" className="btn btn-secondary" style={{ marginTop: '0.5rem' }}>
            Open Talk board
          </Link>
        </article>

        <article className="dash-card security-card" data-testid="strict-lock-card">
          <h2>Strict lock mode</h2>
          <p className="fine-print">{STRICT_LOCK_HONEST_COPY}</p>
          <p className="fine-print">{pinCap.guidance}</p>
          <p className="fine-print">
            Status:{' '}
            <strong data-testid="strict-lock-status">
              {isStrictLockEnabled() || settings.aacLibrary.prefs.strictLockMode
                ? 'On'
                : 'Off'}
            </strong>
            . Exit later from Talk by pressing and holding the padlock, then entering your PIN (or
            recovery code). The math gate alone is not enough.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="strict-lock-enable-open"
            disabled={isStrictLockEnabled() || settings.aacLibrary.prefs.strictLockMode}
            onClick={() => setShowStrictLockEnable(true)}
          >
            Enable strict lock…
          </button>
        </article>

        <article className="dash-card security-card">
          <h2>Home-screen / Guided Access kit</h2>
          <p className="fine-print">
            Lock Soft Steps to Talk: Home Screen install + iOS Guided Access / Android screen pin +
            soft in-app kiosk. Soft Steps cannot replace MDM. For a stronger in-app lock, use Strict
            lock mode above — still pair with OS Guided Access / pinning.
          </p>
          <p className="ga-status-row">
            Status:{' '}
            {gaStatus?.available ? (
              <span className={`ga-badge ${gaStatus.enabled ? 'is-on' : 'is-off'}`}>
                Guided Access {gaStatus.enabled ? 'On' : 'Off'}
              </span>
            ) : (
              <span className="ga-badge is-unknown">
                {gaStatus?.platform === 'ios'
                  ? 'Unavailable in this build — rebuild iOS app for live status'
                  : 'Open kit for iPad / Android steps'}
              </span>
            )}
          </p>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.lockToTalkOnLaunch}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      lockToTalkOnLaunch: e.target.checked,
                      boardLocked: e.target.checked ? true : settings.aacLibrary.prefs.boardLocked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Lock-to-Talk launch on — Talk opens locked.'
                    : 'Lock-to-Talk launch off.',
                )
              }}
            />
            Lock to Talk on launch
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={settings.aacLibrary.prefs.softKioskEnabled}
              onChange={(e) => {
                updateSettings({
                  aacLibrary: {
                    ...settings.aacLibrary,
                    prefs: {
                      ...settings.aacLibrary.prefs,
                      softKioskEnabled: e.target.checked,
                    },
                  },
                })
                setSaved(
                  e.target.checked
                    ? 'Soft kiosk on — casual Back is trapped while locked.'
                    : 'Soft kiosk off.',
                )
              }}
            />
            Soft kiosk (reduce accidental Back while locked)
          </label>
          <button type="button" className="btn btn-primary" onClick={() => setShowGaGuide(true)}>
            Open lock kit (iOS / Android / in-app)
          </button>
        </article>

        <article className="dash-card security-card" data-testid="security-destructive-card">
          <h2>Security & privacy</h2>
          <p>
            Soft Steps is a one-time $9.99 (USD) paid download with no in-app purchases or
            subscriptions, and never collects payments inside the app. AAC and profile data stays on
            this device unless you export a backup yourself.
          </p>
          <p className="fine-print">{SOFT_GATE_HONEST_COPY}</p>
          <p className="fine-print" data-testid="device-lock-copy">
            {DEVICE_LOCK_COPY}
          </p>
          <p className="fine-print">
            Grown-ups locks again when Soft Steps goes to the background or the screen locks. Talk
            stays open.
          </p>
          <SecureStoragePanel />
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => requestPrivacyGate(() => navigate('/privacy'))}
          >
            Privacy for stores
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              requestPrivacyGate(() => {
                window.open(
                  'https://github.com/1988Mufasa/soft-steps/issues',
                  '_blank',
                  'noopener,noreferrer',
                )
              })
            }
          >
            Support / feedback
          </button>
          <div className="confirm-row" style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-ghost"
              data-testid="reset-vocabulary"
              onClick={() => {
                const gate = requestDestructive(
                  'reset-vocabulary',
                  () => {
                    updateSettings({
                      aacLibrary: createDefaultAacLibrary(),
                      customAacCards: [],
                    })
                    purgeBoardSideData()
                    setSaved('AAC vocabulary reset to Soft Steps defaults (4×4 core unchanged).')
                  },
                  { confirmLabel: 'Reset vocabulary' },
                )
                if (!gate.ok) setSaved(gate.reason)
              }}
            >
              Reset AAC vocabulary…
            </button>
          </div>
        </article>
      </div>

      {showGaGuide ? (
        <GuidedAccessGuide
          onClose={() => setShowGaGuide(false)}
          allowPreferenceEdits
          lockToTalkOnLaunch={settings.aacLibrary.prefs.lockToTalkOnLaunch}
          softKioskEnabled={settings.aacLibrary.prefs.softKioskEnabled}
          onLockToTalkChange={(on) => {
            updateSettings({
              aacLibrary: {
                ...settings.aacLibrary,
                prefs: {
                  ...settings.aacLibrary.prefs,
                  lockToTalkOnLaunch: on,
                  boardLocked: on ? true : settings.aacLibrary.prefs.boardLocked,
                },
              },
            })
          }}
          onSoftKioskChange={(on) => {
            updateSettings({
              aacLibrary: {
                ...settings.aacLibrary,
                prefs: { ...settings.aacLibrary.prefs, softKioskEnabled: on },
              },
            })
          }}
          onEnableLockNow={() => {
            updateSettings({
              aacLibrary: {
                ...settings.aacLibrary,
                prefs: { ...settings.aacLibrary.prefs, boardLocked: true },
              },
            })
            setShowGaGuide(false)
            setSaved('Talk locked — unlock with the math gate.')
            navigate('/')
          }}
        />
      ) : null}
      {showStrictLockEnable ? (
        <StrictLockEnableModal
          onCancel={() => setShowStrictLockEnable(false)}
          onEnabled={() => {
            updateSettings({
              aacLibrary: {
                ...settings.aacLibrary,
                prefs: {
                  ...settings.aacLibrary.prefs,
                  strictLockMode: true,
                  boardLocked: true,
                  softKioskEnabled: true,
                  lockToTalkOnLaunch: true,
                },
              },
            })
            setShowStrictLockEnable(false)
            setSaved('Strict lock on — Talk only until long-press + PIN or recovery code.')
            navigate('/')
          }}
        />
      ) : null}
      {privacyGateModal}
      {destructiveModal}
      {plaintextExportModal}

      {saved ? (
        <p className="save-toast" role="status">
          {saved}
        </p>
      ) : null}
    </section>
  )
}
