import { keepLocalRecentPhrases } from '../../utils/aacExportSanitize'
import { clearParentSession, isFullParentSessionValid } from '../../security/parentSession'
import { useFullParentSession, useKeepParentSessionAlive } from '../../hooks/useCaregiverSession'
import { PinGate } from '../../components/PinGate'
import { usePlaintextExportWarning } from '../../hooks/usePlaintextExportWarning'
import { getUserMediaKeepingSession } from '../../security/backgroundSession'
import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AacMulberryPicker } from '../../components/AacMulberryPicker'
import { AacPhotoCapture } from '../../components/AacPhotoCapture'
import { AacSessionNotes } from '../../components/AacSessionNotes'
import { AacVoiceBankModal } from '../../components/AacVoiceBankModal'
import { LockedGate } from '../../components/ParentLock'
import { VoicePicker } from '../../components/VoicePicker'
import { useDestructiveConfirm } from '../../hooks/useDestructiveConfirm'
import { SOFT_GATE_HONEST_COPY } from '../../security/destructiveActions'
import {
  applyBoardTemplate,
  BOARD_TEMPLATES,
  type AacBoardTemplateId,
} from '../../data/aacExtras'
import {
  AAC_BOARD_CONTEXTS,
  AAC_STAGES,
  DEFAULT_ABOUT_ME,
  DEFAULT_ATTENTION_PHRASE,
  FITZGERALD_COLORS,
  PRESET_CATEGORIES,
  REPEAT_COOLDOWN_OPTIONS,
  applyStageToLibrary,
  buttonsForCategoryEditor,
  type AacBoardContextId,
  type AacButton,
  type AacCategory,
  type AacDisplayMode,
  type AacLibrary,
  type AacPartOfSpeech,
  type AacPrefs,
  type AacStage,
} from '../../data/aacPresets'
import { QUICK_TALK_PACKS, packToStrip, parseQuickTalkList } from '../../data/aacQuickTalk'
import { mulberryUrl } from '../../data/mulberrySymbols'
import { useApp } from '../../store/AppContext'
import { printAacBoard } from '../../utils/aacBoardPdf'
import {
  downloadAacBoard,
  libraryFromAacBoardFile,
  parseAacBoardFile,
} from '../../utils/aacBoardTransfer'
import {
  AAC_BOARD_IMPORT_MAX_CHARS,
  importFileExceedsCap,
  importTextExceedsCap,
} from '../../utils/aacImportValidate'
import { readPhotoAsDataUrl } from '../../utils/imageFile'
import { AacSetup } from './AacSetup'

