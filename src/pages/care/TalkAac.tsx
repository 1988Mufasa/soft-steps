import { isSecureStorageLocked } from '../../security/secureStorage'
import { downloadText } from '../../utils/backup'
import { forgetRollbackCopy } from '../../utils/localDataCleanup'
import { useOnBackgroundLock } from '../../hooks/useCaregiverSession'
import { PinGate } from '../../components/PinGate'
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { useNavigate } from 'react-router-dom'
import {
  speakAacButton,
  speakAacSentencePreferBank,
  speakAboutMe,
  speakAttention,
} from '../../audio/aacSpeech'
import {
  speakPhonics,
  speakText as speakCalm,
  warmSpeechEngine,
  type PhonicsProgress,
} from '../../audio/calmAudio'
import { pickVoiceForBand, pickVoiceForRegion, prosodyForVoiceBand } from '../../audio/voices'
import { AacBoardLock } from '../../components/AacBoardLock'
import { StrictLockExitModal } from '../../components/StrictLockExitModal'
import { AacFirstThenBar } from '../../components/AacFirstThenBar'
import { AacContextBar } from '../../components/AacContextBar'
import { AacGestaltBar } from '../../components/AacGestaltBar'
import { AacPhrasesBar } from '../../components/AacPhrasesBar'
import { AacFloorHoldBar } from '../../components/AacFloorHoldBar'
import { AacEmergencyCard } from '../../components/AacEmergencyCard'
import { AacKeyboard } from '../../components/AacKeyboard'
import { AacMoodSwitch } from '../../components/AacMoodSwitch'
import { AacScanController } from '../../components/AacScanController'
import { AacTalkSurfaceSwitch } from '../../components/AacTalkSurfaceSwitch'

/** First-paint Talk stays lean — grown-up / alternate surfaces load on demand. */
const AacAdminPortal = lazy(() =>
  import('../../components/AacAdminPortal').then((m) => ({ default: m.AacAdminPortal })),
)
const AacAccessPanel = lazy(() =>
  import('../../components/AacAccessPanel').then((m) => ({ default: m.AacAccessPanel })),
)
const AacAdvocacyStrip = lazy(() =>
  import('../../components/AacAdvocacyStrip').then((m) => ({ default: m.AacAdvocacyStrip })),
)
const AacBigGridOverlay = lazy(() =>
  import('../../components/AacBigGridOverlay').then((m) => ({ default: m.AacBigGridOverlay })),
)
const AacBodyCheck = lazy(() =>
  import('../../components/AacBodyCheck').then((m) => ({ default: m.AacBodyCheck })),
)
const AacDeviceStatus = lazy(() =>
  import('../../components/AacDeviceStatus').then((m) => ({ default: m.AacDeviceStatus })),
)
const AacEditModeDrawer = lazy(() =>
  import('../../components/AacEditModeDrawer').then((m) => ({ default: m.AacEditModeDrawer })),
)
const AacFindStrip = lazy(() =>
  import('../../components/AacFindStrip').then((m) => ({ default: m.AacFindStrip })),
)
const AacMessageHistoryPanel = lazy(() =>
  import('../../components/AacMessageHistoryPanel').then((m) => ({
    default: m.AacMessageHistoryPanel,
  })),
)
const AacPartnerModelReplay = lazy(() =>
  import('../../components/AacPartnerModelReplay').then((m) => ({
    default: m.AacPartnerModelReplay,
  })),
)
const AacPersonalizationCard = lazy(() =>
  import('../../components/AacPersonalizationCard').then((m) => ({
    default: m.AacPersonalizationCard,
  })),
)
const AacProgressView = lazy(() =>
  import('../../components/AacProgressView').then((m) => ({ default: m.AacProgressView })),
)
const AacQrSharePanel = lazy(() =>
  import('../../components/AacQrSharePanel').then((m) => ({ default: m.AacQrSharePanel })),
)
const AacQuickEditPanel = lazy(() =>
  import('../../components/AacQuickEditPanel').then((m) => ({ default: m.AacQuickEditPanel })),
)
const AacRegulationBoard = lazy(() =>
  import('../../components/AacRegulationBoard').then((m) => ({ default: m.AacRegulationBoard })),
)
const AacScriptsPanel = lazy(() =>
  import('../../components/AacScriptsPanel').then((m) => ({ default: m.AacScriptsPanel })),
)
const AacSnapAddWizard = lazy(() =>
  import('../../components/AacSnapAddWizard').then((m) => ({ default: m.AacSnapAddWizard })),
)
const AacSpeechMapPanel = lazy(() =>
  import('../../components/AacSpeechMapPanel').then((m) => ({ default: m.AacSpeechMapPanel })),
)
const AacSymbolSearchPanel = lazy(() =>
  import('../../components/AacSymbolSearchPanel').then((m) => ({
    default: m.AacSymbolSearchPanel,
  })),
)
const AacTuningAccessDrawer = lazy(() =>
  import('../../components/AacTuningAccessDrawer').then((m) => ({
    default: m.AacTuningAccessDrawer,
  })),
)
const AacVoiceBankModal = lazy(() =>
  import('../../components/AacVoiceBankModal').then((m) => ({ default: m.AacVoiceBankModal })),
)
const AacVsdPanel = lazy(() =>
  import('../../components/AacVsdPanel').then((m) => ({ default: m.AacVsdPanel })),
)
const AacWordFormsPopover = lazy(() =>
  import('../../components/AacWordFormsPopover').then((m) => ({
    default: m.AacWordFormsPopover,
  })),
)
const GuidedAccessGuide = lazy(() =>
  import('../../components/GuidedAccessGuide').then((m) => ({ default: m.GuidedAccessGuide })),
)
const GuidedSetupChecklist = lazy(() =>
  import('../../components/GuidedSetupChecklist').then((m) => ({
    default: m.GuidedSetupChecklist,
  })),
)
const ParentalGateModal = lazy(() =>
  import('../../components/ParentalGateModal').then((m) => ({ default: m.ParentalGateModal })),
)
import { readCiScreenshotTarget } from '../../ciScreenshot'
import {
  phraseFromButtons,
  QUICKFIRES,
  uid,
  type AacSavedPhrase,
  type AacScriptLine,
} from '../../data/aacExtras'
import {
  AAC_BOARD_CONTEXTS,
  AAC_MASTER_COLS,
  AAC_MASTER_ROWS,
  buttonsForCategory,
  coreButtonsInViewport,
  fitzgeraldTileStyle,
  fringeCategories,
  mergeAacLibrary,
  resolveAacVisual,
  type AacBoardContextId,
  type AacBoardTarget,
  type AacButton,
  type AacCategory,
  type AacPrefs,
  type AacQuickTalkWord,
  type AacSensoryTheme,
} from '../../data/aacPresets'
import type { BodyCheckItem } from '../../data/aacBodyCheck'
import { wordFormsFor } from '../../data/aacWordForms'
import {
  appendMessageHistory,
  clearMessageHistory,
  loadMessageHistory,
  saveMessageHistory,
  setMessageHistoryPaused,
  type AacMessageHistoryState,
} from '../../data/aacMessageHistory'
import { PEER_SOCIAL_PACKS } from '../../data/aacPeerPacks'
import { applyMaskPreset, type AacMaskPresetId } from '../../data/aacMaskPresets'
import {
  endAacSession,
  loadAacProgress,
  recordChildWordTap,
  recordSpeakPress,
  saveAacProgress,
  startAacSession,
  type AacProgressState,
} from '../../data/aacProgress'
import {
  shouldShowGuidedAccessPrompt,
  shouldShowPersonalizationPrompt,
  shouldShowTuningAccessPrompt,
} from '../../data/aacContextualPrompts'
import {
  applyMoodBoardToLibrary,
  clearMoodBoard,
  getMoodBoard,
  normalizeMoodBoardId,
  type AacEmergencyPhrase,
  type AacMoodBoardId,
} from '../../data/aacMoodBoards'
import { normalizeTalkSurface, type AacTalkSurface } from '../../data/aacOnboardingPresets'
import { profileKindFromAge } from '../../data/aacProfileChrome'
import type { AacQuickPhrase, AacQuickPhraseBankId } from '../../data/aacQuickPhraseBanks'
import {
  shouldShowSymbol,
  typedPhraseChips,
  typedWordChip,
} from '../../data/aacTypedChip'
import { useAacDailyUseTracker } from '../../hooks/useAacDailyUseTracker'
import {
  resolveAacLabel,
  type AacBoardLang,
} from '../../data/aacI18n'
import { AAC_REACTIONS, playReaction } from '../../data/aacReactions'
import { activeCoachingWordIds, AAC_COACHING_PROMPTS } from '../../data/aacCoaching'
import {
  appendPartnerModel,
  clearPartnerModelLog,
  loadPartnerModelLog,
  type AacPartnerModelEntry,
  type AacPartnerModelLogState,
} from '../../data/aacPartnerModelLog'
import { normalizeKidAacVoice } from '../../data/aacProfileVoice'
import {
  AAC_ROUTINE_PACKS,
  routinePackById,
  type AacRoutinePackId,
} from '../../data/aacRoutinePacks'
import { appendUsageEvent, type AacUsageEvent } from '../../data/aacUsage'
import { keepLocalRecentPhrases, sanitizeAacLibraryForExport } from '../../utils/aacExportSanitize'
import {
  PARTNER_ROUTINES,
  prosodyOverrides,
  uidTherapist,
  type AacContextSuggestion,
  type AacGestalt,
  type AacProsodyMood,
  type AacSpeechMapEntry,
} from '../../data/aacTherapist'
import type { MulberrySymbolMeta } from '../../data/mulberrySymbols'
import { useAacTouch } from '../../hooks/useAacTouch'
import { useApp } from '../../store/AppContext'
import {
  isParentSessionValid,
  openTalkCaregiverSession,
} from '../../security/parentSession'
import {
  isStrictLockEnabled,
  loadStrictLockState,
} from '../../security/strictLockMode'
import { assertDestructiveAllowed } from '../../security/destructiveActions'
import { useDestructiveConfirm } from '../../hooks/useDestructiveConfirm'
import {
  ackStorageWarn,
  clearBoardDraft,
  consumeCrashPending,
  estimateStoragePressure,
  formatBytes,
  loadBoardDraft,
  markCrashPending,
  saveBoardDraft,
  storageWarnAcked,
  type StoragePressure,
} from '../../utils/aacBoardAutosave'
import { probeSpeechSynthesis } from '../../audio/calmAudio'
import {
  canActDuringCooldown,
  effectiveSameTileCooldownMs,
} from '../../utils/aacTapCooldown'
import { precacheMulberryFirstRun } from '../../utils/mulberryPrecache'
import { setKeepAwake } from '../../mobile'
import { requestPlaceDetectionPermission } from '../../native/geolocation'
const AacSetup = lazy(() =>
  import('./AacSetup').then((m) => ({ default: m.AacSetup })),
)

/**
 * Soft Steps primary interface — AAC communication board for autistic / non-verbal kids.
 * Topics stay communication & regulation only (no learning games).
 */
