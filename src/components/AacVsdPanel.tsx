import { useMemo, useState } from 'react'
import {
  SAMPLE_VSD_SCENES,
  type AacVsdHotspot,
  type AacVsdScene,
} from '../data/aacVsd'
import type { AacButton } from '../data/aacPresets'

type Props = {
  customScenes: AacVsdScene[]
  buttons: AacButton[]
  onActivateSuggestion: (btn: AacButton) => void
  onSpeakHotspot: (text: string) => void
  onSaveCustom: (scene: AacVsdScene) => void
  onClose: () => void
}

/**
 * VSD + grid hybrid — scene hotspots suggest fringe/core words (slots never move).
 */
export function AacVsdPanel({
  customScenes,
  buttons,
  onActivateSuggestion,
  onSpeakHotspot,
  onSaveCustom,
  onClose,
}: Props) {
  const scenes = useMemo(() => [...SAMPLE_VSD_SCENES, ...customScenes], [customScenes])
  const [sceneId, setSceneId] = useState(scenes[0]?.id ?? '')
  const [active, setActive] = useState<AacVsdHotspot | null>(null)
  const scene = scenes.find((s) => s.id === sceneId) ?? scenes[0]

  const suggestions = useMemo(() => {
    if (!active) return []
    return active.suggestIds
      .map((id) => buttons.find((b) => b.id === id && !b.masked && !b.folderTile))
      .filter(Boolean) as AacButton[]
  }, [active, buttons])

  const onUpload = (file: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      const id = `vsd-photo-${Date.now().toString(36)}`
      const scene: AacVsdScene = {
        id,
        title: file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'My photo',
        emoji: '📷',
        blurb: 'Custom photo scene — add hotspots later in Admin; tap photo to speak “look”.',
        kind: 'photo',
        photoDataUrl: reader.result,
        hotspots: [
          {
            id: `${id}-look`,
            x: 30,
            y: 30,
            w: 40,
            h: 40,
            label: 'Look',
            emoji: '👀',
            suggestIds: ['look', 'want', 'more', 'help', 'i'],
            speak: 'look',
          },
        ],
      }
      onSaveCustom(scene)
      setSceneId(id)
    }
    reader.readAsDataURL(file)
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
            }}
          >
            {s.emoji} {s.title}
          </button>
        ))}
        <label className="chip aac-file-btn">
          📷 Upload
          <input
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      {scene ? (
        <>
          <p className="fine-print">{scene.blurb}</p>
          <div
            className={`aac-vsd-scene is-${scene.kind}`}
            style={
              scene.photoDataUrl
                ? { backgroundImage: `url(${scene.photoDataUrl})` }
                : undefined
            }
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
                onClick={() => {
                  setActive(h)
                  onSpeakHotspot(h.speak || h.label)
                }}
                aria-label={h.label}
              >
                <span aria-hidden="true">{h.emoji}</span>
                <em>{h.label}</em>
              </button>
            ))}
          </div>
          {active ? (
            <div className="aac-vsd-suggest" role="list" aria-label="Suggested words">
              {suggestions.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="aac-vsd-suggest-chip"
                  role="listitem"
                  onClick={() => onActivateSuggestion(b)}
                >
                  <span aria-hidden="true">{b.emoji}</span> {b.label}
                </button>
              ))}
              {!suggestions.length ? (
                <span className="fine-print">No matching unmasked board words.</span>
              ) : null}
            </div>
          ) : (
            <p className="fine-print">Tap a hotspot to hear it and see word suggestions.</p>
          )}
        </>
      ) : null}
    </div>
  )
}