function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`
}

const POS_OPTIONS: { id: AacPartOfSpeech; label: string }[] = [
  { id: 'pronoun', label: 'Yellow · people / pronouns' },
  { id: 'verb', label: 'Green · verbs / actions' },
  { id: 'noun', label: 'Orange · nouns' },
  { id: 'adjective', label: 'Orange · descriptors / feelings' },
  { id: 'social', label: 'White · social / quick responses' },
  { id: 'misc', label: 'White · other' },
  { id: 'folder', label: 'Pink · folders / word lists' },
]

/**
 * Grown-up AAC editor — parents, SLPs, educators customize the board.
 * PIN-gated so kids cannot erase vocabulary.
 */
export function AacEditor() {
  const navigate = useNavigate()
  const { settings, updateSettings } = useApp()
  const { requestDestructive, destructiveModal } = useDestructiveConfirm()
  // Math/Quick-Edit parent session is not enough — editor always needs PIN.
  const [pinEntered, setUnlocked] = useState(false)
  const sessionOpen = useFullParentSession()
  const unlocked = pinEntered && sessionOpen
  const { confirmPlaintextExport, plaintextExportModal } = usePlaintextExportWarning()
  useKeepParentSessionAlive(unlocked)
  const library = settings.aacLibrary
  const [categoryId, setCategoryId] = useState(library.categories[0]?.id ?? 'core')
  const [editing, setEditing] = useState<AacButton | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [draftLabel, setDraftLabel] = useState('')
  const [draftSpeak, setDraftSpeak] = useState('')
  const [draftEmoji, setDraftEmoji] = useState('💬')
  const [draftCat, setDraftCat] = useState(categoryId)
  const [draftPos, setDraftPos] = useState<AacPartOfSpeech>('noun')
  const [draftPhoto, setDraftPhoto] = useState<string | undefined>()
  const [draftSign, setDraftSign] = useState<string | undefined>()
  const [draftAudio, setDraftAudio] = useState<string | undefined>()
  const [draftMulberry, setDraftMulberry] = useState<string | undefined>()
  const [draftBoardContext, setDraftBoardContext] = useState<AacBoardContextId | 'both'>('both')
  const [recording, setRecording] = useState(false)
  const [photoCapture, setPhotoCapture] = useState<'photo' | 'sign' | null>(null)
  const [mulberryOpen, setMulberryOpen] = useState(false)
  const [voiceBankOpen, setVoiceBankOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [qtCustomTitle, setQtCustomTitle] = useState('Today’s lesson')
  const [qtCustomList, setQtCustomList] = useState('')
  const [msg, setMsg] = useState('')
  const [photoError, setPhotoError] = useState('')
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  // Backgrounding or timeout ends the session: lock the editor and close private panels.
  useEffect(() => {
    if (!pinEntered || sessionOpen || isFullParentSessionValid()) return
    setUnlocked(false)
    setNotesOpen(false)
    setVoiceBankOpen(false)
    setPhotoCapture(null)
    if (mediaRecorder.current?.state === 'recording') mediaRecorder.current.stop()
  }, [pinEntered, sessionOpen])

  useEffect(() => {
    return () => {
      mediaRecorder.current?.stream.getTracks().forEach((t) => t.stop())
    }
  }, [])

  const saveLibrary = (next: AacLibrary) => {
    updateSettings({
      aacLibrary: next,
      customAacCards: next.buttons
        .filter((b) => b.source === 'custom')
        .map((b) => ({
          id: b.id,
          label: b.label,
          emoji: b.emoji,
          photoDataUrl: b.photoDataUrl,
        })),
    })
  }

  const updatePrefs = (patch: Partial<AacPrefs>) => {
    // Talk viewport is always the fixed 4×4 — never persist a layout that hid core cells.
    if (patch.gridLayout && patch.gridLayout !== '4x4') {
      patch = { ...patch, gridLayout: '4x4' }
    }
    saveLibrary({ ...library, prefs: { ...library.prefs, ...patch } })
    setMsg('Preferences saved.')
  }

  const buttonsInCat = buttonsForCategoryEditor(library, categoryId)

  const openNew = () => {
    setEditing(null)
    setDraftLabel('')
    setDraftSpeak('')
    setDraftEmoji('💬')
    setDraftCat(categoryId === 'core' ? 'family' : categoryId)
    setDraftPos('noun')
    setDraftPhoto(undefined)
    setDraftSign(undefined)
    setDraftAudio(undefined)
    setDraftMulberry(undefined)
    setDraftBoardContext(library.prefs.activeBoardContext)
    setPhotoError('')
    setShowForm(true)
  }

  const openEdit = (btn: AacButton) => {
    setEditing(btn)
    setDraftLabel(btn.label)
    setDraftSpeak(btn.speak || '')
    setDraftEmoji(btn.emoji)
    setDraftCat(btn.categoryId)
    setDraftPos(btn.partOfSpeech)
    setDraftPhoto(btn.photoDataUrl)
    setDraftSign(btn.signPhotoDataUrl)
    setDraftAudio(btn.audioDataUrl)
    setDraftMulberry(btn.mulberryFile)
    setDraftBoardContext(
      btn.categoryId === 'core' ? 'both' : (btn.boardContext ?? 'both'),
    )
    setPhotoError('')
    setShowForm(true)
  }

  const closeForm = () => {
    setShowForm(false)
    setEditing(null)
    setDraftLabel('')
    setDraftPhoto(undefined)
    setDraftSign(undefined)
    setDraftAudio(undefined)
    setDraftMulberry(undefined)
    setPhotoCapture(null)
    setMulberryOpen(false)
    stopRecording()
  }

  const onImage = (kind: 'photo' | 'sign', file: File | null) => {
    if (!file) return
    void readPhotoAsDataUrl(file).then((result) => {
      if (!result.ok) {
        setPhotoError(result.error)
        return
      }
      setPhotoError('')
      if (kind === 'photo') setDraftPhoto(result.dataUrl)
      else setDraftSign(result.dataUrl)
    })
  }

  const stopRecording = () => {
    try {
      mediaRecorder.current?.stop()
    } catch {
      /* ignore */
    }
    mediaRecorder.current?.stream.getTracks().forEach((t) => t.stop())
    mediaRecorder.current = null
    setRecording(false)
  }

  const startRecording = async () => {
    setPhotoError('')
    try {
      const stream = await getUserMediaKeepingSession({ audio: true })
      chunks.current = []
      const rec = new MediaRecorder(stream)
      mediaRecorder.current = rec
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data)
      }
      rec.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = () => {
          if (typeof reader.result === 'string') setDraftAudio(reader.result)
        }
        reader.readAsDataURL(blob)
        stream.getTracks().forEach((t) => t.stop())
        setRecording(false)
      }
      rec.start()
      setRecording(true)
      setMsg('Recording… release the mic when done.')
    } catch {
      setPhotoError('Microphone permission needed to record a voice clip.')
    }
  }

  const onMicPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    void startRecording()
  }

  const onMicPointerUp = () => {
    if (recording) stopRecording()
  }

  const saveButton = (e: FormEvent) => {
    e.preventDefault()
    const label = draftLabel.trim()
    if (!label) {
      setMsg('Add a word or phrase.')
      return
    }
    if (editing) {
      const buttons = library.buttons.map((b) =>
        b.id === editing.id
          ? {
              ...b,
              label,
              speak: draftSpeak.trim() || undefined,
              emoji: draftEmoji.trim() || '💬',
              categoryId: draftCat,
              partOfSpeech: draftPos,
              photoDataUrl: draftPhoto,
              signPhotoDataUrl: draftSign,
              audioDataUrl: draftAudio,
              mulberryFile: draftMulberry,
              boardContext: draftCat === 'core' ? 'both' : draftBoardContext,
            }
          : b,
      )
      saveLibrary({ ...library, buttons })
      setMsg(`Updated “${label}”.`)
    } else {
      const btn: AacButton = {
        id: newId('aac'),
        label,
        speak: draftSpeak.trim() || undefined,
        emoji: draftEmoji.trim() || '💬',
        categoryId: draftCat,
        partOfSpeech: draftPos,
        photoDataUrl: draftPhoto,
        signPhotoDataUrl: draftSign,
        audioDataUrl: draftAudio,
        mulberryFile: draftMulberry,
        boardContext: draftCat === 'core' ? 'both' : draftBoardContext,
        order: library.buttons.filter((b) => b.categoryId === draftCat).length,
        source: 'custom',
      }
      saveLibrary({ ...library, buttons: [...library.buttons, btn] })
      setMsg(`Added “${label}”.`)
      setCategoryId(draftCat)
    }
    closeForm()
  }

  const toggleMasked = (id: string) => {
    saveLibrary({
      ...library,
      buttons: library.buttons.map((b) => (b.id === id ? { ...b, masked: !b.masked } : b)),
    })
    setMsg('Mask updated — slot stays put for muscle memory.')
  }

  const exportBoard = () => {
    confirmPlaintextExport('board-json', () => {
      downloadAacBoard(library)
      setMsg('Unencrypted board file downloaded. Share it only with people you trust.')
    })
  }

  const printBoard = () => {
    confirmPlaintextExport('print-board', () => {
      const ok = printAacBoard(library)
      setMsg(ok ? 'Print dialog opened for low-tech board backup.' : 'Printing is not available here.')
    })
  }

  const applyTemplate = (id: AacBoardTemplateId) => {
    saveLibrary(applyBoardTemplate(library, id))
    const t = BOARD_TEMPLATES.find((x) => x.id === id)
    setMsg(t ? `Applied “${t.title}” template.` : 'Template applied.')
  }

  const importBoard = (file: File | null) => {
    if (!file) return
    if (importFileExceedsCap(file, AAC_BOARD_IMPORT_MAX_CHARS)) {
      setMsg('That board file is too large to import safely on this device.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const raw = String(reader.result ?? '')
        if (importTextExceedsCap(raw, AAC_BOARD_IMPORT_MAX_CHARS)) {
          setMsg('That board file is too large to import safely on this device.')
          return
        }
        const parsed = JSON.parse(raw)
        const board = parseAacBoardFile(parsed)
        if (!board) {
          setMsg('That file is not a Soft Steps AAC board.')
          return
        }
        const gate = requestDestructive(
          'import-board',
          () => {
            saveLibrary(keepLocalRecentPhrases(libraryFromAacBoardFile(board), library))
            setMsg('Board imported — layout, masks, and media applied.')
          },
          { confirmLabel: 'Import board' },
        )
        if (!gate.ok) setMsg(gate.reason)
      } catch {
        setMsg('Could not read that board file.')
      }
    }
    reader.readAsText(file)
  }

  const removeCustom = (id: string) => {
    const btn = library.buttons.find((b) => b.id === id)
    if (!btn || btn.source !== 'custom') {
      setMsg('Preset words can be hidden, not deleted.')
      return
    }
    const gate = requestDestructive(
      'delete-button',
      () => {
        saveLibrary({ ...library, buttons: library.buttons.filter((b) => b.id !== id) })
        setMsg('Removed custom word.')
      },
      { detail: `“${btn.label}”`, confirmLabel: 'Delete word' },
    )
    if (!gate.ok) setMsg(gate.reason)
  }

  const addCategory = () => {
    const title = window.prompt('New category name')
    if (!title?.trim()) return
    const cat: AacCategory = {
      id: newId('cat'),
      title: title.trim(),
      emoji: '📁',
      order: library.categories.length,
      source: 'custom',
    }
    saveLibrary({ ...library, categories: [...library.categories, cat] })
    setCategoryId(cat.id)
    setMsg(`Category “${cat.title}” added.`)
  }

  return (
    <section className="care-page aac-editor">
      <LockedGate
        unlocked={unlocked}
        onUnlock={() => setUnlocked(true)}
        onCancel={() => navigate('/')}
      >
        <header className="activity-header">
          <Link to="/" className="back-link">
            ← Talk
          </Link>
          <div className="activity-meta">
            <p className="eyebrow">Parents · SLPs · Educators</p>
            <h1>AAC editor</h1>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => {
              setUnlocked(false)
              clearParentSession()
            }}>
            Lock
          </button>
        </header>

        <p className="prompt">
          Customize words, real photos, sign pictures, and voice clips. Positions stay fixed for
          motor planning — Soft Steps never rearranges by how often a word is tapped. Grow the age
          stage when your child is ready; earlier words keep their exact cells.
        </p>

        <article className="dash-card">
          <h2>Grow with your child</h2>
          <p className="fine-print">
            Current: {AAC_STAGES.find((s) => s.id === library.prefs.stage)?.agesLabel} ·{' '}
            {library.prefs.gridLayout.replace('x', '×')}. Moving up only unlocks more slots and
            folders — it does not move Want, Help, More, Yes, No, or All Done.
          </p>
          <div className="toggle-row wrap">
            {AAC_STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`chip ${library.prefs.stage === s.id ? 'is-active' : ''}`}
                onClick={() => {
                  saveLibrary(applyStageToLibrary(library, s.id as AacStage))
                  setMsg(`Board set to ${s.agesLabel} (${s.defaultLayout.replace('x', '×')}).`)
                }}
              >
                {s.agesLabel}
              </button>
            ))}
          </div>
        </article>

        <AacSetup embedded />

        <article className="dash-card">
          <h2>Home / School board</h2>
          <p className="fine-print">
            Switch fringe vocabulary for clinic vs home. Core words (Want, Help, More…) stay in the
            exact same slots on both boards.
          </p>
          <div className="toggle-row wrap">
            {AAC_BOARD_CONTEXTS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip ${library.prefs.activeBoardContext === c.id ? 'is-active' : ''}`}
                onClick={() => updatePrefs({ activeBoardContext: c.id })}
                title={c.blurb}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
          <p className="fine-print">
            Editing list below shows the <strong>{library.prefs.activeBoardContext}</strong> board
            plus shared words.
          </p>
        </article>

        <article className="dash-card">
          <h2>Classroom Quick-Talk</h2>
          <p className="fine-print">
            Load temporary fringe words for today’s lesson (pumpkin, bus, zoo…). Clearing the strip
            never touches the child’s permanent home vocabulary.
          </p>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.quickTalkEnabled}
              onChange={(e) => updatePrefs({ quickTalkEnabled: e.target.checked })}
            />
            Show Quick-Talk strip on Talk when loaded
          </label>
          {library.quickTalk ? (
            <p className="save-toast" role="status">
              Active: <strong>{library.quickTalk.title}</strong> (
              {library.quickTalk.words.map((w) => w.label).join(', ')})
            </p>
          ) : (
            <p className="fine-print">No Quick-Talk strip loaded.</p>
          )}
          <div className="toggle-row wrap">
            {QUICK_TALK_PACKS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                className="chip"
                title={pack.blurb}
                onClick={() => {
                  saveLibrary({ ...library, quickTalk: packToStrip(pack) })
                  setMsg(`Loaded Quick-Talk: ${pack.title}`)
                }}
              >
                {pack.emoji} {pack.title}
              </button>
            ))}
          </div>
          <label className="field-label">
            Custom strip title
            <input
              className="text-input"
              value={qtCustomTitle}
              onChange={(e) => setQtCustomTitle(e.target.value)}
              maxLength={48}
            />
          </label>
          <label className="field-label">
            Words (comma-separated)
            <input
              className="text-input"
              value={qtCustomList}
              onChange={(e) => setQtCustomList(e.target.value)}
              placeholder="pumpkin, leaf, fall"
              maxLength={200}
            />
          </label>
          <div className="confirm-row">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const strip = parseQuickTalkList(qtCustomTitle, qtCustomList)
                if (!strip) {
                  setMsg('Add at least one word for Quick-Talk.')
                  return
                }
                saveLibrary({ ...library, quickTalk: strip })
                setMsg(`Loaded custom Quick-Talk: ${strip.title}`)
              }}
            >
              Load custom strip
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!library.quickTalk}
              onClick={() => {
                saveLibrary({ ...library, quickTalk: null })
                setMsg('Quick-Talk cleared — permanent board unchanged.')
              }}
            >
              Clear Quick-Talk
            </button>
          </div>
        </article>

        <article className="dash-card">
          <h2>Classroom audio &amp; First–Then</h2>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.firstThenBarEnabled}
              onChange={(e) => updatePrefs({ firstThenBarEnabled: e.target.checked })}
            />
            Show First–Then Schedule Bar on Talk
          </label>
          <p className="fine-print">
            Off by default to keep Talk uncluttered. When on, set FIRST / THEN on Talk while a
            parent session is unlocked (tap a slot). Children tap to hear “First …, then …”.
          </p>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.classroomVolumeBoost}
              onChange={(e) => updatePrefs({ classroomVolumeBoost: e.target.checked })}
            />
            Classroom volume boost (louder TTS / clips in noisy rooms)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.strongTapHighlight}
              onChange={(e) => updatePrefs({ strongTapHighlight: e.target.checked })}
            />
            Strong tap highlight + “Tapped” banner (teacher visibility)
          </label>
        </article>

        <article className="dash-card">
          <h2>Attention &amp; body check</h2>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.attentionEnabled}
              onChange={(e) => updatePrefs({ attentionEnabled: e.target.checked })}
            />
            Show “Excuse me / Look!” attention bell on Talk
          </label>
          <label className="field-label">
            Attention phrase
            <input
              className="text-input"
              value={library.prefs.attentionPhrase}
              onChange={(e) => updatePrefs({ attentionPhrase: e.target.value })}
              maxLength={80}
            />
          </label>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => updatePrefs({ attentionPhrase: DEFAULT_ATTENTION_PHRASE })}
          >
            Reset phrase
          </button>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.bodyCheckEnabled}
              onChange={(e) => updatePrefs({ bodyCheckEnabled: e.target.checked })}
            />
            Show Pain &amp; Body Check on Talk (one-tap, no folders)
          </label>
        </article>

        <article className="dash-card">
          <h2>Board layout &amp; core words</h2>
          <p className="fine-print">
            Talk uses a fixed <strong>4×4</strong> Fitzgerald core. Legacy smaller layouts are no
            longer offered here — they used to hide core cells without moving slots. Motor-planning
            positions stay absolute; stage and masks only show or hide words in place.
          </p>
          <div className="toggle-row wrap" role="group" aria-label="Core layout">
            <button type="button" className="chip is-active" disabled title="Fixed Fitzgerald core">
              4×4 core (locked)
            </button>
          </div>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.showFolders}
              onChange={(e) => updatePrefs({ showFolders: e.target.checked })}
            />
            Show category folders (Feelings, Food, People, Places, ASL Signs…)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.highContrast}
              onChange={(e) => updatePrefs({ highContrast: e.target.checked })}
            />
            High-contrast icons (starter-friendly)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.audioLabels}
              onChange={(e) => updatePrefs({ audioLabels: e.target.checked })}
            />
            Audio labels (speak word on activate)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.corePinned}
              onChange={(e) => updatePrefs({ corePinned: e.target.checked })}
            />
            Keep core words on the main board
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.colorCoding}
              onChange={(e) => updatePrefs({ colorCoding: e.target.checked })}
            />
            Fitzgerald Key color coding
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.modelMode}
              onChange={(e) => updatePrefs({ modelMode: e.target.checked })}
            />
            Model mode (glow + speak, don’t fill sentence strip)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.wordFormsEnabled}
              onChange={(e) => updatePrefs({ wordFormsEnabled: e.target.checked })}
            />
            Press-and-hold word forms (eat → eating / ate…)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.showMaskedSlots}
              onChange={(e) => updatePrefs({ showMaskedSlots: e.target.checked })}
            />
            Show empty reserved slots for masked words
          </label>
          {library.prefs.colorCoding ? (
            <ul className="aac-fitz-legend">
              {POS_OPTIONS.map((p) => (
                <li key={p.id} style={{ background: FITZGERALD_COLORS[p.id].bg }}>
                  {p.label}
                </li>
              ))}
            </ul>
          ) : null}
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.largeButtons}
              onChange={(e) => updatePrefs({ largeButtons: e.target.checked })}
            />
            Large buttons
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.showLabels}
              onChange={(e) => updatePrefs({ showLabels: e.target.checked })}
            />
            Show word labels
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.messageBar}
              onChange={(e) => updatePrefs({ messageBar: e.target.checked })}
            />
            Sentence strip (message window)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.speakOnTap}
              onChange={(e) => updatePrefs({ speakOnTap: e.target.checked })}
            />
            Speak each word when activated
          </label>
        </article>

        <article className="dash-card">
          <h2>Pictures &amp; display</h2>
          <p className="fine-print">
            Soft Steps includes the full Mulberry Symbols set (3,436 SVGs, CC BY-SA 4.0 © Steve Lee).
            Auto mode prefers a parent photo when present, otherwise Mulberry, then emoji.
          </p>
          <div className="toggle-row wrap">
            {(
              [
                ['auto', 'Auto (photo → Mulberry → sign → emoji)'],
                ['mulberry', 'Mulberry Symbols'],
                ['photo', 'Photo first'],
                ['sign', 'Sign image first'],
                ['emoji', 'Emoji only'],
              ] as [AacDisplayMode, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${library.prefs.displayMode === id ? 'is-active' : ''}`}
                onClick={() => updatePrefs({ displayMode: id })}
              >
                {label}
              </button>
            ))}
          </div>
        </article>

        <article className="dash-card">
          <h2>Board templates</h2>
          <p className="fine-print">
            One-tap starter layouts. Templates change stage/grid and optional masks — they do not move
            permanent core slots.
          </p>
          <div className="toggle-row wrap">
            {BOARD_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="chip"
                onClick={() => applyTemplate(t.id)}
                title={t.blurb}
              >
                {t.emoji} {t.title}
              </button>
            ))}
          </div>
        </article>

        <article className="dash-card">
          <h2>Access &amp; modeling</h2>
          <p className="fine-print">Dwell, scanning, partner path, phrases, and device status.</p>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.phrasesBarEnabled}
              onChange={(e) => updatePrefs({ phrasesBarEnabled: e.target.checked })}
            />
            Phrases bar (saved + recent)
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.scriptsFolderEnabled}
              onChange={(e) => updatePrefs({ scriptsFolderEnabled: e.target.checked })}
            />
            Scripts folder on Talk
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.partnerModelEnabled}
              onChange={(e) => updatePrefs({ partnerModelEnabled: e.target.checked })}
            />
            Partner modeling path highlight
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.scanningEnabled}
              onChange={(e) => updatePrefs({ scanningEnabled: e.target.checked })}
            />
            Switch scanning (Space / Enter / Select)
          </label>
          <p className="field-label">Scan pattern</p>
          <div className="toggle-row wrap" role="group" aria-label="Scan pattern">
            <button
              type="button"
              className={`chip ${library.prefs.scanningMode === 'linear' ? 'is-active' : ''}`}
              onClick={() => updatePrefs({ scanningMode: 'linear' })}
            >
              Linear
            </button>
            <button
              type="button"
              className={`chip ${library.prefs.scanningMode === 'rowcol' ? 'is-active' : ''}`}
              onClick={() => updatePrefs({ scanningMode: 'rowcol' })}
            >
              Row → column
            </button>
          </div>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.showDeviceStatus}
              onChange={(e) => updatePrefs({ showDeviceStatus: e.target.checked })}
            />
            Battery + offline status chip
          </label>
          <p className="field-label">Dwell activation</p>
          <div className="toggle-row wrap" role="group" aria-label="Dwell time">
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
                className={`chip ${library.prefs.dwellMs === opt.ms ? 'is-active' : ''}`}
                onClick={() => updatePrefs({ dwellMs: opt.ms })}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="field-label">Scan speed</p>
          <div className="toggle-row wrap" role="group" aria-label="Scan speed">
            {(
              [
                { ms: 800 as const, label: 'Fast' },
                { ms: 1200 as const, label: 'Medium' },
                { ms: 1800 as const, label: 'Slow' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.ms}
                type="button"
                className={`chip ${library.prefs.scanningSpeedMs === opt.ms ? 'is-active' : ''}`}
                onClick={() => updatePrefs({ scanningSpeedMs: opt.ms })}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="field-label">Partner path (core ids, comma-separated)</p>
          <input
            className="text-input"
            value={library.partnerModelPath.join(', ')}
            onChange={(e) => {
              const partnerModelPath = e.target.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
              saveLibrary({ ...library, partnerModelPath })
            }}
            placeholder="i, want, more"
            aria-label="Partner modeling path button ids"
          />
          <div className="confirm-row" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="btn btn-ghost" onClick={() => setVoiceBankOpen(true)}>
              Voice banking
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setNotesOpen(true)}>
              Session notes
            </button>
          </div>
        </article>

        <article className="dash-card">
          <h2>Voice (on-device TTS)</h2>
          <p className="fine-print">
            Uses the device speech engine (offline). Pick a kid-friendly system voice in Grown-ups,
            then tune pitch &amp; speed for Talk.
          </p>
          <VoicePicker
            voiceURI={settings.sensory.voiceURI}
            voiceStyle={settings.sensory.voiceStyle}
            voiceRegion={library.prefs.voiceRegion}
            onChange={({ voiceURI, voiceStyle, voiceRegion }) => {
              updateSettings({
                sensory: { ...settings.sensory, voiceURI, voiceStyle },
                aacLibrary: {
                  ...library,
                  prefs: {
                    ...library.prefs,
                    voiceRegion: voiceRegion ?? library.prefs.voiceRegion,
                  },
                },
              })
              setMsg('Voice updated.')
            }}
          />
          <label className="field-label">
            Pitch ({library.prefs.speechPitch.toFixed(2)})
            <input
              type="range"
              min={0.7}
              max={1.6}
              step={0.02}
              value={library.prefs.speechPitch}
              onChange={(e) => updatePrefs({ speechPitch: Number(e.target.value) })}
            />
          </label>
          <label className="field-label">
            Default speed ({library.prefs.speechRate.toFixed(2)})
            <input
              type="range"
              min={0.6}
              max={1.2}
              step={0.02}
              value={library.prefs.speechRate}
              onChange={(e) => updatePrefs({ speechRate: Number(e.target.value) })}
            />
          </label>
          <label className="field-label">
            Default volume ({Math.round((library.prefs.speechVolume ?? 1) * 100)}%)
            <input
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              value={library.prefs.speechVolume ?? 1}
              onChange={(e) => updatePrefs({ speechVolume: Number(e.target.value) })}
            />
          </label>
          <p className="fine-print">
            Board defaults seed new profiles. Per-child rate/volume live under Grown-ups → Kid
            profiles and override Speak on Talk.
          </p>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.lockToTalkOnLaunch}
              onChange={(e) => updatePrefs({ lockToTalkOnLaunch: e.target.checked })}
            />
            Lock to Talk on launch
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.softKioskEnabled}
              onChange={(e) => updatePrefs({ softKioskEnabled: e.target.checked })}
            />
            Soft kiosk (trap casual Back while locked)
          </label>
        </article>

        <article className="dash-card">
          <h2>Touch &amp; sensory</h2>
          <p className="fine-print">Hold delay and speak-on-release help accidental taps.</p>
          <p className="field-label">Repeat tap cooldown (anti-stimming)</p>
          <p className="fine-print">
            Blocks mashing the same tile again for a moment — different words stay instant for
            sentence building. Sentence-strip Speak and the Medical emergency card always talk
            immediately, even mid-cooldown. Try 1.5s for quiet classrooms.
          </p>
          <div className="toggle-row wrap" role="group" aria-label="Repeat tap cooldown">
            {REPEAT_COOLDOWN_OPTIONS.map((opt) => (
              <button
                key={opt.ms}
                type="button"
                className={`chip ${library.prefs.repeatCooldownMs === opt.ms ? 'is-active' : ''}`}
                onClick={() => updatePrefs({ repeatCooldownMs: opt.ms })}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="toggle-row wrap">
            {([0, 200, 400, 600] as const).map((ms) => (
              <button
                key={ms}
                type="button"
                className={`chip ${library.prefs.touchDelayMs === ms ? 'is-active' : ''}`}
                onClick={() => updatePrefs({ touchDelayMs: ms })}
              >
                {ms === 0 ? 'No delay' : `${ms} ms hold`}
              </button>
            ))}
          </div>
          <div className="toggle-row wrap">
            <button
              type="button"
              className={`chip ${library.prefs.touchTrigger === 'press' ? 'is-active' : ''}`}
              onClick={() => updatePrefs({ touchTrigger: 'press' })}
            >
              Speak on press
            </button>
            <button
              type="button"
              className={`chip ${library.prefs.touchTrigger === 'release' ? 'is-active' : ''}`}
              onClick={() => updatePrefs({ touchTrigger: 'release' })}
            >
              Speak on release
            </button>
          </div>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.buttonAnimations}
              onChange={(e) => updatePrefs({ buttonAnimations: e.target.checked })}
            />
            Soft button press animation
          </label>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.tapSounds}
              onChange={(e) => updatePrefs({ tapSounds: e.target.checked })}
            />
            Soft tap sound (off by default — calmer)
          </label>
        </article>

        <article className="dash-card">
          <h2>About me (emergency)</h2>
          <label className="check-line">
            <input
              type="checkbox"
              checked={library.prefs.aboutMeEnabled}
              onChange={(e) => updatePrefs({ aboutMeEnabled: e.target.checked })}
            />
            Show “About me” button on Talk
          </label>
          <label className="field-label">
            Spoken message
            <textarea
              className="text-input"
              rows={3}
              value={library.prefs.aboutMeText}
              onChange={(e) => updatePrefs({ aboutMeText: e.target.value })}
              maxLength={400}
            />
          </label>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => updatePrefs({ aboutMeText: DEFAULT_ABOUT_ME })}
          >
            Reset to default message
          </button>
        </article>

        <article className="dash-card aac-guided-access">
          <h2>Keep Talk open (Guided Access / App Pinning)</h2>
          <p>
            On Talk, tap the corner <strong>padlock</strong> to hide Home and Edit (tap again and
            solve a quick math check to unlock). For stronger device-level locking, use Guided
            Access / App Pinning so your child can’t leave Soft Steps entirely.
          </p>
          <h3>iPhone / iPad — Guided Access</h3>
          <ol>
            <li>Settings → Accessibility → Guided Access → turn On</li>
            <li>Open Soft Steps → Talk</li>
            <li>Triple-click the Side (or Home) button → Start</li>
            <li>To exit: triple-click → enter your Guided Access passcode</li>
          </ol>
          <h3>Android — App Pinning</h3>
          <ol>
            <li>Settings → Security (or Biometrics) → App pinning → On</li>
            <li>Open Soft Steps → Talk</li>
            <li>Recents / Overview → pin Soft Steps</li>
            <li>Unpin with the gesture your phone shows (often hold Back + Overview)</li>
          </ol>
          <p className="fine-print">
            Soft Steps itself stays offline-first for Talk — no account, no cloud tracking of AAC
            taps.
          </p>
        </article>

        <div className="tool-picker wrap">
          {library.categories
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((c) => (
              <button
                key={c.id}
                type="button"
                className={`chip ${categoryId === c.id ? 'is-active' : ''}`}
                onClick={() => setCategoryId(c.id)}
              >
                {c.emoji} {c.title}
                {c.hidden ? ' (hidden)' : ''}
              </button>
            ))}
          <button type="button" className="chip chip-new" onClick={addCategory}>
            + Category
          </button>
        </div>

        <article className="dash-card">
          <h2>Export &amp; share board</h2>
          <p className="fine-print">
            Soft Steps stays offline-first (no accounts / no realtime cloud). This board file and
            printout are not encrypted. For personal or health-related content, use an encrypted
            backup in Grown-ups → Backup &amp; restore.
          </p>
          <div className="confirm-row">
            <button type="button" className="btn btn-primary" onClick={exportBoard}>
              Export AAC board
            </button>
            <button type="button" className="btn btn-ghost" onClick={printBoard}>
              Print PDF / backup
            </button>
            <label className="btn btn-ghost upload-btn">
              Import board file
              <input
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => importBoard(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </article>

        <div className="confirm-row">
          <button type="button" className="btn btn-primary" onClick={openNew}>
            + Add word
          </button>
        </div>

        {showForm ? (
          <form className="aac-add-form" onSubmit={saveButton}>
            <h3>{editing ? `Edit “${editing.label}”` : 'New word'}</h3>
            <label className="field-label">
              Word / phrase
              <input
                className="text-input"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                maxLength={48}
                required
              />
            </label>
            <label className="field-label">
              Spoken aloud (optional)
              <input
                className="text-input"
                value={draftSpeak}
                onChange={(e) => setDraftSpeak(e.target.value)}
                placeholder="Defaults to the word above"
                maxLength={80}
              />
            </label>
            <label className="field-label">
              Emoji fallback
              <input
                className="text-input"
                value={draftEmoji}
                onChange={(e) => setDraftEmoji(e.target.value)}
                maxLength={8}
              />
            </label>
            <label className="field-label">
              Category
              <select
                className="text-input"
                value={draftCat}
                onChange={(e) => setDraftCat(e.target.value)}
              >
                {library.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Fitzgerald color
              <select
                className="text-input"
                value={draftPos}
                onChange={(e) => setDraftPos(e.target.value as AacPartOfSpeech)}
              >
                {POS_OPTIONS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            {draftCat !== 'core' ? (
              <label className="field-label">
                Show on board
                <select
                  className="text-input"
                  value={draftBoardContext}
                  onChange={(e) =>
                    setDraftBoardContext(e.target.value as AacBoardContextId | 'both')
                  }
                >
                  <option value="both">Both Home &amp; School</option>
                  <option value="home">Home board only</option>
                  <option value="school">School board only</option>
                </select>
              </label>
            ) : null}

            <div className="aac-upload-row">
              <div>
                <p className="fine-print">Mulberry Symbols</p>
                {draftMulberry ? (
                  <img
                    src={mulberryUrl(draftMulberry)}
                    alt=""
                    className="aac-photo-preview"
                  />
                ) : null}
                <div className="confirm-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setMulberryOpen(true)}
                  >
                    Pick Mulberry
                  </button>
                  {draftMulberry ? (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setDraftMulberry(undefined)}
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
                {draftMulberry ? (
                  <p className="fine-print">{draftMulberry.replace(/\.svg$/i, '')}</p>
                ) : null}
              </div>
              <div>
                <p className="fine-print">Photo (cup, toy, pet, Grandma…)</p>
                {draftPhoto ? <img src={draftPhoto} alt="" className="aac-photo-preview" /> : null}
                <div className="confirm-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setPhotoCapture('photo')}
                  >
                    Snap &amp; crop
                  </button>
                  <label className="btn btn-ghost upload-btn">
                    Choose file
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      hidden
                      onChange={(e) => onImage('photo', e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
                {draftPhoto ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setDraftPhoto(undefined)}
                  >
                    Remove photo
                  </button>
                ) : null}
              </div>
              <div>
                <p className="fine-print">Sign language image</p>
                {draftSign ? <img src={draftSign} alt="" className="aac-photo-preview" /> : null}
                <div className="confirm-row">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setPhotoCapture('sign')}
                  >
                    Snap &amp; crop
                  </button>
                  <label className="btn btn-ghost upload-btn">
                    Choose file
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      hidden
                      onChange={(e) => onImage('sign', e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
                {draftSign ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setDraftSign(undefined)}
                  >
                    Remove sign
                  </button>
                ) : null}
              </div>
            </div>

            <div className="aac-voice-record">
              <p className="fine-print">
                Family voice — hold the mic, say the word, release. Plays instead of TTS.
              </p>
              {draftAudio ? (
                <audio controls src={draftAudio} className="aac-audio-preview">
                  <track kind="captions" />
                </audio>
              ) : null}
              <div className="confirm-row">
                <button
                  type="button"
                  className={`btn aac-mic-hold ${recording ? 'is-recording btn-primary' : 'btn-ghost'}`}
                  onPointerDown={onMicPointerDown}
                  onPointerUp={onMicPointerUp}
                  onPointerCancel={onMicPointerUp}
                  onPointerLeave={onMicPointerUp}
                  aria-pressed={recording}
                  aria-label="Hold to record family voice"
                >
                  {recording ? '🎙️ Recording… release' : '🎙️ Hold to record'}
                </button>
                {draftAudio ? (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setDraftAudio(undefined)}
                  >
                    Remove clip
                  </button>
                ) : null}
              </div>
            </div>

            {photoError ? <p className="form-error">{photoError}</p> : null}
            <p className="fine-print">
              Photos and voice clips stay on this device. Nothing is uploaded to Soft Steps servers.
            </p>
            <div className="confirm-row">
              <button type="submit" className="btn btn-primary">
                Save word
              </button>
              <button type="button" className="btn btn-ghost" onClick={closeForm}>
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <p className="fine-print">
          Mask keeps the button’s permanent slot empty for progressive vocabulary — it does not
          rearrange the grid.
        </p>
        <ul className="aac-edit-list">
          {buttonsInCat.map((btn) => (
            <li key={btn.id} className={btn.masked ? 'is-masked' : ''}>
              <button type="button" className="aac-edit-row" onClick={() => openEdit(btn)}>
                {btn.photoDataUrl ? (
                  <img src={btn.photoDataUrl} alt="" className="aac-edit-thumb" />
                ) : btn.signPhotoDataUrl ? (
                  <img src={btn.signPhotoDataUrl} alt="" className="aac-edit-thumb" />
                ) : (
                  <span
                    className="aac-edit-swatch"
                    style={{ background: FITZGERALD_COLORS[btn.partOfSpeech].bg }}
                    aria-hidden="true"
                  >
                    {btn.emoji}
                  </span>
                )}
                <span>
                  <strong>{btn.label}</strong>
                  <span className="fine-print">
                    {btn.source === 'preset' ? 'Preset' : 'Custom'} · {btn.partOfSpeech}
                    {btn.mulberryFile ? ' · Mulberry' : ''}
                    {btn.photoDataUrl ? ' · photo' : ''}
                    {btn.signPhotoDataUrl ? ' · sign' : ''}
                    {btn.audioDataUrl ? ' · voice' : ''}
                    {btn.masked ? ' · masked' : ''}
                  </span>
                </span>
              </button>
              <div className="aac-edit-actions">
                <button type="button" className="btn btn-ghost" onClick={() => toggleMasked(btn.id)}>
                  {btn.masked ? 'Unmask' : 'Mask'}
                </button>
                {btn.source === 'custom' ? (
                  <button type="button" className="btn btn-ghost" onClick={() => removeCustom(btn.id)}>
                    Delete
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>

        {msg ? (
          <p className="save-toast" role="status">
            {msg}
          </p>
        ) : null}

        <p className="fine-print">
          Parental gate: open from Talk after the math check, then this PIN unlock. Destructive
          deletes and imports ask for a second confirm. {SOFT_GATE_HONEST_COPY} Preset categories:{' '}
          {PRESET_CATEGORIES.map((c) => c.title).join(', ')}.
        </p>

        {destructiveModal}
        {plaintextExportModal}

        {photoCapture ? (
          <AacPhotoCapture
            title={photoCapture === 'photo' ? 'Snap a real-life photo' : 'Snap a sign photo'}
            onCancel={() => setPhotoCapture(null)}
            onCapture={(dataUrl) => {
              if (photoCapture === 'photo') setDraftPhoto(dataUrl)
              else setDraftSign(dataUrl)
              setPhotoCapture(null)
              setPhotoError('')
              setMsg('Photo cropped and ready — Save word to keep it.')
            }}
          />
        ) : null}

        {mulberryOpen ? (
          <AacMulberryPicker
            currentFile={draftMulberry}
            onPick={(file) => {
              setDraftMulberry(file)
              setMulberryOpen(false)
              setMsg('Mulberry symbol selected — Save word to keep it.')
            }}
            onClear={() => setDraftMulberry(undefined)}
            onClose={() => setMulberryOpen(false)}
          />
        ) : null}

        {voiceBankOpen ? (
          <AacVoiceBankModal
            buttons={library.buttons}
            voiceBank={library.voiceBank}
            onSave={(buttonId, dataUrl) => {
              saveLibrary({
                ...library,
                voiceBank: { ...library.voiceBank, [buttonId]: dataUrl },
              })
              setMsg('Voice clip saved for that word.')
            }}
            onClear={(buttonId) => {
              const next = { ...library.voiceBank }
              delete next[buttonId]
              saveLibrary({ ...library, voiceBank: next })
              setMsg('Voice clip cleared.')
            }}
            onClose={() => setVoiceBankOpen(false)}
          />
        ) : null}

        {notesOpen ? (
          <PinGate title="PIN for session notes" onCancel={() => setNotesOpen(false)}>
            <AacSessionNotes
              notes={library.sessionNotes}
              onChange={(sessionNotes) => saveLibrary({ ...library, sessionNotes })}
              onClose={() => setNotesOpen(false)}
            />
          </PinGate>
        ) : null}
      </LockedGate>
    </section>
  )
}