export function TalkAac() {
  const navigate = useNavigate()
  const { settings, updateSettings, activeProfile, checkPin } = useApp()
  const { requestDestructive, destructiveModal } = useDestructiveConfirm()
  const library = settings.aacLibrary
  const prefs = library.prefs
  const strictLock = isStrictLockEnabled() || prefs.strictLockMode
  const locked = prefs.boardLocked || strictLock
  const [strictExitOpen, setStrictExitOpen] = useState(false)
  const fringe = useMemo(() => fringeCategories(library), [library])
  const coreButtons = useMemo(() => coreButtonsInViewport(library), [library])

  const [stack, setStack] = useState<BoardPage[]>(['core'])
  const page = stack[stack.length - 1]
  const folderId = page.startsWith('folder:') ? page.slice('folder:'.length) : null
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [findStripOpen, setFindStripOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [voiceBankOpen, setVoiceBankOpen] = useState(false)
  const [msgHistory, setMsgHistory] = useState<AacMessageHistoryState>(() =>
    loadMessageHistory(settings.activeProfileId),
  )
  const [speechMapOpen, setSpeechMapOpen] = useState(false)
  const [accessOpen, setAccessOpen] = useState(false)
  const [partnerGate, setPartnerGate] = useState<'enter' | 'exit' | null>(null)
  const [gpsGate, setGpsGate] = useState(false)
  const [qrShareOpen, setQrShareOpen] = useState(false)
  const [peerPackId, setPeerPackId] = useState<string | null>(null)
  const [quickEditOpen, setQuickEditOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [snapAddOpen, setSnapAddOpen] = useState(false)
  const [snapAddPhotoFirst, setSnapAddPhotoFirst] = useState(false)
  const [editModeOpen, setEditModeOpen] = useState(false)
  const [tuningOpen, setTuningOpen] = useState(false)
  const [tuningAsPrompt, setTuningAsPrompt] = useState(false)
  const [guidedAccessOpen, setGuidedAccessOpen] = useState(false)
  /** True only after Edit Mode (already math-gated) opens the kit — lock-attempt tips stay read-only. */
  const [guidedAccessCanEdit, setGuidedAccessCanEdit] = useState(false)
  const [quickEditGate, setQuickEditGate] = useState(false)
  const [gateTarget, setGateTarget] = useState<
    | 'quick'
    | 'admin'
    | 'snap'
    | 'edit'
    | 'tuning'
    | 'context'
    | 'voice'
    | 'draft'
    | 'find'
    | 'vsd'
  >('quick')
  const [vsdOpen, setVsdOpen] = useState(false)
  const [fatigueActive, setFatigueActive] = useState(false)
  const [phonicsHl, setPhonicsHl] = useState<PhonicsProgress | null>(null)
  const [progressOpen, setProgressOpen] = useState(false)
  const [aacProgress, setAacProgress] = useState<AacProgressState>(() =>
    loadAacProgress(
      settings.activeProfileId,
      settings.ageBand === 'adult' ? '5-6' : settings.ageBand,
    ),
  )
  const profileKind = profileKindFromAge(settings.ageBand)
  const { noteSpokenSentence } = useAacDailyUseTracker({
    profileId: settings.activeProfileId,
    ageSetting: settings.ageBand,
    enabled: true,
  })
  const [routinePackId, setRoutinePackId] = useState<AacRoutinePackId | null>(null)
  const [symbolSearchOpen, setSymbolSearchOpen] = useState(false)
  const [partnerReplayOpen, setPartnerReplayOpen] = useState(false)
  const [partnerLog, setPartnerLog] = useState<AacPartnerModelLogState>(() =>
    loadPartnerModelLog(settings.activeProfileId),
  )
  const [storagePressure, setStoragePressure] = useState<StoragePressure | null>(null)
  const [showStorageWarn, setShowStorageWarn] = useState(false)
  const [draftOffer, setDraftOffer] = useState<ReturnType<typeof loadBoardDraft>>(null)
  const missBurst = useRef<{ at: number; n: number }>({ at: 0, n: 0 })
  const maskPaintRef = useRef(false)
  const partnerBufferRef = useRef<{ labels: string[]; buttonIds: string[] }>({
    labels: [],
    buttonIds: [],
  })
  const partnerFlushTimer = useRef<number | null>(null)
  const autosaveTimer = useRef<number | null>(null)
  const sessionRef = useRef<{
    id: string
    startedAt: number
    taps: number
    unique: Set<string>
    spoke: number
  } | null>(null)
  const paintMaskIfDragging = (btnId: string) => {
    if (!prefs.maskPaintMode || !maskPaintRef.current || prefs.activeMoodBoardId) return
    const btn = library.buttons.find((b) => b.id === btnId)
    if (!btn || btn.masked) return
    updateSettings({
      aacLibrary: {
        ...library,
        buttons: library.buttons.map((b) =>
          b.id === btnId ? { ...b, masked: true } : b,
        ),
      },
    })
  }

  const fatigueOn =
    prefs.fatigueAssistManual === true ||
    (prefs.fatigueAssistManual == null && prefs.fatigueAssistAuto && fatigueActive)
  const effectivePrefs: AacPrefs = useMemo(
    () =>
      fatigueOn
        ? {
            ...prefs,
            // Widen targets + soft edge pad — never rearrange slots; never enable dwell from off.
            edgeDeadZonePx: Math.max(prefs.edgeDeadZonePx, 24) as AacPrefs['edgeDeadZonePx'],
            dwellMs: (prefs.dwellMs > 0 ? Math.max(prefs.dwellMs, 500) : 0) as AacPrefs['dwellMs'],
            touchDelayMs: (prefs.touchDelayMs === 0
              ? 200
              : prefs.touchDelayMs) as AacPrefs['touchDelayMs'],
            largeButtons: true,
          }
        : prefs,
    [fatigueOn, prefs],
  )

  const boardLang: AacBoardLang = prefs.boardLang === 'es' ? 'es' : 'en'
  const ttsLang = boardLang === 'es' ? 'es-ES' : 'en-US'
  const ageVoiceUri = useMemo(() => {
    const region = prefs.voiceRegion ?? 'auto'
    if (region !== 'auto') return pickVoiceForRegion(region, prefs.voiceAgeBand)?.voiceURI
    return pickVoiceForBand(prefs.voiceAgeBand, boardLang)?.voiceURI
  }, [prefs.voiceRegion, prefs.voiceAgeBand, boardLang])

  const ageVoice = () => ageVoiceUri

  const kidVoice = useMemo(
    () =>
      normalizeKidAacVoice(activeProfile?.aacVoice, {
        speechRate: prefs.speechRate,
        speechVolume: prefs.speechVolume,
      }),
    [activeProfile?.aacVoice, prefs.speechRate, prefs.speechVolume],
  )

  /** Speak path uses per-profile rate/volume; motor prefs stay on effectivePrefs. */
  const speakPrefs: AacPrefs = useMemo(
    () => ({
      ...effectivePrefs,
      speechRate: kidVoice.speechRate,
      speechVolume: kidVoice.speechVolume,
    }),
    [effectivePrefs, kidVoice.speechRate, kidVoice.speechVolume],
  )

  const flushPartnerBuffer = () => {
    const buf = partnerBufferRef.current
    if (!buf.labels.length) return
    const next = appendPartnerModel(
      settings.activeProfileId,
      buf.labels,
      buf.buttonIds,
    )
    partnerBufferRef.current = { labels: [], buttonIds: [] }
    setPartnerLog(next)
  }

  const queuePartnerModelTap = (label: string, buttonId: string) => {
    if (!prefs.modelMode && !prefs.partnerModelEnabled) return
    partnerBufferRef.current = {
      labels: [...partnerBufferRef.current.labels, label].slice(-16),
      buttonIds: [...partnerBufferRef.current.buttonIds, buttonId].slice(-16),
    }
    if (partnerFlushTimer.current != null) window.clearTimeout(partnerFlushTimer.current)
    partnerFlushTimer.current = window.setTimeout(() => {
      flushPartnerBuffer()
      partnerFlushTimer.current = null
    }, 2800)
  }

  // Keep local AAC progress + message history in sync with active child profile
  useEffect(() => {
    setMsgHistory(loadMessageHistory(settings.activeProfileId))
    setPartnerLog(loadPartnerModelLog(settings.activeProfileId))
  }, [settings.activeProfileId])

  // Simulator CI: show Adult Communication Lock math gate for screenshots (no product change).
  useEffect(() => {
    if (readCiScreenshotTarget() !== 'gate') return
    if (!prefs.boardLocked) {
      updateSettings({
        aacLibrary: {
          ...library,
          prefs: { ...prefs, boardLocked: true },
        },
      })
    }
    setCiMathGateOpen(true)
    // one-shot for CI launch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Lock-to-Talk launch + crash draft recovery + Mulberry precache + storage check
  useEffect(() => {
    if (prefs.lockToTalkOnLaunch && !prefs.boardLocked) {
      updateSettings({
        aacLibrary: {
          ...library,
          prefs: { ...prefs, boardLocked: true },
        },
      })
    }
    if (consumeCrashPending() && !isSecureStorageLocked()) {
      const draft = loadBoardDraft()
      if (
        draft &&
        draft.profileId === settings.activeProfileId &&
        Date.now() - draft.savedAt < 1000 * 60 * 60 * 12
      ) {
        setDraftOffer(draft)
      }
    }
    void precacheMulberryFirstRun()
    void setKeepAwake(true)
    warmSpeechEngine()
    void probeSpeechSynthesis().then((probe) => {
      if (!probe.available) {
        console.info('[soft-steps] TTS unavailable — banked clips still work.', probe.note)
      }
    })
    void estimateStoragePressure(library).then((p) => {
      setStoragePressure(p)
      if (p.warning && !storageWarnAcked()) setShowStorageWarn(true)
    })
    const warmOnGesture = () => warmSpeechEngine()
    window.addEventListener('pointerdown', warmOnGesture, { once: true, passive: true })
    return () => window.removeEventListener('pointerdown', warmOnGesture)
    // one-shot on mount / profile change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.activeProfileId])

  // Crash-safe debounced board autosave
  useEffect(() => {
    if (autosaveTimer.current != null) window.clearTimeout(autosaveTimer.current)
    autosaveTimer.current = window.setTimeout(() => {
      saveBoardDraft(settings.activeProfileId, library)
      void estimateStoragePressure(library).then((p) => {
        setStoragePressure(p)
        if (p.warning && !storageWarnAcked()) setShowStorageWarn(true)
      })
    }, 900)
    const onHide = () => {
      saveBoardDraft(settings.activeProfileId, library)
      markCrashPending()
    }
    window.addEventListener('pagehide', onHide)
    const onVis = () => {
      if (document.visibilityState === 'hidden') onHide()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      if (autosaveTimer.current != null) window.clearTimeout(autosaveTimer.current)
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [library, settings.activeProfileId])

  // Soft kiosk — trap casual Back / Escape while locked (always on in strict lock)
  useEffect(() => {
    const kioskOn = locked && (prefs.softKioskEnabled || strictLock)
    if (!kioskOn) return
    const push = () => {
      try {
        window.history.pushState({ softKiosk: 1 }, '', window.location.href)
      } catch {
        /* ignore */
      }
    }
    push()
    const onPop = () => {
      push()
    }
    const onKey = (e: KeyboardEvent) => {
      // Reduce accidental exits to browser chrome / video tabs
      if (e.key === 'Escape' || e.key === 'BrowserBack' || (e.altKey && e.key === 'ArrowLeft')) {
        e.preventDefault()
        e.stopPropagation()
        push()
      }
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [locked, prefs.softKioskEnabled, strictLock])

  // Keep prefs.strictLockMode + boardLocked aligned with persisted strict-lock store
  useEffect(() => {
    const enabled = isStrictLockEnabled()
    if (enabled && (!prefs.strictLockMode || !prefs.boardLocked)) {
      updateSettings({
        aacLibrary: {
          ...library,
          prefs: { ...library.prefs, strictLockMode: true, boardLocked: true },
        },
      })
    } else if (!enabled && prefs.strictLockMode) {
      updateSettings({
        aacLibrary: {
          ...library,
          prefs: { ...library.prefs, strictLockMode: false },
        },
      })
    }
    // Close grown-up surfaces if strict lock engages
    if (enabled) {
      setMenuOpen(false)
      setShowParentGate(false)
      setEditModeOpen(false)
      setQuickEditOpen(false)
      setAdminOpen(false)
      setStrictExitOpen(false)
    }
    void loadStrictLockState()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync on mount / lock flips only
  }, [strictLock])

  // Backgrounding ends the grown-up session: close caregiver tools, leave Talk as it is.
  useOnBackgroundLock(() => {
    setEditModeOpen(false)
    setQuickEditOpen(false)
    setAdminOpen(false)
    setSnapAddOpen(false)
    setSnapAddPhotoFirst(false)
    setQrShareOpen(false)
    setSpeechMapOpen(false)
    setAccessOpen(false)
    setTuningOpen(false)
    setTuningAsPrompt(false)
    setHistoryOpen(false)
    setVoiceBankOpen(false)
    setSymbolSearchOpen(false)
    setPartnerReplayOpen(false)
    setContextGate(false)
    setGuidedAccessCanEdit(false)
  })

  useEffect(() => {
    const next = loadAacProgress(settings.activeProfileId, settings.ageBand)
    setAacProgress(next)
    const started = startAacSession(next)
    sessionRef.current = {
      id: started.sessionId,
      startedAt: Date.now(),
      taps: 0,
      unique: new Set(),
      spoke: 0,
    }
    return () => {
      flushPartnerBuffer()
      const s = sessionRef.current
      if (!s) return
      const ended = endAacSession(loadAacProgress(settings.activeProfileId, settings.ageBand), {
        id: s.id,
        startedAt: s.startedAt,
        taps: s.taps,
        uniqueWords: s.unique.size,
        spokeSentences: s.spoke,
      })
      saveAacProgress(ended)
      sessionRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- flush uses latest buffer
  }, [settings.activeProfileId, settings.ageBand])

  const ttsOpts = (opts?: { babble?: boolean; full?: boolean }) => {
    const bandProsody = prosodyForVoiceBand(speakPrefs.voiceAgeBand)
    const pitch = Math.max(speakPrefs.speechPitch, bandProsody.pitch * 0.92)
    const rate = Math.min(speakPrefs.speechRate, bandProsody.rate * 1.05)
    const mood = prosodyOverrides(speakPrefs.prosodyMood ?? 'neutral', pitch, rate)
    const dampen =
      speakPrefs.stimDampening !== 'off' &&
      (speakPrefs.babbleMode || locked || speakPrefs.stimDampening === 'strong')
    const babble =
      (Boolean(opts?.babble ?? speakPrefs.babbleMode) || dampen) && !opts?.full
    const babbleCap = speakPrefs.stimDampening === 'strong' ? 0.22 : 0.35
    const vol = speakPrefs.speechVolume ?? 1
    return {
      pitch: mood.pitch,
      rate: mood.rate,
      forceFullVolume: Boolean(opts?.full) || speakPrefs.classroomVolumeBoost,
      volume:
        opts?.full || speakPrefs.classroomVolumeBoost
          ? 1
          : babble
            ? Math.min(babbleCap, Math.min(mood.volume, vol))
            : Math.min(mood.volume, vol),
      lang: ttsLang,
      voiceURI: ageVoice(),
    }
  }

  const speakBoard = (
    text: string,
    opts?: { babble?: boolean; full?: boolean; phonics?: boolean },
  ) => {
    if (
      opts?.phonics ||
      (prefs.phonicsEnabled && !opts?.full && text.trim().split(/\s+/).length === 1)
    ) {
      speakPhonics(text, settings.sensory.soundOn, ttsOpts(opts), (p) => {
        if (p.phase === 'done') setPhonicsHl(null)
        else setPhonicsHl(p)
      })
      return
    }
    setPhonicsHl(null)
    speakCalm(text, settings.sensory.soundOn, ttsOpts(opts))
  }

  const noteMiss = () => {
    if (!prefs.fatigueAssistAuto || prefs.fatigueAssistManual === false) return
    const now = Date.now()
    if (now - missBurst.current.at > 20_000) missBurst.current = { at: now, n: 0 }
    missBurst.current.n += 1
    missBurst.current.at = now
    if (missBurst.current.n >= 5) setFatigueActive(true)
  }

  const noteSuccessTap = () => {
    if (!fatigueActive) return
    missBurst.current = { at: Date.now(), n: Math.max(0, missBurst.current.n - 2) }
    if (missBurst.current.n <= 0 && prefs.fatigueAssistManual == null) {
      setFatigueActive(false)
    }
  }


  const partnerRoutine = PARTNER_ROUTINES.find((r) => r.id === prefs.partnerRoutineId)
  const partnerPath =
    prefs.partnerRoutineId === 'custom' || !partnerRoutine?.path.length
      ? library.partnerModelPath
      : partnerRoutine.path
  const visiblePartnerPath = partnerPath.filter((id) => {
    const btn = library.buttons.find((b) => b.id === id)
    return Boolean(btn && !btn.masked && !btn.hidden)
  })
  const coachingWords = useMemo(
    () => activeCoachingWordIds(prefs.coachingPromptId, prefs.coachingStartedAt),
    [prefs.coachingPromptId, prefs.coachingStartedAt],
  )

  const logUsage = (
    kind: AacUsageEvent['kind'],
    label: string,
    buttonId?: string,
  ) => {
    if (prefs.pauseDataLogging) return
    const actor: AacUsageEvent['actor'] =
      prefs.partnerModelEnabled || prefs.modelMode ? 'partner' : 'child'
    updateSettings({
      aacLibrary: {
        ...library,
        usageLog: appendUsageEvent(library.usageLog, {
          kind,
          actor,
          label,
          buttonId,
        }),
      },
    })
  }

  const startCoaching = (promptId: string) => {
    patchPrefs({ coachingPromptId: promptId, coachingStartedAt: Date.now() })
  }

  const applyMask = (id: AacMaskPresetId) => {
    if (prefs.activeMoodBoardId) {
      showCareToast('Switch to Everyday before changing masks')
      return
    }
    updateSettings({
      aacLibrary: {
        ...library,
        buttons: applyMaskPreset(library, id),
      },
    })
  }

  const exportBackup = () => {
    // Admin board-only JSON uses the same sanitize path as encrypted backups.
    const safe = sanitizeAacLibraryForExport(library)
    downloadText(
      `soft-steps-aac-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(safe, null, 2),
      'application/json',
    )
  }

  const goTop = (next: BoardPage) => setStack(next === 'core' ? ['core'] : ['core', next])
  const goTo = (next: BoardPage) =>
    setStack((s) => (next === 'core' ? ['core'] : s[s.length - 1] === next ? s : [...s, next].slice(-8)))
  const goBack = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s))
  const [showParentGate, setShowParentGate] = useState(false)
  const [ciMathGateOpen, setCiMathGateOpen] = useState(false)
  const [message, setMessage] = useState<AacButton[]>([])
  const [glowId, setGlowId] = useState<string | null>(null)
  const [scanHighlightId, setScanHighlightId] = useState<string | null>(null)
  const [partnerStep, setPartnerStep] = useState(0)
  const [formsFor, setFormsFor] = useState<AacButton | null>(null)
  const [bodyOpen, setBodyOpen] = useState(false)
  const [attentionPulse, setAttentionPulse] = useState(false)
  const [contextGate, setContextGate] = useState(false)
  const glowTimer = useRef<number | null>(null)
  const attentionTimer = useRef<number | null>(null)
  /** Anti-stim: last successful tile activation (same-tile cooldown only). */
  const lastTap = useRef<{ id: string; at: number } | null>(null)
  const cooldownClearTimer = useRef<number | null>(null)
  const [cooldownTileId, setCooldownTileId] = useState<string | null>(null)
  const [activeBanner, setActiveBanner] = useState<string | null>(null)
  const bannerTimer = useRef<number | null>(null)
  /** Visible grown-up confirmation (activeBanner is SR-only on the main board). */
  const [careToast, setCareToast] = useState<string | null>(null)
  const careToastTimer = useRef<number | null>(null)
  const showCareToast = (text: string, ms = 4000) => {
    setCareToast(text)
    if (careToastTimer.current) window.clearTimeout(careToastTimer.current)
    careToastTimer.current = window.setTimeout(() => setCareToast(null), ms)
  }

  const needsSetup = !prefs.setupComplete
  const activeContextMeta =
    AAC_BOARD_CONTEXTS.find((c) => c.id === prefs.activeBoardContext) ?? AAC_BOARD_CONTEXTS[0]
  const quickTalk = library.quickTalk
  const showQuickTalk = Boolean(prefs.quickTalkEnabled && quickTalk?.words.length)

  const folderButtons = useMemo(
    () => (folderId ? buttonsForCategory(library, folderId) : []),
    [library, folderId],
  )
  const activeFolder = fringe.find((c) => c.id === folderId)

  const quickfireButtons = useMemo<AacButton[]>(
    () =>
      QUICKFIRES.map((q) => ({
        id: q.id,
        label: q.label,
        speak: q.speak,
        emoji: q.emoji,
        categoryId: 'quickfires',
        partOfSpeech: q.partOfSpeech,
        order: 0,
        source: 'custom' as const,
      })),
    [],
  )

  const fringeWordsForContext = useMemo(() => {
    return library.buttons
      .filter((b) => b.categoryId !== 'core' && !b.folderTile && !b.masked)
      .map((b) => ({
        id: b.id,
        label: b.label,
        speak: b.speak,
        emoji: b.emoji,
        categoryId: String(b.categoryId),
      }))
  }, [library.buttons])

  const searchResults = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q) return []
    const pool = [
      ...coreButtons.filter((b) => !b.masked && !b.folderTile),
      ...fringe.flatMap((c) => buttonsForCategory(library, c.id)),
      // Snap & Add / custom words stay findable even if their folder is age-locked
      ...library.buttons.filter(
        (b) => b.source === 'custom' && !b.masked && !b.hidden && !b.folderTile,
      ),
    ]
    const seen = new Set<string>()
    return pool.filter((b) => {
      if (seen.has(b.id)) return false
      seen.add(b.id)
      const localized = resolveAacLabel(b, boardLang)
      return (
        b.label.toLowerCase().includes(q) ||
        (b.speak ?? '').toLowerCase().includes(q) ||
        localized.label.toLowerCase().includes(q) ||
        localized.speak.toLowerCase().includes(q)
      )
    })
  }, [searchText, coreButtons, fringe, library, boardLang])

  const findHiddenMatchHint = useMemo(() => {
    const q = searchText.trim().toLowerCase()
    if (!q || searchResults.length) return null
    const maskedHit = library.buttons.find(
      (b) =>
        !b.folderTile &&
        (b.masked || b.hidden) &&
        (b.label.toLowerCase().includes(q) || (b.speak ?? '').toLowerCase().includes(q)),
    )
    if (maskedHit) {
      return `“${maskedHit.label}” is hidden at this age level — open Grown-ups → Age level, or unmask in Quick-Edit.`
    }
    const stageHit = library.buttons.find(
      (b) =>
        !b.folderTile &&
        !b.masked &&
        !b.hidden &&
        (b.label.toLowerCase().includes(q) || (b.speak ?? '').toLowerCase().includes(q)),
    )
    if (stageHit) {
      return `“${stageHit.label}” is saved but not on this age board yet — try Ages 7–8+ or Find after raising the age level.`
    }
    return null
  }, [searchText, searchResults.length, library.buttons])

  useEffect(() => {
    const q = searchText.trim()
    if (q.length < 2 || searchResults.length) return
    const t = window.setTimeout(() => {
      logUsage('search-miss', q)
      // Also note masked matches as unmask needs
      const maskedHit = library.buttons.find(
        (b) =>
          b.masked &&
          (b.label.toLowerCase().includes(q.toLowerCase()) ||
            (b.speak ?? '').toLowerCase().includes(q.toLowerCase())),
      )
      if (maskedHit) logUsage('unmask-need', maskedHit.label, maskedHit.id)
    }, 900)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText, searchResults.length])

  useEffect(() => {
    if (!locked) return
    const onPop = () => {
      window.history.pushState(null, '', window.location.href)
    }
    window.history.pushState(null, '', window.location.href)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [locked])

  useEffect(() => {
    setStack(['core'])
  }, [prefs.activeBoardContext])

  const setBoardLocked = (boardLocked: boolean) => {
    updateSettings({
      aacLibrary: {
        ...library,
        prefs: { ...library.prefs, boardLocked },
      },
    })
  }

  const patchPrefs = (patch: Partial<AacPrefs>) => {
    updateSettings({
      aacLibrary: {
        ...library,
        prefs: { ...library.prefs, ...patch },
      },
    })
  }

  const patchContextualPrompts = (patch: Partial<AacPrefs['contextualPrompts']>) => {
    patchPrefs({
      contextualPrompts: {
        ...prefs.contextualPrompts,
        ...patch,
      },
    })
  }

  /** Bump local Speak counter used for one-shot contextual prompts (threshold = 3). */
  const bumpSpokenSentenceCount = () => {
    patchPrefs({ spokenSentenceCount: (prefs.spokenSentenceCount ?? 0) + 1 })
  }

  const openEditMode = () => {
    if (isParentSessionValid() && assertDestructiveAllowed('edit-mode').ok) {
      setEditModeOpen(true)
      return
    }
    setGateTarget('edit')
    setQuickEditGate(true)
  }

  const openTuning = (asPrompt = false) => {
    const run = () => {
      setTuningAsPrompt(asPrompt)
      setTuningOpen(true)
    }
    if (isParentSessionValid()) run()
    else {
      setGateTarget('tuning')
      setQuickEditGate(true)
      if (asPrompt) setTuningAsPrompt(true)
    }
  }

  const talkSurface = normalizeTalkSurface(prefs.talkSurface)
  const showSymbolGrid = talkSurface === 'symbols' || talkSurface === 'mixed'
  const showKeyboard = talkSurface === 'keyboard' || talkSurface === 'mixed'
  const textOnlyIds = prefs.textOnlyButtonIds ?? []

  const setTalkSurface = (next: AacTalkSurface) => {
    patchPrefs({ talkSurface: next })
  }

  const activeMoodId = normalizeMoodBoardId(prefs.activeMoodBoardId)
  const moodMeta = activeMoodId ? getMoodBoard(activeMoodId) : null

  const setMoodBoard = (next: AacMoodBoardId | null) => {
    if (next == null) {
      const restored = clearMoodBoard(
        library,
        prefs.moodMaskSnapshot,
        prefs.moodBoardPrefsSnapshot,
      )
      updateSettings({
        aacLibrary: {
          ...restored,
          prefs: { ...restored.prefs, maskPaintMode: false },
        },
      })
      return
    }
    // Leave any active mood first so a new mood does not stack masks.
    // Missing snapshot (corrupt/legacy) → clearMoodBoard unmasks; better than stacking.
    // Exit mask paint so Everyday snapshot cannot drift while a mood owns masks.
    const base = prefs.activeMoodBoardId
      ? clearMoodBoard(library, prefs.moodMaskSnapshot, prefs.moodBoardPrefsSnapshot)
      : library
    const { library: applied, maskSnapshot, prefsSnapshot } = applyMoodBoardToLibrary(
      base,
      next,
    )
    updateSettings({
      aacLibrary: {
        ...applied,
        prefs: {
          ...applied.prefs,
          maskPaintMode: false,
          // Keep the original Everyday snapshot across mood→mood switches.
          moodMaskSnapshot: prefs.moodMaskSnapshot ?? maskSnapshot,
          moodBoardPrefsSnapshot: prefs.moodBoardPrefsSnapshot ?? prefsSnapshot,
        },
      },
    })
  }

  const speakEmergency = (phrase: AacEmergencyPhrase) => {
    // Emergency card always speaks immediately — never gated by same-tile tap cooldown.
    speakCalm(phrase.speak, settings.sensory.soundOn, ttsOpts({ full: true }))
    noteSpokenSentence()
    bumpSpokenSentenceCount()
  }

  const toggleTextOnlyButton = (buttonId: string) => {
    if (buttonId.startsWith('typed:')) return
    const has = textOnlyIds.includes(buttonId)
    const next = has
      ? textOnlyIds.filter((id) => id !== buttonId)
      : [...textOnlyIds, buttonId].slice(-64)
    patchPrefs({ textOnlyButtonIds: next })
  }

  const commitTypedWord = (word: string) => {
    if (prefs.modelMode || !prefs.messageBar) return
    const chip = typedWordChip(word)
    setMessage((m) => [...m, chip].slice(-16))
  }

  const commitQuickPhrase = (phrase: AacQuickPhrase) => {
    if (prefs.modelMode) return
    speakCalm(phrase.speak, settings.sensory.soundOn, ttsOpts())
    if (prefs.messageBar) {
      const chips = typedPhraseChips(phrase.speak)
      setMessage((m) => [...m, ...chips].slice(-16))
    }
    noteSpokenSentence()
    bumpSpokenSentenceCount()
  }

  const setBoardContext = (activeBoardContext: AacBoardContextId) => {
    patchPrefs({ activeBoardContext })
    setContextGate(false)
    setMessage([])
  }

  const flashGlow = (id: string, label?: string) => {
    setGlowId(id)
    const hold = prefs.strongTapHighlight ? 1400 : 700
    if (glowTimer.current != null) window.clearTimeout(glowTimer.current)
    glowTimer.current = window.setTimeout(() => setGlowId(null), hold)
    if (prefs.strongTapHighlight && label) {
      setActiveBanner(label)
      if (bannerTimer.current != null) window.clearTimeout(bannerTimer.current)
      bannerTimer.current = window.setTimeout(() => setActiveBanner(null), hold)
    }
  }

  const activate = (btn: AacButton, speakOverride?: string, fromFolder = false): boolean => {
    if (prefs.maskPaintMode) {
      if (prefs.activeMoodBoardId) {
        showCareToast('Switch to Everyday before Mask Mode')
        return false
      }
      updateSettings({
        aacLibrary: {
          ...library,
          buttons: library.buttons.map((b) =>
            b.id === btn.id ? { ...b, masked: !b.masked } : b,
          ),
        },
      })
      return false
    }
    if (btn.masked) return false

    // Anti-stimming same-tile cooldown — tiles/keys only.
    // Speak (sentence strip) and the emergency card bypass this lockout entirely.
    const cooldownMs = effectiveSameTileCooldownMs({
      repeatCooldownMs: prefs.repeatCooldownMs,
      stimDampening: prefs.stimDampening,
      boardLocked: locked,
    })
    const now = Date.now()
    if (
      !canActDuringCooldown({
        kind: 'tile',
        lastTap: lastTap.current,
        buttonId: btn.id,
        nowMs: now,
        cooldownMs,
      })
    ) {
      // Anti-stim lockout — not a motor miss (Fatigue Assist uses short/abandoned taps).
      return false
    }
    lastTap.current = { id: btn.id, at: now }
    noteSuccessTap()
    if (cooldownMs > 0) {
      setCooldownTileId(btn.id)
      if (cooldownClearTimer.current != null) window.clearTimeout(cooldownClearTimer.current)
      cooldownClearTimer.current = window.setTimeout(() => {
        setCooldownTileId((id) => (id === btn.id ? null : id))
        cooldownClearTimer.current = null
      }, cooldownMs)
    }

    const localized = resolveAacLabel(btn, boardLang)
    const spoken = (speakOverride || localized.speak || localized.label).trim()
    // Speak first — tap-to-speech latency matters more than glow / progress bookkeeping.
    const banked = library.voiceBank[btn.id]
    const voiceBtn: AacButton =
      banked && !btn.audioDataUrl ? { ...btn, audioDataUrl: banked } : btn
    if (prefs.speakOnTap || prefs.audioLabels || prefs.modelMode) {
      const dampenOn =
        prefs.stimDampening !== 'off' &&
        (prefs.babbleMode || locked || prefs.stimDampening === 'strong')
      const babble = (speakPrefs.babbleMode || dampenOn) && !prefs.modelMode
      // Phonics / explicit form override → TTS. Banked clips always win over OS TTS when present.
      const usePhonics = speakPrefs.phonicsEnabled && !babble && !speakOverride
      const hasBanked = Boolean(voiceBtn.audioDataUrl)
      const forceTts = Boolean(speakOverride) || usePhonics || (boardLang === 'es' && !hasBanked)
      if (forceTts) {
        speakBoard(spoken, { babble, phonics: usePhonics })
      } else {
        speakAacButton(voiceBtn, settings.sensory.soundOn, speakPrefs, {
          babble,
          text: spoken,
          lang: ttsLang,
          voiceURI: ageVoiceUri,
        })
      }
    }
    flashGlow(btn.id, spoken)
    logUsage(
      prefs.regulationMode ? 'regulation' : 'single',
      spoken,
      btn.id,
    )
    // Child progress (local only) — skip partner modeling presses
    if (!prefs.modelMode && !prefs.partnerModelEnabled) {
      setAacProgress((prev) => {
        const next = recordChildWordTap(prev, { buttonId: btn.id, label: spoken })
        saveAacProgress(next)
        return next
      })
      if (sessionRef.current) {
        sessionRef.current.taps += 1
        sessionRef.current.unique.add(btn.id)
      }
    } else {
      queuePartnerModelTap(spoken, btn.id)
    }
    if (prefs.partnerModelEnabled && visiblePartnerPath.length) {
      const path = visiblePartnerPath
      if (btn.id === path[Math.min(partnerStep, path.length - 1)]) {
        setPartnerStep((s) => Math.min(s + 1, path.length))
      }
    }
    if (prefs.modelMode) {
      if (fromFolder && prefs.autoReturnFromFolder) goTop('core')
      return true
    }
    if (prefs.messageBar) {
      const chip: AacButton = speakOverride
        ? { ...btn, label: speakOverride, speak: speakOverride, id: `${btn.id}-form-${speakOverride}` }
        : btn
      setMessage((m) => [...m, chip].slice(-16))
    }
    // Standard AAC: return to core after a folder word so kids can keep building
    if (fromFolder && prefs.autoReturnFromFolder) goTop('core')
    return true
  }

  const targetAvailable = (target?: AacBoardTarget): boolean => {
    if (!target) return false
    if (target === 'lists') return prefs.showFolders && fringe.length > 0
    return fringe.some((c) => `folder:${c.id}` === target)
  }

  const openTarget = (target: AacBoardTarget) => {
    if (!targetAvailable(target)) return
    goTo(target === 'lists' ? 'lists' : (target as BoardPage))
  }

  /** Tap on a Talk tile: speak + strip like a word, then optionally open its linked page. */
  const activateTile = (btn: AacButton, fromFolder = false) => {
    if (btn.masked) return
    if (btn.folderTile) {
      flashGlow(btn.id)
      if (btn.opens) openTarget(btn.opens)
      return
    }
    const ok = activate(btn, undefined, fromFolder)
    if (ok && btn.opens && !fromFolder) openTarget(btn.opens)
  }

  const pushRecentFromMessage = (chips: AacButton[]) => {
    const built = phraseFromButtons(chips)
    if (!built) return
    const entry: AacSavedPhrase = { ...built, id: uid('recent'), savedAt: Date.now() }
    updateSettings({
      aacLibrary: {
        ...library,
        recentPhrases: [entry, ...library.recentPhrases.filter((p) => p.speak !== entry.speak)].slice(
          0,
          12,
        ),
      },
    })
  }

  const speakPhrase = (phrase: AacSavedPhrase) => {
    speakCalm(phrase.speak, settings.sensory.soundOn, ttsOpts())
  }

  const saveCurrentPhrase = () => {
    const built = phraseFromButtons(message)
    if (!built) return
    const entry: AacSavedPhrase = { ...built, id: uid('saved'), savedAt: Date.now() }
    updateSettings({
      aacLibrary: {
        ...library,
        savedPhrases: [entry, ...library.savedPhrases].slice(0, 24),
      },
    })
  }

  const activateQuickTalk = (word: AacQuickTalkWord) => {
    const btn: AacButton = {
      id: word.id,
      label: word.label,
      speak: word.speak || word.label,
      emoji: word.emoji,
      categoryId: 'family',
      partOfSpeech: 'noun',
      order: 0,
      source: 'custom',
    }
    activate(btn)
  }

  const ringAttention = () => {
    setAttentionPulse(true)
    if (attentionTimer.current != null) window.clearTimeout(attentionTimer.current)
    attentionTimer.current = window.setTimeout(() => setAttentionPulse(false), 1200)
    speakAttention(prefs.attentionPhrase, settings.sensory.soundOn, speakPrefs)
  }

  const pickBodyItem = (item: BodyCheckItem) => {
    const btn: AacButton = {
      id: `body-${item.id}`,
      label: item.label,
      speak: item.speak,
      emoji: item.emoji,
      categoryId: 'needs',
      partOfSpeech: item.kind === 'pain' ? 'adjective' : item.kind === 'need' ? 'noun' : 'adjective',
      order: 0,
      source: 'custom',
    }
    flashGlow(btn.id, item.speak)
    speakCalm(item.speak, settings.sensory.soundOn, ttsOpts())
    if (!prefs.modelMode && prefs.messageBar) {
      setMessage((m) => [...m, btn].slice(-16))
    }
    setBodyOpen(false)
  }


  const activateSuggestion = (s: AacContextSuggestion) => {
    if (s.buttonId) {
      const existing = library.buttons.find((b) => b.id === s.buttonId)
      if (existing) {
        activate(existing)
        return
      }
    }
    const btn: AacButton = {
      id: s.id,
      label: s.label,
      speak: s.speak,
      emoji: s.emoji,
      categoryId: 'family',
      partOfSpeech: 'noun',
      order: 0,
      source: 'custom',
      mulberryFile: s.mulberryFile,
    }
    activate(btn)
  }

  const speakGestalt = (g: AacGestalt) => {
    logUsage(g.childChunks?.length ? 'chunk' : 'script', g.speak, g.id)
    speakCalm(g.speak, settings.sensory.soundOn, ttsOpts())
  }

  const addGestaltToStrip = (g: AacGestalt) => {
    if (prefs.modelMode) {
      speakGestalt(g)
      return
    }
    const chip: AacButton = {
      id: g.id,
      label: g.label,
      speak: g.speak,
      emoji: g.emoji,
      categoryId: 'core',
      partOfSpeech: 'social',
      order: 0,
      source: 'custom',
    }
    setMessage((m) => [...m, chip].slice(-16))
    speakGestalt(g)
  }

  const saveStripAsGestalt = () => {
    if (!message.length) return
    const parts = message.map((b) => resolveAacLabel(b, boardLang))
    const speak = parts.map((p) => p.speak).join(' ')
    const label = speak.length > 28 ? `${speak.slice(0, 26)}…` : speak
    const g: AacGestalt = {
      id: uidTherapist('g'),
      label,
      speak,
      emoji: message[0]?.emoji || '💬',
      words: parts.map((p) => p.label),
      savedAt: Date.now(),
    }
    updateSettings({
      aacLibrary: { ...library, gestalts: [g, ...library.gestalts].slice(0, 32) },
    })
  }

  const onSpeechMatched = (entry: AacSpeechMapEntry) => {
    speakCalm(entry.say, settings.sensory.soundOn, ttsOpts())
    if (entry.buttonId) {
      const btn = library.buttons.find((b) => b.id === entry.buttonId)
      if (btn) flashGlow(btn.id, entry.say)
    }
    if (!prefs.modelMode && prefs.messageBar) {
      const chip: AacButton = {
        id: `sm-${entry.id}`,
        label: entry.say,
        speak: entry.say,
        emoji: entry.emoji,
        categoryId: 'core',
        partOfSpeech: 'social',
        order: 0,
        source: 'custom',
      }
      setMessage((m) => [...m, chip].slice(-16))
    }
  }

  const speakMessage = () => {
    if (!message.length || prefs.modelMode) return
    // Sentence Speak always fires immediately — anti-spam cooldown only limits tile re-taps.
    const text = message
      .map((b) => resolveAacLabel(b, boardLang).speak)
      .join(' ')
    // Prefer banked clips per chip when present; Speak stays full room volume
    speakAacSentencePreferBank(message, settings.sensory.soundOn, speakPrefs, library.voiceBank, {
      forceFullVolume: true,
      volume: 1,
      lang: ttsLang,
      voiceURI: ageVoice(),
      resolveText: (b) => resolveAacLabel(b, boardLang).speak,
    })
    pushRecentFromMessage(message)
    setMsgHistory((prev) => {
      const next = appendMessageHistory(prev, {
        text,
        buttonIds: message.map((b) => b.id),
      })
      saveMessageHistory(next)
      return next
    })
    const phraseKey = message.map((b) => b.id).join('+').slice(0, 80)
    setAacProgress((prev) => {
      const next = recordSpeakPress(prev, {
        phraseKey: phraseKey || text.slice(0, 40),
        phraseLabel: text,
      })
      saveAacProgress(next)
      return next
    })
    if (sessionRef.current) sessionRef.current.spoke += 1
    // Caregiver usage log (gated Settings only) — counts only, never shows on Talk
    noteSpokenSentence()
    bumpSpokenSentenceCount()
  }

  const recentWordButtons = useMemo(() => {
    const seen = new Set<string>()
    const out: AacButton[] = []
    const pushBtn = (btn: AacButton | undefined) => {
      if (!btn || btn.masked || btn.folderTile || seen.has(btn.id)) return
      seen.add(btn.id)
      out.push(btn)
    }
    // Recent Speak utterances → match words to board buttons
    for (const entry of msgHistory.entries) {
      for (const id of entry.buttonIds ?? []) {
        pushBtn(library.buttons.find((b) => b.id === id))
        if (out.length >= 16) return out
      }
    }
    // Recent child taps from local progress
    const mastered = Object.values(aacProgress.masteredWords).sort((a, b) => b.lastAt - a.lastAt)
    for (const w of mastered) {
      pushBtn(library.buttons.find((b) => b.id === w.id))
      if (out.length >= 16) break
    }
    return out
  }, [msgHistory.entries, library.buttons, aacProgress.masteredWords])

  // Talk always uses the fixed Fitzgerald 4×4 — never hide core cells via legacy layouts.
  const cols = AAC_MASTER_COLS
  const rows = AAC_MASTER_ROWS


  const openForms = (btn: AacButton) => {
    if (!prefs.wordFormsEnabled || locked) return
    const forms = btn.forms?.length
      ? btn.forms
      : wordFormsFor(btn.id, btn.label, boardLang)
    if (forms.length <= 1) return
    setFormsFor(btn)
  }

  const requestContextSwitch = () => {
    if (locked) return
    if (isParentSessionValid()) {
      setContextGate((v) => !v)
      return
    }
    setGateTarget('context')
    setQuickEditGate(true)
  }

  const requestVoiceBank = () => {
    if (isParentSessionValid()) setVoiceBankOpen(true)
    else {
      setGateTarget('voice')
      setQuickEditGate(true)
    }
  }

  const requestDraftRestore = () => {
    if (!draftOffer) return
    const restore = () => {
      updateSettings({ aacLibrary: mergeAacLibrary(draftOffer.library) })
      clearBoardDraft()
      setDraftOffer(null)
    }
    if (isParentSessionValid()) restore()
    else {
      setGateTarget('draft')
      setQuickEditGate(true)
    }
  }

  const requestFindSymbol = () => {
    if (isParentSessionValid()) setSymbolSearchOpen(true)
    else {
      setGateTarget('find')
      setQuickEditGate(true)
    }
  }

  const requestVsdEdit = () => {
    if (isParentSessionValid()) {
      setVsdOpen(true)
      return
    }
    setGateTarget('vsd')
    setQuickEditGate(true)
  }

  if (needsSetup && isParentSessionValid() && !locked) {
    return (
      <section
        className={`care-page aac-comm theme-${prefs.sensoryTheme}`}
        data-aac-theme={prefs.sensoryTheme}
      >
        <header className="activity-header">
          <div className="activity-meta">
            <p className="eyebrow offline-tag">AAC setup</p>
            <h1>Soft Steps</h1>
          </div>
        </header>
        <Suspense fallback={<p className="fine-print">Loading setup…</p>}>
          <AacSetup />
        </Suspense>
      </section>
    )
  }

  if (prefs.regulationMode) {
    return (
      <section
        className={`care-page aac-comm aac-main aac-regulation-wrap theme-${prefs.sensoryTheme}`}
        data-aac-theme={prefs.sensoryTheme}
      >
        {locked ? (
          <div className="aac-lock-banner fine-print" role="status">
            Board lock stays on — Back to Talk keeps Soft Steps locked.
          </div>
        ) : null}
        <Suspense fallback={<p className="fine-print">Loading Regulate…</p>}>
          <AacRegulationBoard
            onActivate={(sug) => {
              activateSuggestion(sug)
            }}
            onExit={() => patchPrefs({ regulationMode: false })}
            onOpenCalm={() => {
              // AAC-only: Calm toolkit route is gone — stay in quiet Regulate.
              patchPrefs({ regulationMode: true })
            }}
          />
        </Suspense>
      </section>
    )
  }

  if (moodMeta?.showEmergencyCard) {
    return (
      <section
        className={`care-page aac-comm aac-main aac-emergency-wrap theme-${prefs.sensoryTheme} profile-${profileKindFromAge(settings.ageBand)}`}
        data-aac-theme={prefs.sensoryTheme}
        data-user-profile={prefs.userProfile}
      >
        <AacMoodSwitch value={activeMoodId} onChange={setMoodBoard} />
        <AacEmergencyCard
          onSpeak={speakEmergency}
          onBackToBoard={() => setMoodBoard(null)}
        />
      </section>
    )
  }

  if (bodyOpen) {
    return (
      <section
        className={`care-page aac-comm aac-body-open theme-${prefs.sensoryTheme}`}
        data-aac-theme={prefs.sensoryTheme}
      >
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <AacBodyCheck onPick={pickBodyItem} onClose={() => setBodyOpen(false)} />
        </Suspense>
      </section>
    )
  }

  const pageTitle = folderId
    ? (activeFolder?.title ?? 'Word list')
    : (PAGE_TITLES[page as keyof typeof PAGE_TITLES] ?? 'Core Words')
  const visibleCore = coreButtons.filter((b) => !b.masked && !(b.folderTile && !targetAvailable(b.opens)))
  const scanButtons = page === 'core' ? visibleCore : folderId ? folderButtons : []
  const topicSection = ['topics', 'scripts', 'big'].includes(page)

  return (
    <section
      className={`care-page aac-comm aac-main stage-${prefs.stage} theme-${prefs.sensoryTheme} profile-${profileKind} ${
        prefs.highContrast ? 'is-contrast' : ''
      } ${locked ? 'is-board-locked' : ''} ${prefs.modelMode ? 'is-model-mode' : ''} ${
        prefs.strongTapHighlight ? 'is-strong-highlight' : ''
      } ${prefs.classroomVolumeBoost ? 'is-volume-boost' : ''} ${
        prefs.partnerModelEnabled ? 'is-partner-coaching' : ''
      } ${prefs.maskPaintMode ? 'is-mask-paint' : ''} ${coachingWords.length ? 'is-coaching' : ''} context-${prefs.activeBoardContext}`}
      data-aac-theme={prefs.sensoryTheme}
      data-user-profile={profileKind}
      data-testid="aac-talk-root"
      style={
        {
          ['--aac-edge-pad' as string]: `${effectivePrefs.edgeDeadZonePx}px`,
          ['--aac-symbol-scale' as string]: String(1.15 - prefs.symbolTextBalance * 0.55),
          ['--aac-text-scale' as string]: String(0.85 + prefs.symbolTextBalance * 0.55),
        } as CSSProperties
      }
    >
      <header className="aac-topbar">
        <div className="aac-top-left">
          <button
            type="button"
            className="aac-top-btn"
            onClick={goBack}
            disabled={stack.length < 2}
            aria-label="Back"
          >
            <Icon name="back" />
          </button>
          <button
            type="button"
            className="aac-top-btn"
            onClick={() => goTop('core')}
            aria-label="Home — Core Words"
          >
            <Icon name="home" />
          </button>
          <button
            type="button"
            className={`aac-top-btn ${findStripOpen || page === 'search' ? 'is-active' : ''}`}
            onClick={() => {
              setSearchText('')
              // Stay on Core — thin Find strip (no slot rearrange / no page jump clutter)
              if (page !== 'core') goTop('core')
              setFindStripOpen((v) => !v)
            }}
            aria-label="Find a word"
            title="Find / recent — adds to sentence"
          >
            <Icon name="search" />
          </button>
        </div>

        <h1 className="aac-top-title">
          <Icon name="target" />
          <span>{pageTitle}</span>
          {!locked && (prefs.modelMode || prefs.partnerModelEnabled) ? (
            <em className="aac-top-sub">
              {prefs.modelMode ? 'Model' : ''}
              {prefs.modelMode && prefs.partnerModelEnabled ? ' · ' : ''}
              {prefs.partnerModelEnabled ? 'Partner' : ''}
            </em>
          ) : null}
        </h1>
        {strictLock ? (
          <p className="aac-lock-banner fine-print" role="status" data-testid="strict-lock-banner">
            Strict lock on — Speak &amp; Emergency stay available. Grown-ups: press and hold the
            padlock, then PIN (math alone cannot exit). Not an OS kiosk.
          </p>
        ) : null}

        <div className="aac-top-right">
          {prefs.showDeviceStatus ? (
            <Suspense fallback={null}>
              <AacDeviceStatus />
            </Suspense>
          ) : null}
          {prefs.attentionEnabled ? (
            <button
              type="button"
              className={`aac-top-btn aac-attention-btn ${attentionPulse ? 'is-pulsing' : ''}`}
              onClick={ringAttention}
              aria-label={`Attention: ${prefs.attentionPhrase}`}
              title="Excuse me / Look!"
            >
              <Icon name="bell" />
            </button>
          ) : null}
          {!locked ? (
            <>
              <button
                type="button"
                className="aac-top-btn aac-lang-toggle"
                onClick={() => patchPrefs({ boardLang: boardLang === 'en' ? 'es' : 'en' })}
                aria-label={
                  boardLang === 'en' ? 'Switch board to Spanish' : 'Switch board to English'
                }
                title="Code-switch EN ↔ ES — same slots"
              >
                {boardLang === 'en' ? 'ES' : 'EN'}
              </button>
              <button
                type="button"
                className={`aac-top-btn ${menuOpen ? 'is-active' : ''}`}
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label="More options"
              >
                <Icon name="more" />
              </button>
            </>
          ) : null}
          <AacBoardLock
            locked={locked}
            prefs={prefs}
            strictLock={strictLock}
            onLock={() => setBoardLocked(true)}
            onUnlock={() => {
              if (strictLock) return
              setBoardLocked(false)
            }}
            onRequestStrictExit={() => setStrictExitOpen(true)}
            onLockAttempt={() => {
              if (strictLock) return true
              if (
                shouldShowGuidedAccessPrompt(
                  prefs.spokenSentenceCount,
                  prefs.contextualPrompts,
                )
              ) {
                patchContextualPrompts({ guidedAccessShown: true })
                setGuidedAccessCanEdit(false)
                setGuidedAccessOpen(true)
                return true
              }
              return false
            }}
          />
        </div>

        {menuOpen && !locked ? (
          <>
            <button
              type="button"
              className="aac-menu-backdrop"
              aria-label="Close menu"
              onClick={() => {
                setMenuOpen(false)
                setContextGate(false)
              }}
            />
            <div className="aac-menu" role="menu" aria-label="Board options">
              {needsSetup ? (
                <p className="aac-setup-hint" role="status">
                  Setup not finished — open <strong>Grown-ups</strong> (below) to set age or adult starting level
                  level and PIN.
                </p>
              ) : null}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  setShowParentGate(true)
                }}
              >
                <span aria-hidden="true">⚙️</span> Grown-ups (settings &amp; PIN)
              </button>
              <button type="button" role="menuitem" onClick={requestContextSwitch}>
                <span aria-hidden="true">{activeContextMeta.emoji}</span> {activeContextMeta.label} · switch
              </button>
              {contextGate ? (
                <div className="aac-context-switcher" role="group" aria-label="Board context">
                  <p className="fine-print">Core words stay in the same spots. Fringe words change.</p>
                  {AAC_BOARD_CONTEXTS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`chip ${prefs.activeBoardContext === c.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setBoardContext(c.id)
                        setMenuOpen(false)
                      }}
                    >
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>
              ) : null}
              {prefs.bodyCheckEnabled ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    setBodyOpen(true)
                  }}
                >
                  <span aria-hidden="true">🫀</span> Body check
                </button>
              ) : null}
              {prefs.aboutMeEnabled ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    speakAboutMe(prefs.aboutMeText, settings.sensory.soundOn, speakPrefs)
                  }}
                >
                  <span aria-hidden="true">ℹ️</span> About me
                </button>
              ) : null}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  patchPrefs({ regulationMode: true })
                }}
              >
                <span aria-hidden="true">🛡️</span> Regulate corner
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="aac-open-edit-mode"
                onClick={() => {
                  setMenuOpen(false)
                  openEditMode()
                }}
              >
                <span aria-hidden="true">✏️</span> Edit Mode…
              </button>
              <p className="fine-print aac-menu-edit-hint">
                Snap &amp; Add, themes, masks, Partner, Tuning &amp; Access live in Edit Mode (grown-up
                gate). Talk stays calm for speaking.
              </p>
            </div>
          </>
        ) : null}
      </header>

      <div className="aac-main-toasts">
        {activeBanner ? (
          <div className="aac-active-banner" role="status" aria-live="polite">
            <span className="aac-active-banner-kicker">Tapped</span>
            <strong>{activeBanner}</strong>
          </div>
        ) : null}
        {careToast ? (
          <div className="aac-care-toast" role="status" aria-live="polite">
            <strong>{careToast}</strong>
          </div>
        ) : null}
      </div>

      {!locked && isParentSessionValid() ? (
        <Suspense fallback={null}>
          <GuidedSetupChecklist
            mode="backup-nudge"
            profileId={settings.activeProfileId}
            profileName={activeProfile?.name}
            onOpenBackup={() => {
              setShowParentGate(true)
            }}
          />
        </Suspense>
      ) : null}

      {prefs.scanningEnabled && showSymbolGrid ? (
        <AacScanController
          buttons={scanButtons}
          columns={cols}
          speedMs={prefs.scanningSpeedMs}
          mode={prefs.scanningMode}
          enabled={prefs.scanningEnabled && showSymbolGrid}
          onSelect={(btn) => activateTile(btn, Boolean(folderId))}
          highlightId={scanHighlightId}
          setHighlightId={setScanHighlightId}
        />
      ) : null}

      {page === 'core' && !prefs.regulationMode && findStripOpen ? (
        <Suspense fallback={<p className="fine-print">Loading Find…</p>}>
          <AacFindStrip
            open={findStripOpen}
            onToggle={() => setFindStripOpen(false)}
            searchText={searchText}
            onSearchText={setSearchText}
            results={searchResults}
            recentWords={recentWordButtons}
            boardLang={boardLang}
            hiddenMatchHint={findHiddenMatchHint}
            onPick={(btn) => {
              activate(btn)
            }}
          />
        </Suspense>
      ) : null}

      {prefs.firstThenBarEnabled ? (
        <AacFirstThenBar
          prefs={prefs}
          library={library}
          adultSetup={!locked && isParentSessionValid()}
          onChange={(firstThen) => {
            updateSettings({
              aacLibrary: { ...library, firstThen },
            })
          }}
        />
      ) : null}

      {coachingWords.length && !locked && isParentSessionValid() ? (
        <p className="aac-chrome-toast" role="status">
          <strong>
            {AAC_COACHING_PROMPTS.find((p) => p.id === prefs.coachingPromptId)?.emoji} Coaching
          </strong>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => patchPrefs({ coachingPromptId: null, coachingStartedAt: null })}
          >
            End
          </button>
        </p>
      ) : null}

      {prefs.partnerModelEnabled && partnerRoutine && !locked ? (
        <p className="aac-chrome-toast" role="status">
          <strong>
            {partnerRoutine.emoji} Partner · {partnerRoutine.label}
          </strong>
          <span className="fine-print">
            {!visiblePartnerPath.length
              ? `${partnerRoutine.prompt} (path tiles are hidden at this age — raise Age level or unmask I / Want.)`
              : `${Math.min(partnerStep, visiblePartnerPath.length - 1) + 1}/${visiblePartnerPath.length}: tap ${
                  library.buttons.find(
                    (b) =>
                      b.id ===
                      visiblePartnerPath[Math.min(partnerStep, visiblePartnerPath.length - 1)],
                  )?.label ??
                  visiblePartnerPath[Math.min(partnerStep, visiblePartnerPath.length - 1)]
                }. ${partnerRoutine.prompt}`}
          </span>
        </p>
      ) : null}

      {(prefs.gestaltBarEnabled || prefs.talkPathMode === 'gestalt' || prefs.talkPathMode === 'both') && !locked ? (
        <AacGestaltBar
          gestalts={library.gestalts}
          prosodyMood={prefs.prosodyMood}
          theme={prefs.sensoryTheme}
          canEdit={isParentSessionValid()}
          soundOn={settings.sensory.soundOn}
          ttsOpts={ttsOpts}
          stripHasWords={message.length > 0}
          onProsody={(mood: AacProsodyMood) => patchPrefs({ prosodyMood: mood })}
          onSpeakGestalt={speakGestalt}
          onAddToStrip={addGestaltToStrip}
          onSaveStripAsGestalt={saveStripAsGestalt}
          onUpdateGestalt={(g) =>
            updateSettings({
              aacLibrary: {
                ...library,
                gestalts: library.gestalts.map((x) => (x.id === g.id ? g : x)),
              },
            })
          }
          onScriptToChunkFolder={(g, words) => {
            const folderId = `custom-chunk-${g.id}`
            const cat = {
              id: folderId,
              title: `${g.label} chunks`,
              emoji: g.emoji || '🧩',
              order: library.categories.length + 1,
              source: 'custom' as const,
            }
            const buttons = words.map((w, i) => ({
              id: `${folderId}-${i}`,
              label: w,
              speak: w,
              emoji: '💬',
              categoryId: folderId,
              partOfSpeech: 'social' as const,
              order: i,
              source: 'custom' as const,
            }))
            updateSettings({
              aacLibrary: {
                ...library,
                gestalts: library.gestalts.map((x) =>
                  x.id === g.id ? { ...x, childChunks: words } : x,
                ),
                categories: [
                  ...library.categories.filter((c) => c.id !== folderId),
                  cat,
                ],
                buttons: [
                  ...library.buttons.filter((b) => b.categoryId !== folderId),
                  ...buttons,
                ],
              },
            })
            logUsage('chunk', g.label, g.id)
            goTo(`folder:${folderId}`)
          }}
          onAddChunkToStrip={(label) => {
            const chip: AacButton = {
              id: `chunk-${label}-${Date.now().toString(36)}`,
              label,
              speak: label,
              emoji: '💬',
              categoryId: 'core',
              partOfSpeech: 'social',
              order: 0,
              source: 'custom',
            }
            if (prefs.modelMode) {
              speakCalm(label, settings.sensory.soundOn, ttsOpts())
              return
            }
            setMessage((m) => [...m, chip].slice(-16))
            speakCalm(label, settings.sensory.soundOn, ttsOpts())
          }}
          onDelete={(id) =>
            updateSettings({
              aacLibrary: {
                ...library,
                gestalts: library.gestalts.filter((g) => g.id !== id),
              },
            })
          }
        />
      ) : null}

      {prefs.contextBarEnabled ? (
        <AacContextBar
          activePlace={prefs.activePlaceId}
          placeManualLock={prefs.placeManualLock}
          partnerUtterance={library.lastPartnerUtterance}
          theme={prefs.sensoryTheme}
          boardLang={boardLang}
          gpsEnabled={prefs.gpsContextEnabled}
          favoritePlaces={library.favoritePlaces}
          fringeWords={fringeWordsForContext}
          canEditGrownUp={!locked && isParentSessionValid()}
          onSelectPlace={(id, manual) =>
            patchPrefs({
              activePlaceId: id,
              placeManualLock: manual && id != null,
            })
          }
          onPartnerUtterance={(text) =>
            updateSettings({
              aacLibrary: { ...library, lastPartnerUtterance: text },
            })
          }
          onPickSuggestion={activateSuggestion}
          onRequestEnableGps={() => setGpsGate(true)}
          onDisableGps={() => patchPrefs({ gpsContextEnabled: false })}
          onSaveFavoritePlaces={(favoritePlaces) =>
            updateSettings({ aacLibrary: { ...library, favoritePlaces } })
          }
        />
      ) : null}

      {prefs.floorHoldEnabled ? (
        <AacFloorHoldBar
          lang={boardLang}
          onSpeak={(text) => speakBoard(text, { full: true })}
          onListenAgain={() => speakMessage()}
        />
      ) : null}

      {prefs.reactionsStripEnabled ? (
        <div className="aac-reactions" role="toolbar" aria-label="Reactions and sounds">
          {AAC_REACTIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              className="aac-reaction-chip"
              onClick={() => {
                if (!settings.sensory.soundOn) return
                playReaction(r.id)
                if (r.speak) speakBoard(r.speak, { babble: true })
              }}
            >
              <span aria-hidden="true">{r.emoji}</span>
              {r.label}
            </button>
          ))}
        </div>
      ) : null}

      {phonicsHl && phonicsHl.phase !== 'done' ? (
        <p className="aac-phonics-hl" role="status" aria-live="polite">
          {phonicsHl.letters.length
            ? phonicsHl.letters.map((ch, i) => (
                <span
                  key={`${ch}-${i}`}
                  className={
                    phonicsHl.phase === 'word' || phonicsHl.index === i ? 'is-on' : ''
                  }
                >
                  {ch}
                </span>
              ))
            : phonicsHl.word}
          {phonicsHl.phase === 'word' ? (
            <em className="aac-phonics-word">{phonicsHl.word}</em>
          ) : null}
        </p>
      ) : null}

      {fatigueOn ? (
        <p className="aac-chrome-toast" role="status">
          <strong>Fatigue Assist</strong>
          <span className="fine-print">wider targets · slots unchanged</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              patchPrefs({ fatigueAssistManual: false })
              setFatigueActive(false)
            }}
          >
            Off
          </button>
        </p>
      ) : null}

      {!locked &&
      shouldShowTuningAccessPrompt(prefs.spokenSentenceCount, prefs.contextualPrompts) ? (
        <aside className="aac-tuning-prompt" role="status" data-testid="aac-tuning-prompt">
          <p>
            After a few spoken messages — tune scanning, dwell, volume, and anti-spam anytime.
          </p>
          <div className="confirm-row">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => patchContextualPrompts({ tuningAccessDismissed: true })}
            >
              Not now
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openTuning(true)}
            >
              Open Tuning &amp; Access
            </button>
          </div>
        </aside>
      ) : null}

      {prefs.messageBar ? (
        <div className="aac-speakbar" aria-label="Sentence strip">
          <button
            type="button"
            className="aac-speak-btn"
            onClick={speakMessage}
            disabled={!message.length || prefs.modelMode}
            aria-label="Speak the sentence"
            data-testid="aac-speak-btn"
          >
            <Icon name="speech" />
            <span>Speak</span>
          </button>
          <div className="aac-strip">
            <button
              type="button"
              className="aac-sentence-window"
              onClick={speakMessage}
              disabled={!message.length || prefs.modelMode}
              aria-label={
                message.length
                  ? `Speak message: ${message.map((b) => b.label).join(' ')}`
                  : prefs.modelMode
                    ? 'Model mode — sentence strip paused'
                    : 'Sentence strip empty'
              }
            >
              {prefs.modelMode ? (
                <span className="aac-sentence-placeholder">
                  Model mode — taps glow, strip stays clear
                </span>
              ) : message.length ? (
                message.map((b, i) => {
                  const visual = resolveAacVisual(b, prefs.displayMode, prefs.symbolDisplay)
                  const showSym = shouldShowSymbol(
                    b,
                    prefs.stripShowSymbols !== false,
                    textOnlyIds,
                    prefs.symbolDisplay,
                  )
                  return (
                    <span
                      key={`${b.id}-${i}`}
                      className={`aac-sentence-chip ${showSym ? '' : 'is-text-only'}`.trim()}
                      style={
                        prefs.colorCoding
                          ? fitzgeraldTileStyle(b.partOfSpeech, prefs.sensoryTheme)
                          : undefined
                      }
                    >
                      {showSym ? (
                        visual.src ? (
                          <img src={visual.src} alt="" />
                        ) : visual.emoji ? (
                          <span aria-hidden="true">{visual.emoji}</span>
                        ) : null
                      ) : null}
                      <em>{resolveAacLabel(b, boardLang).label}</em>
                    </span>
                  )
                })
              ) : (
                <span className="aac-sentence-placeholder">
                  {showKeyboard
                    ? 'Type or tap words to build a sentence'
                    : 'Tap words to build a sentence'}
                </span>
              )}
            </button>
            {!prefs.modelMode ? (
              <div className="aac-strip-actions">
                {!locked && isParentSessionValid() ? (
                  <button
                    type="button"
                    className="aac-strip-mini"
                    disabled={!message.length}
                    onClick={saveCurrentPhrase}
                    aria-label="Save this sentence as a phrase"
                    title="Save phrase"
                  >
                    ☆
                  </button>
                ) : null}
                {!locked && isParentSessionValid() ? (
                  <button
                    type="button"
                    className={`aac-strip-mini ${prefs.stripShowSymbols !== false ? 'is-on' : ''}`}
                    onClick={() =>
                      patchPrefs({ stripShowSymbols: prefs.stripShowSymbols === false })
                    }
                    aria-label={
                      prefs.stripShowSymbols === false
                        ? 'Show symbols on strip chips'
                        : 'Hide symbols on strip chips'
                    }
                    title="Strip symbols"
                    data-testid="aac-strip-symbols-toggle"
                  >
                    {prefs.stripShowSymbols === false ? 'Aa' : '🔣'}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="aac-strip-mini"
                  disabled={!message.length}
                  onClick={() => setMessage((m) => m.slice(0, -1))}
                  aria-label="Backspace — remove last word"
                  title="Remove last word"
                >
                  ⌫
                </button>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="aac-clear-btn"
            onClick={() => {
              flushPartnerBuffer()
              setMessage([])
            }}
            disabled={!message.length || prefs.modelMode}
            aria-label="Clear all words"
          >
            <Icon name="backspace" />
            <span>Clear</span>
          </button>
        </div>
      ) : null}

      <AacTalkSurfaceSwitch value={talkSurface} onChange={setTalkSurface} />
      <AacMoodSwitch value={activeMoodId} onChange={setMoodBoard} />
      {moodMeta ? (
        <p className="fine-print aac-mood-status" role="status">
          Mood: <strong>{moodMeta.label}</strong> — {moodMeta.blurb}
        </p>
      ) : null}

      {prefs.advocacyStripEnabled && !prefs.regulationMode ? (
        <Suspense fallback={null}>
          <AacAdvocacyStrip
            theme={prefs.sensoryTheme}
            onActivate={activateSuggestion}
            onOpenRegulate={() => patchPrefs({ regulationMode: true })}
          />
        </Suspense>
      ) : null}

      {showQuickTalk && quickTalk ? (
        <div className="aac-quick-talk" aria-label={`Quick talk: ${quickTalk.title}`}>
          <p className="aac-section-label">Quick-Talk · {quickTalk.title}</p>
          <div className="aac-quick-talk-strip" role="list">
            {quickTalk.words.map((w) => (
              <button
                key={w.id}
                type="button"
                className={`aac-quick-talk-chip ${glowId === w.id ? 'is-model-glow' : ''} ${
                  cooldownTileId === w.id ? 'is-cooldown-calm' : ''
                }`}
                role="listitem"
                onClick={() => activateQuickTalk(w)}
                aria-label={w.speak || w.label}
              >
                <span aria-hidden="true">{w.emoji}</span>
                {w.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {showKeyboard ? (
        <AacKeyboard
          className={talkSurface === 'keyboard' ? 'is-primary-surface' : 'is-mixed-surface'}
          lexiconWords={library.buttons.map((b) => b.label)}
          showPhraseBanks={prefs.quickPhraseBanksEnabled !== false && prefs.userProfile === 'adult'}
          activeBankId={prefs.activeQuickPhraseBankId as AacQuickPhraseBankId}
          onActiveBankChange={(id) => patchPrefs({ activeQuickPhraseBankId: id })}
          onCommitWord={commitTypedWord}
          onCommitPhrase={commitQuickPhrase}
          onSpeakBuffer={(text) => speakCalm(text, settings.sensory.soundOn, ttsOpts())}
        />
      ) : null}

      <div className={`aac-main-body ${showSymbolGrid ? '' : 'is-keyboard-only'}`.trim()}>
        {showSymbolGrid ? (
        <nav className="aac-nav-col" aria-label="Board navigation">
          <NavButton label="Back" icon="back" badge="←" disabled={stack.length < 2} onClick={goBack} />
          <NavButton
            label="Core Words"
            icon="target"
            badge="→"
            active={page === 'core'}
            onClick={() => goTop('core')}
          />
          <NavButton
            label="QuickFires"
            icon="flame"
            badge="→"
            active={page === 'quickfires'}
            onClick={() => goTop('quickfires')}
          />
          <NavButton
            label="Topics"
            icon="chat"
            badge="→"
            active={topicSection}
            onClick={() => goTop('topics')}
          />
        </nav>
        ) : null}

        {showSymbolGrid ? (
        <div className={`aac-content is-${folderId ? 'folder' : page}`}>
          {page === 'core' ? (
            <div
              className={`aac-core-grid aac-core-grid-main layout-4x4${
                effectivePrefs.largeButtons ? ' is-large' : ''
              }`}
              style={{ '--aac-cols': cols, '--aac-rows': rows } as CSSProperties}
              role="list"
              aria-label="Core Words"
              data-testid="aac-core-grid"
              onPointerDown={() => {
                maskPaintRef.current = true
              }}
              onPointerUp={() => {
                maskPaintRef.current = false
              }}
              onPointerCancel={() => {
                maskPaintRef.current = false
              }}
            >
              {coreButtons.map((btn) => {
                const linked = targetAvailable(btn.opens)
                const blank =
                  (btn.masked && !prefs.maskPaintMode) || (btn.folderTile && !linked)
                if (blank) {
                  if (btn.masked && !prefs.showMaskedSlots) return null
                  return (
                    <div
                      key={btn.id}
                      className={`aac-comm-card is-masked-slot is-masked-${prefs.maskedSlotStyle || 'ghost'}`}
                      style={{ gridRow: (btn.row ?? 0) + 1, gridColumn: (btn.col ?? 0) + 1 }}
                      data-aac-id={btn.id}
                      data-aac-row={btn.row}
                      data-aac-col={btn.col}
                      aria-hidden="true"
                    >
                      {prefs.maskedSlotStyle === 'ghost' && prefs.maskPaintMode ? (
                        <button
                          type="button"
                          className="aac-mask-eye"
                          aria-label={`Unmask ${btn.label}`}
                          onClick={() =>
                            updateSettings({
                              aacLibrary: {
                                ...library,
                                buttons: library.buttons.map((b) =>
                                  b.id === btn.id ? { ...b, masked: false } : b,
                                ),
                              },
                            })
                          }
                        >
                          👁️
                        </button>
                      ) : null}
                    </div>
                  )
                }
                return (
                  <AacWordButton
                    key={btn.id}
                    btn={btn}
                    prefs={effectivePrefs}
                    displayLabel={resolveAacLabel(btn, boardLang).label}
                    theme={prefs.sensoryTheme}
                    glowing={glowId === btn.id}
                    scanHighlight={scanHighlightId === btn.id}
                    partnerHighlight={Boolean(
                      prefs.partnerModelEnabled &&
                        visiblePartnerPath[
                          Math.min(partnerStep, Math.max(0, visiblePartnerPath.length - 1))
                        ] === btn.id,
                    )}
                    partnerUpcoming={Boolean(
                      prefs.partnerModelEnabled &&
                        visiblePartnerPath
                          .slice(partnerStep + 1, partnerStep + 5)
                          .includes(btn.id),
                    )}
                    coachingHighlight={coachingWords.includes(btn.id)}
                    onMaskSwipe={
                      prefs.maskPaintMode
                        ? () => paintMaskIfDragging(btn.id)
                        : undefined
                    }
                    onToggleMask={
                      prefs.maskPaintMode
                        ? () =>
                            updateSettings({
                              aacLibrary: {
                                ...library,
                                buttons: library.buttons.map((b) =>
                                  b.id === btn.id ? { ...b, masked: !b.masked } : b,
                                ),
                              },
                            })
                        : undefined
                    }
                    cooldownCalm={cooldownTileId === btn.id}
                    badge={linked}
                    onAbandon={noteMiss}
                    onActivate={() => activateTile(btn)}
                    onLongPress={() => openForms(btn)}
                    onToggleTextOnly={
                      !locked && isParentSessionValid()
                        ? () => toggleTextOnlyButton(btn.id)
                        : undefined
                    }
                    absolute
                  />
                )
              })}
            </div>
          ) : page === 'lists' ? (
            <div className="aac-page-grid" role="list" aria-label="All Word Lists">
              {fringe.map((c: AacCategory) => (
                <PageTile
                  key={c.id}
                  label={c.title}
                  emoji={c.emoji}
                  tone="folder"
                  badge
                  theme={prefs.sensoryTheme}
                  onClick={() => goTo(`folder:${c.id}`)}
                />
              ))}
              {fringe.length === 0 ? (
                <p className="empty-note">Grown-ups can turn on word lists in the editor.</p>
              ) : null}
            </div>
          ) : page === 'quickfires' ? (
            <div className="aac-page-scroll">
              {prefs.phrasesBarEnabled ? (
                <AacPhrasesBar
                  recent={library.recentPhrases}
                  saved={library.savedPhrases}
                  onSpeak={speakPhrase}
                  canSave={Boolean(message.length && !prefs.modelMode)}
                  onSaveCurrent={saveCurrentPhrase}
                  adultSetup={!locked && isParentSessionValid()}
                  onDeleteSaved={(id) =>
                    updateSettings({
                      aacLibrary: {
                        ...library,
                        savedPhrases: library.savedPhrases.filter((p) => p.id !== id),
                      },
                    })
                  }
                />
              ) : null}
              <div className="aac-page-grid is-flow" role="list" aria-label="QuickFires">
                {quickfireButtons.map((btn) => (
                  <AacWordButton
                    key={btn.id}
                    btn={btn}
                    prefs={effectivePrefs}
                    displayLabel={resolveAacLabel(btn, boardLang).label}
                    theme={prefs.sensoryTheme}
                    glowing={glowId === btn.id}
                    scanHighlight={false}
                    partnerHighlight={false}
                    cooldownCalm={cooldownTileId === btn.id}
                    onAbandon={noteMiss}
                    onActivate={() => activate(btn)}
                  />
                ))}
              </div>
            </div>
          ) : routinePackId ? (
            <div className="aac-page-scroll" role="region" aria-label="Routine topic pack">
              <button type="button" className="btn btn-ghost" onClick={() => setRoutinePackId(null)}>
                ← Topics
              </button>
              {(() => {
                const pack = routinePackById(routinePackId)
                if (!pack) return null
                return (
                  <>
                    <p className="aac-section-label">
                      {pack.emoji} {pack.title} — {pack.blurb}
                    </p>
                    <p className="fine-print">Core 4×4 slots stay fixed. Tap a word to speak / add.</p>
                    <div className="aac-page-grid" role="list">
                      {pack.words.map((w) => {
                        const loc = resolveAacLabel(
                          { id: w.id, label: w.label, speak: w.speak },
                          boardLang,
                        )
                        return (
                          <PageTile
                            key={w.id}
                            label={loc.label}
                            emoji={w.emoji}
                            tone="folder"
                            theme={prefs.sensoryTheme}
                            onClick={() =>
                              activateSuggestion({
                                id: w.buttonId || w.id,
                                label: loc.label,
                                speak: loc.speak,
                                emoji: w.emoji,
                                buttonId: w.buttonId,
                                mulberryFile: w.mulberryFile,
                              })
                            }
                          />
                        )
                      })}
                    </div>
                  </>
                )
              })()}
            </div>
          ) : peerPackId ? (
            <div className="aac-page-scroll" role="region" aria-label="Peer social pack">
              <button type="button" className="btn btn-ghost" onClick={() => setPeerPackId(null)}>
                ← Topics
              </button>
              {(() => {
                const pack = PEER_SOCIAL_PACKS.find((p) => p.id === peerPackId)
                if (!pack) return null
                return (
                  <>
                    <p className="aac-section-label">
                      {pack.emoji} {pack.title} — {pack.blurb}
                    </p>
                    <div className="aac-page-grid" role="list">
                      {pack.words.map((w) => {
                        const loc = resolveAacLabel(
                          { id: w.id, label: w.label, speak: w.speak },
                          boardLang,
                        )
                        return (
                          <PageTile
                            key={w.id}
                            label={loc.label}
                            emoji={w.emoji}
                            tone="social"
                            theme={prefs.sensoryTheme}
                            onClick={() =>
                              activateSuggestion({
                                id: w.id,
                                label: loc.label,
                                speak: loc.speak,
                                emoji: w.emoji,
                              })
                            }
                          />
                        )
                      })}
                    </div>
                  </>
                )
              })()}
            </div>
          ) : page === 'topics' ? (
            <div className="aac-page-grid" role="list" aria-label="Topics">
              {prefs.scriptsFolderEnabled ? (
                <PageTile
                  label="Phrases"
                  emoji="💬"
                  tone="folder"
                  badge
                  theme={prefs.sensoryTheme}
                  onClick={() => goTo('scripts')}
                />
              ) : null}
              <PageTile
                label="First / Then"
                emoji="1️⃣"
                tone="folder"
                badge
                theme={prefs.sensoryTheme}
                onClick={() => {
                  patchPrefs({ firstThenBarEnabled: true })
                  goTop('core')
                }}
              />
              {prefs.bodyCheckEnabled ? (
                <PageTile
                  label="Body check"
                  emoji="🫀"
                  tone="folder"
                  badge
                  theme={prefs.sensoryTheme}
                  onClick={() => setBodyOpen(true)}
                />
              ) : null}
              <PageTile
                label="Feelings"
                emoji="💛"
                tone="folder"
                badge
                theme={prefs.sensoryTheme}
                onClick={() => setBodyOpen(true)}
              />
              <PageTile
                label="Calm"
                emoji="🫧"
                tone="folder"
                badge
                theme={prefs.sensoryTheme}
                onClick={() => {
                  if (!locked) patchPrefs({ regulationMode: true })
                }}
              />
              <PageTile
                label="Big grid"
                emoji="🔲"
                tone="folder"
                badge
                theme={prefs.sensoryTheme}
                onClick={() => goTo('big')}
              />
              {!locked && prefs.aboutMeEnabled ? (
                <PageTile
                  label="About me"
                  emoji="ℹ️"
                  tone="social"
                  theme={prefs.sensoryTheme}
                  onClick={() => speakAboutMe(prefs.aboutMeText, settings.sensory.soundOn, speakPrefs)}
                />
              ) : null}
              {prefs.attentionEnabled ? (
                <PageTile
                  label="Excuse me!"
                  emoji="🔔"
                  tone="social"
                  theme={prefs.sensoryTheme}
                  onClick={ringAttention}
                />
              ) : null}
              <PageTile
                label="Visual scenes"
                emoji="🛝"
                tone="folder"
                badge
                theme={prefs.sensoryTheme}
                onClick={() => setVsdOpen(true)}
              />
              {AAC_ROUTINE_PACKS.map((pack) => (
                <PageTile
                  key={pack.id}
                  label={pack.title}
                  emoji={pack.emoji}
                  tone="folder"
                  badge
                  theme={prefs.sensoryTheme}
                  onClick={() => setRoutinePackId(pack.id)}
                />
              ))}
              <PageTile
                label="Find symbol"
                emoji="🔎"
                tone="folder"
                badge
                theme={prefs.sensoryTheme}
                onClick={requestFindSymbol}
              />
              {prefs.peerPacksEnabled
                ? PEER_SOCIAL_PACKS.map((pack) => (
                    <PageTile
                      key={pack.id}
                      label={pack.title}
                      emoji={pack.emoji}
                      tone="folder"
                      badge
                      theme={prefs.sensoryTheme}
                      onClick={() => setPeerPackId(pack.id)}
                    />
                  ))
                : null}
            </div>
          ) : page === 'scripts' ? (
            <div className="aac-page-scroll">
              <Suspense fallback={<p className="fine-print">Loading scripts…</p>}>
                <AacScriptsPanel
                  customScripts={library.customScripts}
                  onSpeakLine={(line: AacScriptLine) => {
                    speakCalm(line.speak, settings.sensory.soundOn, ttsOpts())
                    if (!prefs.modelMode && prefs.messageBar) {
                      const chip: AacButton = {
                        id: `script-${line.id}`,
                        label: line.label,
                        speak: line.speak,
                        emoji: line.emoji,
                        categoryId: 'core',
                        partOfSpeech: 'social',
                        order: 0,
                        source: 'custom',
                      }
                      setMessage((m) => [...m, chip].slice(-16))
                    }
                  }}
                  onClose={goBack}
                />
              </Suspense>
            </div>
          ) : page === 'big' ? (
            <div className="aac-page-scroll">
              <Suspense fallback={<p className="fine-print">Loading big grid…</p>}>
                <AacBigGridOverlay
                  buttons={coreButtons.filter((b) => !b.folderTile)}
                  onPick={(btn) => activateTile(btn)}
                  onClose={goBack}
                />
              </Suspense>
            </div>
          ) : page === 'search' ? (
            <div className="aac-page-scroll">
              <input
                className="aac-search-input"
                type="search"
                autoFocus
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Type a word to find it…"
                aria-label="Find a word"
              />
              <div className="aac-page-grid is-flow" role="list" aria-label="Search results">
                {searchResults.map((btn) => (
                  <AacWordButton
                    key={btn.id}
                    btn={btn}
                    prefs={effectivePrefs}
                    displayLabel={resolveAacLabel(btn, boardLang).label}
                    theme={prefs.sensoryTheme}
                    glowing={glowId === btn.id}
                    scanHighlight={false}
                    partnerHighlight={false}
                    cooldownCalm={cooldownTileId === btn.id}
                    onAbandon={noteMiss}
                    onActivate={() => activate(btn)}
                    onLongPress={() => openForms(btn)}
                  />
                ))}
              </div>
              {searchText.trim() && !searchResults.length ? (
                <p className="empty-note">No matching words.</p>
              ) : null}
            </div>
          ) : (
            <div className="aac-page-grid" role="list" aria-label={`${pageTitle} words`}>
              {folderId === 'people' &&
              shouldShowPersonalizationPrompt(
                prefs.spokenSentenceCount,
                prefs.contextualPrompts,
              ) ? (
                <Suspense fallback={null}>
                  <AacPersonalizationCard
                    onDismiss={() =>
                      patchContextualPrompts({ personalizationDismissed: true })
                    }
                    onAddPhoto={() => {
                      patchContextualPrompts({ personalizationDismissed: true })
                      if (isParentSessionValid()) {
                        setSnapAddPhotoFirst(true)
                        setSnapAddOpen(true)
                      } else {
                        setGateTarget('snap')
                        setQuickEditGate(true)
                      }
                    }}
                  />
                </Suspense>
              ) : null}
              {folderButtons.map((btn) => (
                <AacWordButton
                  key={btn.id}
                  btn={btn}
                  prefs={effectivePrefs}
                  displayLabel={resolveAacLabel(btn, boardLang).label}
                  theme={prefs.sensoryTheme}
                  glowing={glowId === btn.id}
                  scanHighlight={scanHighlightId === btn.id}
                  partnerHighlight={false}
                  cooldownCalm={cooldownTileId === btn.id}
                  onAbandon={noteMiss}
                  onActivate={() => activateTile(btn, true)}
                  onLongPress={() => openForms(btn)}
                />
              ))}
              {folderButtons.length === 0 ? <p className="empty-note">No words here yet.</p> : null}
            </div>
          )}
        </div>
        ) : (
          <p className="fine-print aac-keyboard-only-hint" role="status">
            Keyboard mode — switch to Symbols or Mix anytime. Fixed 4×4 core stays in place.
          </p>
        )}
      </div>

      {formsFor ? (
        <Suspense fallback={null}>
          <AacWordFormsPopover
            baseLabel={formsFor.label}
            anchorLabel={formsFor.label}
            forms={
              formsFor.forms?.length
                ? formsFor.forms
                : wordFormsFor(formsFor.id, formsFor.label, boardLang)
            }
            onPick={(form) => {
              setFormsFor(null)
              activate(formsFor, form, Boolean(folderId))
            }}
            onClose={() => setFormsFor(null)}
          />
        </Suspense>
      ) : null}


      {!prefs.regulationMode ? (
        <button
          type="button"
          className="aac-regulate-fab"
          onClick={() => patchPrefs({ regulationMode: true })}
          aria-label="Regulation mode"
          title="Regulate — quiet self-advocacy board"
        >
          Regulate
        </button>
      ) : null}

      {quickEditOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading…</p>}>
            <AacQuickEditPanel
              prefs={prefs}
              onChange={(patch) => {
                if (patch.maskPaintMode && prefs.activeMoodBoardId) {
                  showCareToast('Switch to Everyday before Mask Mode')
                  return
                }
                patchPrefs(patch)
              }}
              onApplyMaskPreset={applyMask}
              onOpenSnapAdd={() => {
                setQuickEditOpen(false)
                setSnapAddPhotoFirst(false)
                setSnapAddOpen(true)
              }}
              onOpenAdmin={() => {
                setQuickEditOpen(false)
                setAdminOpen(true)
              }}
              onStartCoaching={(id) => {
                startCoaching(id)
                setQuickEditOpen(false)
              }}
              onTogglePartnerMode={() => {
                setQuickEditOpen(false)
                setPartnerGate(prefs.partnerModelEnabled ? 'exit' : 'enter')
              }}
              onClose={() => setQuickEditOpen(false)}
            />
          </Suspense>
        </div>
      ) : null}

      {adminOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading admin…</p>}>
            <AacAdminPortal
              library={library}
              prefs={prefs}
              childLabel={activeProfile?.name || (profileKind === 'adult' ? 'User' : 'My kid')}
              usageLog={library.usageLog || []}
              onChangePrefs={patchPrefs}
              onExportBackup={exportBackup}
              onImportLibrary={(nextLib) => {
                updateSettings({ aacLibrary: keepLocalRecentPhrases(nextLib, library) })
                setAacProgress(loadAacProgress(settings.activeProfileId, settings.ageBand))
                setMsgHistory(loadMessageHistory(settings.activeProfileId))
                // Keep Full Admin open so the restore status line is visible
                showCareToast(`Board restored · ${nextLib.buttons.length} words`, 3500)
              }}
              onOpenEditor={() => {
                setAdminOpen(false)
                navigate('/talk/edit')
              }}
              onOpenVoiceBank={() => {
                setAdminOpen(false)
                setVoiceBankOpen(true)
              }}
              onStartCoaching={(id) => {
                startCoaching(id)
                setAdminOpen(false)
              }}
              onOpenQr={() => {
                setAdminOpen(false)
                setQrShareOpen(true)
              }}
              onClose={() => setAdminOpen(false)}
            />
          </Suspense>
        </div>
      ) : null}

      {snapAddOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading Snap &amp; Add…</p>}>
            <AacSnapAddWizard
              prefs={prefs}
              soundOn={settings.sensory.soundOn}
              startOnPhoto={snapAddPhotoFirst}
              onClose={() => {
                setSnapAddOpen(false)
                setSnapAddPhotoFirst(false)
              }}
              onSave={(btn) => {
                updateSettings({
                  aacLibrary: {
                    ...library,
                    buttons: [...library.buttons, { ...btn, source: 'custom', order: btn.order ?? 900 }],
                  },
                })
                setSnapAddOpen(false)
                setSnapAddPhotoFirst(false)
                showCareToast(`Added “${btn.label}” · More Core (Find to locate)`)
              }}
            />
          </Suspense>
        </div>
      ) : null}

      {quickEditGate ? (
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <ParentalGateModal
            difficulty={prefs.unlockChallengeDifficulty}
            title={
              gateTarget === 'admin'
                ? 'Grown-up Full Admin'
                : gateTarget === 'snap'
                  ? 'Snap & Add word'
                  : gateTarget === 'edit'
                    ? 'Edit Mode'
                    : gateTarget === 'tuning'
                      ? 'Tuning & Access'
                      : gateTarget === 'context'
                        ? 'Board context'
                        : gateTarget === 'voice'
                          ? 'Voice banking'
                          : gateTarget === 'draft'
                            ? 'Restore board draft'
                            : gateTarget === 'find'
                              ? 'Find symbol'
                              : gateTarget === 'vsd'
                                ? 'Visual scene edits'
                                : 'Grown-up Quick-Edit'
            }
            blurb={
              gateTarget === 'admin'
                ? 'Unlock Full Admin for this session. The AAC editor and Grown-ups settings still need the parent PIN.'
                : gateTarget === 'snap'
                  ? 'Unlock Snap & Add for this session so you can save a personal photo word.'
                  : gateTarget === 'edit'
                    ? 'Unlock Edit Mode for themes, photos, masks, and advanced tools. Talk stays clean.'
                    : gateTarget === 'tuning'
                      ? 'Unlock Tuning & Access for scanning, dwell, volume, and anti-spam cooldowns.'
                      : gateTarget === 'context'
                        ? 'Confirm to switch Home / School board context. Core slots stay fixed.'
                        : gateTarget === 'voice'
                          ? 'Unlock voice banking so you can record or clear on-device clips.'
                          : gateTarget === 'draft'
                            ? 'Confirm before restoring the autosaved board draft.'
                            : gateTarget === 'find'
                              ? 'Unlock offline symbol search so you can add fringe words. Core 4×4 stays put.'
                              : gateTarget === 'vsd'
                                ? 'Unlock upload and hotspot editing for visual scenes. Speaking sample scenes stays open without this.'
                                : 'Unlock Quick-Edit for this session. The AAC editor still needs the parent PIN.'
            }
            onCancel={() => setQuickEditGate(false)}
            onVerified={() => {
              // Math unlocks Talk caregiver tools only — not /parent/dashboard.
              openTalkCaregiverSession()
              setQuickEditGate(false)
              if (gateTarget === 'admin') setAdminOpen(true)
              else if (gateTarget === 'snap') {
                setSnapAddPhotoFirst(true)
                setSnapAddOpen(true)
              } else if (gateTarget === 'edit') setEditModeOpen(true)
              else if (gateTarget === 'tuning') setTuningOpen(true)
              else if (gateTarget === 'context') setContextGate(true)
              else if (gateTarget === 'voice') setVoiceBankOpen(true)
              else if (gateTarget === 'draft' && draftOffer) {
                updateSettings({ aacLibrary: mergeAacLibrary(draftOffer.library) })
                clearBoardDraft()
                setDraftOffer(null)
              } else if (gateTarget === 'find') setSymbolSearchOpen(true)
              else if (gateTarget === 'vsd') setVsdOpen(true)
              else setQuickEditOpen(true)
            }}
          />
        </Suspense>
      ) : null}


      {vsdOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading…</p>}>
            <AacVsdPanel
              customScenes={library.vsdScenes || []}
              buttons={library.buttons}
              boardLang={boardLang}
              allowEdit={isParentSessionValid()}
              onRequestEdit={requestVsdEdit}
              onClose={() => setVsdOpen(false)}
              onSpeakHotspot={(text) => speakBoard(text, { full: true })}
              onActivateSuggestion={(btn) => {
                activate(btn)
              }}
              onSaveCustom={(scene) => {
                if (!isParentSessionValid()) {
                  requestVsdEdit()
                  return
                }
                updateSettings({
                  aacLibrary: {
                    ...library,
                    vsdScenes: [
                      ...(library.vsdScenes || []).filter((x) => x.id !== scene.id),
                      scene,
                    ],
                  },
                })
              }}
            />
          </Suspense>
        </div>
      ) : null}

      {qrShareOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading…</p>}>
            <AacQrSharePanel
              library={library}
              categories={library.categories}
              buttonsFor={(id) => buttonsForCategory(library, id)}
              includeAudio={prefs.includeAudioInQr}
              onClose={() => setQrShareOpen(false)}
              onImport={(transfer) => {
                if (!transfer?.folder?.id || !Array.isArray(transfer.buttons)) return
                const id = transfer.folder.id.startsWith('custom')
                  ? transfer.folder.id
                  : `custom-${transfer.folder.id}`
                const cat = {
                  id,
                  title: transfer.folder.title,
                  emoji: transfer.folder.emoji || '📁',
                  order: library.categories.length + 1,
                  source: 'custom' as const,
                }
                const buttons = transfer.buttons
                  .filter((b) => typeof b?.id === 'string' && typeof b.label === 'string')
                  .map((b, i) => ({
                    id: b.id.startsWith(id) ? b.id : `${id}-${b.id}`,
                    label: b.label,
                    speak: b.speak,
                    emoji: b.emoji || '💬',
                    partOfSpeech: (b.partOfSpeech as AacButton['partOfSpeech']) || 'misc',
                    mulberryFile: b.mulberryFile,
                    audioDataUrl: b.audioDataUrl,
                    categoryId: id,
                    order: i,
                    source: 'custom' as const,
                    // Never disturb core slots
                    row: undefined,
                    col: undefined,
                  }))
                updateSettings({
                  aacLibrary: {
                    ...library,
                    categories: [...library.categories.filter((c) => c.id !== id), cat],
                    buttons: [
                      ...library.buttons.filter((b) => b.categoryId !== id),
                      ...buttons,
                    ],
                  },
                })
                setQrShareOpen(false)
                goTo(`folder:${id}`)
              }}
            />
          </Suspense>
        </div>
      ) : null}

      {speechMapOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading…</p>}>
            <PinGate title="PIN for Speech Map" onCancel={() => setSpeechMapOpen(false)}>
              <AacSpeechMapPanel
                map={library.speechMap.length ? library.speechMap : []}
                boardLang={boardLang}
                onChange={(speechMap) => updateSettings({ aacLibrary: { ...library, speechMap } })}
                onMatched={onSpeechMatched}
                onClose={() => setSpeechMapOpen(false)}
              />
            </PinGate>
          </Suspense>
        </div>
      ) : null}

      {accessOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading…</p>}>
            <AacAccessPanel
              prefs={prefs}
              onChange={(patch) => patchPrefs(patch)}
              onClose={() => setAccessOpen(false)}
            />
          </Suspense>
        </div>
      ) : null}

      {editModeOpen ? (
        <div className="aac-overlay-scrim" data-testid="aac-edit-mode-scrim">
          <Suspense fallback={<p className="fine-print">Loading Edit Mode…</p>}>
            <AacEditModeDrawer
              prefs={prefs}
              onChange={patchPrefs}
              onClose={() => setEditModeOpen(false)}
              onOpenSnapAdd={() => {
                setEditModeOpen(false)
                setSnapAddPhotoFirst(true)
                setSnapAddOpen(true)
              }}
              onOpenQuickEdit={() => {
                setEditModeOpen(false)
                setQuickEditOpen(true)
              }}
              onOpenAdmin={() => {
                setEditModeOpen(false)
                setAdminOpen(true)
              }}
              onOpenTuning={() => {
                setEditModeOpen(false)
                setTuningAsPrompt(false)
                setTuningOpen(true)
              }}
              onOpenGuidedAccess={() => {
                setEditModeOpen(false)
                setGuidedAccessCanEdit(true)
                setGuidedAccessOpen(true)
              }}
              onOpenEditor={() => {
                setEditModeOpen(false)
                navigate('/talk/edit')
              }}
              onOpenHistory={() => {
                setEditModeOpen(false)
                setHistoryOpen(true)
              }}
              onOpenAccessPanel={() => {
                setEditModeOpen(false)
                setAccessOpen(true)
              }}
              onTogglePartner={() => {
                setEditModeOpen(false)
                setPartnerGate(prefs.partnerModelEnabled ? 'exit' : 'enter')
              }}
              onToggleModel={() => {
                patchPrefs({ modelMode: !prefs.modelMode })
                setEditModeOpen(false)
              }}
              onToggleMaskMode={() => {
                if (!prefs.maskPaintMode && prefs.activeMoodBoardId) {
                  showCareToast('Switch to Everyday before Mask Mode')
                  return
                }
                patchPrefs({ maskPaintMode: !prefs.maskPaintMode })
                setEditModeOpen(false)
              }}
            />
          </Suspense>
        </div>
      ) : null}

      {tuningOpen ? (
        <div className="aac-overlay-scrim" data-testid="aac-tuning-scrim">
          <Suspense fallback={<p className="fine-print">Loading Tuning…</p>}>
            <AacTuningAccessDrawer
              prefs={prefs}
              onChange={patchPrefs}
              asPrompt={tuningAsPrompt}
              onDismissPrompt={() => {
                patchContextualPrompts({ tuningAccessDismissed: true })
                setTuningAsPrompt(false)
                setTuningOpen(false)
              }}
              onClose={() => {
                if (tuningAsPrompt) patchContextualPrompts({ tuningAccessDismissed: true })
                setTuningAsPrompt(false)
                setTuningOpen(false)
              }}
            />
          </Suspense>
        </div>
      ) : null}

      {guidedAccessOpen ? (
        <Suspense fallback={<p className="fine-print">Loading guide…</p>}>
          <GuidedAccessGuide
            onClose={() => {
              setGuidedAccessOpen(false)
              setGuidedAccessCanEdit(false)
              patchContextualPrompts({ guidedAccessDismissed: true })
            }}
            allowPreferenceEdits={guidedAccessCanEdit}
            softKioskEnabled={prefs.softKioskEnabled}
            onSoftKioskChange={(on) => patchPrefs({ softKioskEnabled: on })}
            lockToTalkOnLaunch={prefs.lockToTalkOnLaunch}
            onLockToTalkChange={(on) => patchPrefs({ lockToTalkOnLaunch: on })}
            onEnableLockNow={() => {
              setGuidedAccessOpen(false)
              setGuidedAccessCanEdit(false)
              patchContextualPrompts({ guidedAccessDismissed: true })
              setBoardLocked(true)
            }}
          />
        </Suspense>
      ) : null}


      {historyOpen ? (
        <div className="aac-overlay-scrim">
          <Suspense fallback={<p className="fine-print">Loading…</p>}>
            <PinGate title="PIN for message history" onCancel={() => setHistoryOpen(false)}>
            <AacMessageHistoryPanel
              history={msgHistory}
              onPause={(paused) => {
                setMsgHistory((prev) => {
                  const next = setMessageHistoryPaused(prev, paused)
                  saveMessageHistory(next)
                  return next
                })
              }}
              onClear={() => {
                const gate = requestDestructive('clear-history', () => {
                  forgetRollbackCopy()
                  setMsgHistory((prev) => {
                    const next = clearMessageHistory(prev)
                    saveMessageHistory(next)
                    return next
                  })
                })
                if (!gate.ok) showCareToast(gate.reason)
              }}
              onRespeak={(text) => speakBoard(text, { full: true })}
              onClose={() => setHistoryOpen(false)}
            />
            </PinGate>
          </Suspense>
        </div>
      ) : null}

      {voiceBankOpen ? (
        <Suspense fallback={<p className="fine-print">Loading voice bank…</p>}>
          <AacVoiceBankModal
            buttons={library.buttons}
            voiceBank={library.voiceBank}
            onSave={(buttonId, dataUrl) =>
              updateSettings({
                aacLibrary: {
                  ...library,
                  voiceBank: { ...library.voiceBank, [buttonId]: dataUrl },
                },
              })
            }
            onClear={(buttonId) => {
              const next = { ...library.voiceBank }
              delete next[buttonId]
              updateSettings({ aacLibrary: { ...library, voiceBank: next } })
            }}
            onClose={() => setVoiceBankOpen(false)}
          />
        </Suspense>
      ) : null}

      {gpsGate ? (
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <ParentalGateModal
            title="Enable GPS place detection"
            blurb="Soft Steps may ask for approximate location while you use the app to match favorite places (Home, School). Location stays on this device, is never uploaded, and is off by default — Talk works without it."
            onCancel={() => setGpsGate(false)}
            onVerified={() => {
              void (async () => {
                const outcome = await requestPlaceDetectionPermission()
                if (outcome === 'denied' || outcome === 'unavailable') {
                  patchPrefs({ gpsContextEnabled: false })
                  setGpsGate(false)
                  return
                }
                patchPrefs({ gpsContextEnabled: true })
                setGpsGate(false)
              })()
            }}
          />
        </Suspense>
      ) : null}

      {partnerGate ? (
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <ParentalGateModal
            title={partnerGate === 'enter' ? 'Enter Partner Mode' : 'Exit Partner Mode'}
            blurb="Partner Mode highlights a modeling path for adults. Grown-ups confirm to change it."
            onCancel={() => setPartnerGate(null)}
            onVerified={() => {
              const entering = partnerGate === 'enter'
              patchPrefs({
                partnerModelEnabled: entering,
                modelMode: entering ? true : prefs.modelMode,
              })
              setPartnerStep(0)
              setPartnerGate(null)
            }}
          />
        </Suspense>
      ) : null}

      {showParentGate && !strictLock ? (
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <ParentalGateModal
            title="Parent Controls"
            blurb="Grown-ups confirm before opening Parent Controls."
            onCancel={() => setShowParentGate(false)}
            onVerified={() => {
              setShowParentGate(false)
              navigate('/parent')
            }}
          />
        </Suspense>
      ) : null}

      {strictExitOpen && strictLock ? (
        <StrictLockExitModal
          checkPin={checkPin}
          onCancel={() => setStrictExitOpen(false)}
          onExited={() => {
            setStrictExitOpen(false)
            updateSettings({
              aacLibrary: {
                ...library,
                prefs: {
                  ...library.prefs,
                  strictLockMode: false,
                  boardLocked: false,
                },
              },
            })
          }}
        />
      ) : null}

      {destructiveModal}

      {ciMathGateOpen && !strictLock ? (
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <ParentalGateModal
            challengeMode="simple-math"
            difficulty={prefs.unlockChallengeDifficulty}
            title="Grown-up unlock"
            blurb="Solve this quick math check to unlock Soft Steps grown-up tools."
            onCancel={() => setCiMathGateOpen(false)}
            onVerified={() => {
              setCiMathGateOpen(false)
              setBoardLocked(false)
            }}
          />
        </Suspense>
      ) : null}

      {progressOpen ? (
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <AacProgressView
            progress={aacProgress}
            childName={activeProfile?.name}
            onClose={() => setProgressOpen(false)}
          />
        </Suspense>
      ) : null}

      {partnerReplayOpen ? (
        <Suspense fallback={<p className="fine-print">Loading…</p>}>
          <PinGate title="PIN for partner models" onCancel={() => setPartnerReplayOpen(false)}>
          <AacPartnerModelReplay
            entries={partnerLog.entries}
            onReplay={(entry: AacPartnerModelEntry) => {
              const play = (i: number) => {
                if (i >= entry.labels.length) return
                const label = entry.labels[i]
                const id = entry.buttonIds[i]
                if (id) {
                  const btn = library.buttons.find((b) => b.id === id)
                  if (btn) flashGlow(btn.id, label)
                }
                speakCalm(label, settings.sensory.soundOn, ttsOpts({ full: true }))
                window.setTimeout(() => play(i + 1), Math.min(1400, 380 + label.length * 40))
              }
              play(0)
            }}
            onClear={() => {
              forgetRollbackCopy()
              setPartnerLog(clearPartnerModelLog(settings.activeProfileId))
            }}
            onClose={() => setPartnerReplayOpen(false)}
          />
          </PinGate>
        </Suspense>
      ) : null}

      {symbolSearchOpen ? (
        <Suspense fallback={<p className="fine-print">Loading symbols…</p>}>
          <AacSymbolSearchPanel
            onAddFringe={(symbol: MulberrySymbolMeta) => {
              if (!isParentSessionValid()) {
                setSymbolSearchOpen(false)
                requestFindSymbol()
                return
              }
              const id = `mulberry-${symbol.file.replace(/\.svg$/i, '').replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}`
              if (library.buttons.some((b) => b.id === id || b.mulberryFile === symbol.file)) {
                const existing = library.buttons.find(
                  (b) => b.id === id || b.mulberryFile === symbol.file,
                )
                if (existing) activate(existing)
                return
              }
              const btn: AacButton = {
                id,
                label: symbol.label,
                speak: symbol.label,
                emoji: '🖼️',
                categoryId: 'family',
                partOfSpeech: 'noun',
                order: Date.now() % 10_000,
                source: 'custom',
                mulberryFile: symbol.file,
                boardContext: 'both',
              }
              updateSettings({
                aacLibrary: { ...library, buttons: [...library.buttons, btn] },
              })
            }}
            onClose={() => setSymbolSearchOpen(false)}
          />
        </Suspense>
      ) : null}

      {draftOffer ? (
        <div className="aac-overlay-scrim" role="presentation">
          <div className="dash-card aac-storage-banner" role="dialog" aria-modal="true">
            <h2>Recover board draft?</h2>
            <p className="fine-print">
              Soft Steps found an autosave from{' '}
              {new Date(draftOffer.savedAt).toLocaleString()}. Restore if Talk closed unexpectedly.
              Core slots stay in their motor-planning positions.
            </p>
            <div className="toggle-row wrap">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => requestDraftRestore()}
              >
                Restore draft
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  clearBoardDraft()
                  setDraftOffer(null)
                }}
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showStorageWarn && storagePressure?.warning ? (
        <div className="aac-overlay-scrim" role="presentation">
          <div className="dash-card aac-storage-banner" role="alertdialog" aria-modal="true">
            <h2>Storage getting full</h2>
            <p className="fine-print">{storagePressure.detail}</p>
            <p className="fine-print">
              Used ~{formatBytes(storagePressure.usedBytes)}
              {storagePressure.quotaBytes
                ? ` of ~${formatBytes(storagePressure.quotaBytes)}`
                : ''}
              . Voice clips and photos stay on this device.
            </p>
            <div className="toggle-row wrap">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setShowStorageWarn(false)
                  requestVoiceBank()
                }}
              >
                Open Voice banking
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  ackStorageWarn()
                  setShowStorageWarn(false)
                }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}

