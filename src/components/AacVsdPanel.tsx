import { useMemo, useState } from 'react'
import {
  SAMPLE_VSD_SCENES,
  type AacVsdHotspot,
  type AacVsdScene,
} from '../data/aacVsd'
import { resolveAacLabel, type AacBoardLang } from '../data/aacI18n'
import type { AacButton } from '../data/aacPresets'
import { cssBackgroundImageUrl } from '../utils/aacMediaAllowlist'

const DEFAULT_SUGGEST = ['look', 'want', 'more', 'help', 'i']

type Props = {
  customScenes: AacVsdScene[]
  buttons: AacButton[]
  boardLang?: AacBoardLang
  onActivateSuggestion: (btn: AacButton) => void
  onSpeakHotspot: (text: string) => void
  onSaveCustom: (scene: AacVsdScene) => void
  onClose: () => void
  /** Upload / hotspot edit — caller gates with grown-up math session. */
  allowEdit?: boolean
  onRequestEdit?: () => void
}

/**
 * VSD + grid hybrid — scene hotspots suggest fringe/core words (slots never move).
 * Uploaded photos get an on-panel hotspot editor (tap scene to place / edit).
 */
export function AacVsdPanel({
  customScenes,
  buttons,
  boardLang = 'en',
  onActivateSuggestion,
  onSpeakHotspot,
  onSaveCustom,
  onClose,
  allowEdit = false,
  onRequestEdit,
}: Props) {
  const scenes = useMemo(() => [...SAMPLE_VSD_SCENES, ...customScenes], [customScenes])
  const [sceneId, setSceneId] = useState(scenes[0]?.id ?? '')
  const [active, setActive] = useState<AacVsdHotspot | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [draftLabel, setDraftLabel] = useState('Look')
  const [draftSpeak, setDraftSpeak] = useState('look')
  const [draftSuggest, setDraftSuggest] = useState(DEFAULT_SUGGEST.join(', '))
  const scene = scenes.find((s) => s.id === sceneId) ?? scenes[0]
  const isCustomPhoto = Boolean(scene?.photoDataUrl && scene.id.startsWith('vsd-photo-'))

  const suggestions = useMemo(() => {
    if (!active) return []
    return active.suggestIds
      .map((id) => buttons.find((b) => b.id === id && !b.masked && !b.folderTile))
      .filter(Boolean) as AacButton[]
  }, [active, buttons])

  const persistScene = (next: AacVsdScene) => {
    if (!allowEdit) return
    onSaveCustom(next)
    setSceneId(next.id)
  }

  const onUpload = (file: File | null) => {
    if (!allowEdit || !file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      const id = `vsd-photo-${Date.now().toString(36)}`
      const next: AacVsdScene = {
        id,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'My photo',
        emoji: '📷',
        blurb: 'Tap Edit hotspots, then tap the photo to place spots. Core slots stay put.',
        kind: 'photo',
        photoDataUrl: reader.result,
        hotspots: [],
      }
      persistScene(next)
      setActive(null)
      setEditMode(true)
    }
    reader.readAsDataURL(file)
  }

  const placeHotspot = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!allowEdit || !editMode || !scene || !isCustomPhoto) return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.min(85, Math.max(2, ((e.clientX - rect.left) / rect.width) * 100 - 8))
    const y = Math.min(85, Math.max(2, ((e.clientY - rect.top) / rect.height) * 100 - 8))
    const suggestIds = draftSuggest
      .split(/[,+\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8)
    const hs: AacVsdHotspot = {
      id: `${scene.id}-hs-${Date.now().toString(36)}`,
      x,
      y,
      w: 16,
      h: 16,
      label: draftLabel.trim() || 'Look',
      emoji: '📍',
      suggestIds: suggestIds.length ? suggestIds : DEFAULT_SUGGEST,
      speak: draftSpeak.trim() || draftLabel.trim() || 'look',
    }
    const next = { ...scene, hotspots: [...scene.hotspots, hs] }
    persistScene(next)
    setActive(hs)
  }

  const removeActive = () => {
    if (!allowEdit || !scene || !active || !isCustomPhoto) return
    const next = {
      ...scene,
      hotspots: scene.hotspots.filter((h) => h.id !== active.id),
    }
    persistScene(next)
    setActive(null)
  }

  const updateActiveMeta = () => {
    if (!allowEdit || !scene || !active || !isCustomPhoto) return
    const suggestIds = draftSuggest
      .split(/[,+\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8)
    const updated: AacVsdHotspot = {
      ...active,
      label: draftLabel.trim() || active.label,
      speak: draftSpeak.trim() || active.speak,
      suggestIds: suggestIds.length ? suggestIds : active.suggestIds,
    }
    const next = {
      ...scene,
      hotspots: scene.hotspots.map((h) => (h.id === active.id ? updated : h)),
    }
    persistScene(next)
    setActive(updated)
  }

  return (
    <div className="aac-vsd-panel" role="dialog" aria-label="Visual scene">
      <header className="aac-speech-map-head">
        <h2>Visual scene</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Hotspots suggest words under the scene. Core 4×4 slots stay put. Photos stay on this device.
      </p>
      <div className="aac-chip-row">
        {scenes.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`chip ${scene?.id === s.id ? 'is-active' : ''}`}
            onClick={() => {
              setSceneId(s.id)
              setActive(null)
              setEditMode(false)
            }}
          >
            {s.emoji} {s.title}
          </button>
        ))}
        {allowEdit ? (
          <label className="chip aac-file-btn" data-testid="vsd-upload">
            📷 Upload
            <input
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
            />
          </label>
        ) : onRequestEdit ? (
          <button
            type="button"
            className="chip"
            data-testid="vsd-request-edit"
            onClick={onRequestEdit}
          >
            Grown-up unlock to upload
          </button>
        ) : null}
      </div>

      {scene ? (
        <>
          <p className="fine-print">{scene.blurb}</p>
          {allowEdit && isCustomPhoto ? (
            <div className="aac-vsd-edit-bar">
              <button
                type="button"
                className={`chip ${editMode ? 'is-active' : ''}`}
                onClick={() => setEditMode((v) => !v)}
              >
                {editMode ? 'Done editing' : 'Edit hotspots'}
              </button>
              {editMode ? (
                <>
                  <label className="aac-vsd-field">
                    Label
                    <input
                      value={draftLabel}
                      onChange={(e) => setDraftLabel(e.target.value)}
                      maxLength={24}
                    />
                  </label>
                  <label className="aac-vsd-field">
                    Speak
                    <input
                      value={draftSpeak}
                      onChange={(e) => setDraftSpeak(e.target.value)}
                      maxLength={40}
                    />
                  </label>
                  <label className="aac-vsd-field aac-vsd-field-wide">
                    Suggest ids
                    <input
                      value={draftSuggest}
                      onChange={(e) => setDraftSuggest(e.target.value)}
                      placeholder="look, want, more"
                    />
                  </label>
                  {active ? (
                    <>
                      <button type="button" className="chip" onClick={updateActiveMeta}>
                        Update spot
                      </button>
                      <button type="button" className="chip" onClick={removeActive}>
                        Remove spot
                      </button>
                    </>
                  ) : (
                    <span className="fine-print">Tap the photo to place a hotspot.</span>
                  )}
                </>
              ) : null}
            </div>
          ) : null}
          <div
            className={`aac-vsd-scene is-${scene.kind}${editMode ? ' is-editing' : ''}${
              scene.sampleSrc && !scene.photoDataUrl ? ' has-sample' : ''
            }`}
            style={
              cssBackgroundImageUrl(scene.photoDataUrl)
                ? { backgroundImage: cssBackgroundImageUrl(scene.photoDataUrl) }
                : cssBackgroundImageUrl(scene.sampleSrc)
                  ? { backgroundImage: cssBackgroundImageUrl(scene.sampleSrc) }
                  : undefined
            }
            onClick={editMode ? placeHotspot : undefined}
            role={editMode ? 'button' : undefined}
          >
            {scene.hotspots.map((h) => (
              <button
                key={h.id}
                type="button"
                className={`aac-vsd-hotspot ${active?.id === h.id ? 'is-active' : ''}`}
                style={{
                  left: `${h.x}%`,
                  top: `${h.y}%`,
                  width: `${h.w}%`,
                  height: `${h.h}%`,
                }}
                onClick={(ev) => {
                  ev.stopPropagation()
                  setActive(h)
                  setDraftLabel(h.label)
                  setDraftSpeak(h.speak || h.label)
                  setDraftSuggest(h.suggestIds.join(', '))
                  if (!editMode) onSpeakHotspot(h.speak || h.label)
                }}
                aria-label={h.label}
              >
                <span aria-hidden="true">{h.emoji}</span>
                <em>{h.label}</em>
              </button>
            ))}
          </div>
          {active && !editMode ? (
            <div className="aac-vsd-suggest" role="list" aria-label="Suggested words">
              {suggestions.map((b) => {
                const loc = resolveAacLabel(b, boardLang)
                return (
                  <button
                    key={b.id}
                    type="button"
                    className="aac-vsd-suggest-chip"
                    role="listitem"
                    onClick={() => onActivateSuggestion(b)}
                  >
                    <span aria-hidden="true">{b.emoji}</span> {loc.label}
                  </button>
                )
              })}
              {!suggestions.length ? (
                <span className="fine-print">No matching unmasked board words.</span>
              ) : null}
            </div>
          ) : !editMode ? (
            <p className="fine-print">Tap a hotspot to hear it and see word suggestions.</p>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