type BoardPage =
  | 'core'
  | 'lists'
  | 'quickfires'
  | 'topics'
  | 'scripts'
  | 'big'
  | 'search'
  | `folder:${string}`

const PAGE_TITLES = {
  core: 'Core Words',
  lists: 'All Word Lists',
  quickfires: 'QuickFires',
  topics: 'Topics',
  scripts: 'Phrases',
  big: 'Big Grid',
  search: 'Find a word',
} as const

type IconName =
  | 'back'
  | 'home'
  | 'search'
  | 'target'
  | 'bulb'
  | 'moon'
  | 'bell'
  | 'more'
  | 'speech'
  | 'backspace'
  | 'flame'
  | 'chat'

const ICON_PATHS: Record<IconName, string> = {
  back: 'M15 5l-7 7 7 7',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 0 0-4-10z',
  moon: 'M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5z',
  bell: 'M6 16v-5a6 6 0 1 1 12 0v5l2 2H4l2-2zM10 21h4',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  speech: 'M4 5h16v11H10l-5 4v-4H4z',
  backspace: 'M9 5h12v14H9L3 12l6-7zM12 9l6 6M18 9l-6 6',
  flame: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  chat: 'M4 5h16v11H11l-5 4v-4H4z',
}

function Icon({ name }: { name: IconName }) {
  const filled = name === 'speech'
  return (
    <svg
      className={`aac-icon aac-icon-${name}`}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3.4 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}

function NavButton({
  label,
  icon,
  badge,
  active,
  disabled,
  onClick,
}: {
  label: string
  icon: IconName
  badge: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={`aac-nav-btn ${active ? 'is-active' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
    >
      <span className="aac-tile-badge" aria-hidden="true">
        {badge}
      </span>
      <Icon name={icon} />
      <span className="aac-nav-label">{label}</span>
    </button>
  )
}

function PageTile({
  label,
  emoji,
  tone,
  badge,
  theme,
  onClick,
}: {
  label: string
  emoji: string
  tone: 'folder' | 'social'
  badge?: boolean
  theme: AacSensoryTheme
  onClick: () => void
}) {
  const fitz = fitzgeraldTileStyle(tone, theme)
  return (
    <button
      type="button"
      className="aac-comm-card aac-tile-slp is-fitzgerald is-page-tile"
      role="listitem"
      aria-label={label}
      onClick={onClick}
      style={{
        background: fitz.background,
        borderColor: fitz.borderColor,
        color: fitz.color,
        borderStyle: 'solid',
      }}
    >
      {badge ? (
        <span className="aac-tile-badge" aria-hidden="true">
          →
        </span>
      ) : null}
      <span className="aac-comm-label">{label}</span>
      <span className="aac-comm-visual">
        <span className="aac-comm-emoji" aria-hidden="true">
          {emoji}
        </span>
      </span>
    </button>
  )
}

function AacWordButton({
  btn,
  prefs,
  displayLabel,
  theme,
  onActivate,
  onLongPress,
  onAbandon,
  absolute,
  glowing,
  scanHighlight,
  partnerHighlight,
  partnerUpcoming,
  coachingHighlight,
  cooldownCalm,
  badge,
  onMaskSwipe,
  onToggleMask,
  onToggleTextOnly,
}: {
  btn: AacButton
  prefs: AacPrefs
  displayLabel?: string
  theme: AacSensoryTheme
  onActivate: () => void
  onLongPress?: () => void
  /** Short/abandoned taps feed Fatigue Assist */
  onAbandon?: () => void
  absolute?: boolean
  glowing?: boolean
  scanHighlight?: boolean
  partnerHighlight?: boolean
  partnerUpcoming?: boolean
  coachingHighlight?: boolean
  /** Same-tile repeat cooldown — suppress bounce while cooling down. */
  cooldownCalm?: boolean
  /** Small arrow badge — this tile also opens another board page. */
  badge?: boolean
  onMaskSwipe?: () => void
  onToggleMask?: () => void
  /** Grown-up: hide/show symbol art for this button (literacy). */
  onToggleTextOnly?: () => void
}) {
  const visual = resolveAacVisual(btn, prefs.displayMode, prefs.symbolDisplay)
  const forms = btn.forms?.length
    ? btn.forms
    : wordFormsFor(btn.id, btn.label, prefs.boardLang === 'es' ? 'es' : 'en')
  const canForms = Boolean(prefs.wordFormsEnabled && forms.length > 1 && onLongPress)
  const touch = useAacTouch({
    delayMs: prefs.touchDelayMs,
    trigger: prefs.touchTrigger,
    animations: prefs.buttonAnimations && !cooldownCalm,
    onActivate,
    onLongPress: canForms ? onLongPress : undefined,
    dwellMs: prefs.dwellMs,
    onAbandon,
  })
  const fitz = fitzgeraldTileStyle(btn.partOfSpeech, theme)
  const isPhoto = visual.kind === 'photo'
  const isMulberry = visual.kind === 'mulberry'
  const textOnly = (prefs.textOnlyButtonIds ?? []).includes(btn.id)
  const showSymbol = shouldShowSymbol(
    btn,
    prefs.stripShowSymbols !== false,
    prefs.textOnlyButtonIds ?? [],
    prefs.symbolDisplay,
  )
  const style: CSSProperties = {
    ...(prefs.colorCoding
      ? {
          background: fitz.background,
          borderColor: fitz.borderColor,
          color: fitz.color,
          borderStyle: 'solid',
          ['--aac-fitz-border' as string]: fitz.borderColor,
          ['--aac-fitz-bg' as string]: fitz.background,
        }
      : {}),
    ...(absolute && typeof btn.row === 'number' && typeof btn.col === 'number'
      ? {
          gridRow: btn.row + 1,
          gridColumn: btn.col + 1,
        }
      : {}),
  }

  return (
    <button
      type="button"
      className={`aac-comm-card aac-tile-slp ${touch.className} ${
        prefs.highContrast ? 'is-contrast' : ''
      } ${prefs.colorCoding ? 'is-fitzgerald' : ''} ${isPhoto ? 'has-photo' : ''} ${
        isMulberry ? 'has-mulberry' : ''
      } ${glowing ? `is-model-glow ${prefs.strongTapHighlight ? 'is-strong-glow' : ''}` : ''} ${
        scanHighlight ? 'is-scan-highlight' : ''
      } ${partnerHighlight ? 'is-partner-path' : ''} ${
        partnerUpcoming ? 'is-partner-upcoming' : ''
      } ${coachingHighlight ? 'is-coaching-target' : ''} ${
        cooldownCalm ? 'is-cooldown-calm' : ''
      } ${btn.folderTile ? 'is-folder-tile' : ''} ${
        btn.masked ? 'is-masked-dim' : ''
      } ${textOnly || !showSymbol ? 'is-text-only' : ''}`}
      role="listitem"
      style={style}
      data-aac-id={btn.id}
      data-aac-row={typeof btn.row === 'number' ? btn.row : undefined}
      data-aac-col={typeof btn.col === 'number' ? btn.col : undefined}
      aria-label={
        btn.folderTile
          ? `${displayLabel || btn.label} folder`
          : displayLabel || btn.speak || btn.label
      }
      onPointerDown={touch.onPointerDown}
      onPointerUp={touch.onPointerUp}
      onPointerCancel={touch.onPointerCancel}
      onPointerLeave={touch.onPointerLeave}
      onPointerEnter={() => {
        touch.onPointerEnter()
        onMaskSwipe?.()
      }}
    >
      {badge ? (
        <span className="aac-tile-badge" aria-hidden="true">
          →
        </span>
      ) : null}
      {prefs.maskPaintMode && onToggleMask ? (
        <button
          type="button"
          className="aac-mask-eye"
          aria-label={btn.masked ? `Unmask ${btn.label}` : `Mask ${btn.label}`}
          onClick={(e) => {
            e.stopPropagation()
            onToggleMask()
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {btn.masked ? '👁️‍🗨️' : '👁️'}
        </button>
      ) : null}
      {onToggleTextOnly ? (
        <button
          type="button"
          className="aac-text-only-toggle"
          aria-label={
            textOnly
              ? `Show symbol for ${btn.label}`
              : `Hide symbol for ${btn.label}`
          }
          title="Symbol on/off"
          data-testid={`aac-text-only-${btn.id}`}
          onClick={(e) => {
            e.stopPropagation()
            onToggleTextOnly()
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {textOnly ? 'Aa' : '🔣'}
        </button>
      ) : null}
      {prefs.showLabels || prefs.audioLabels || textOnly || !showSymbol ? (
        <span className="aac-comm-label">{displayLabel || btn.label}</span>
      ) : null}
      {showSymbol && !textOnly ? (
        <span
          className={`aac-comm-visual ${isPhoto ? 'is-photo-frame' : ''} ${
            visual.kind === 'sign' ? 'is-sign-frame' : ''
          }`}
        >
          {visual.src ? (
            <img
              src={visual.src}
              alt=""
              className={`aac-comm-img ${visual.kind === 'sign' ? 'is-sign' : ''} ${
                visual.kind === 'mulberry' ? 'is-mulberry' : ''
              } ${isPhoto ? 'is-photo' : ''}`}
              draggable={false}
            />
          ) : (
            <span className="aac-comm-emoji" aria-hidden="true">
              {visual.emoji}
            </span>
          )}
        </span>
      ) : null}
      {showSymbol && !textOnly && visual.kind === 'sign' ? (
        <span className="aac-sign-badge" aria-hidden="true">
          ✋
        </span>
      ) : null}
      {btn.audioDataUrl ? (
        <span className="aac-voice-badge" aria-hidden="true">
          🎙️
        </span>
      ) : null}
    </button>
  )
}
