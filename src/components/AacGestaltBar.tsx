import { getUserMediaKeepingSession } from '../security/backgroundSession'
import { useRef, useState } from 'react'
import type { AacGestalt, AacProsodyMood } from '../data/aacTherapist'
import { PROSODY_MOODS } from '../data/aacTherapist'
import type { AacSensoryTheme } from '../data/aacPresets'
import { speakText } from '../audio/calmAudio'

type Props = {
  gestalts: AacGestalt[]
  prosodyMood: AacProsodyMood
  theme: AacSensoryTheme
  canEdit: boolean
  soundOn: boolean
  ttsOpts: () => { pitch: number; rate: number; volume: number; forceFullVolume?: boolean }
  onSpeakGestalt: (g: AacGestalt) => void
  onAddToStrip: (g: AacGestalt) => void
  onSaveStripAsGestalt: () => void
  onDelete: (id: string) => void
  onUpdateGestalt: (g: AacGestalt) => void
  onProsody: (mood: AacProsodyMood) => void
  onAddChunkToStrip: (label: string) => void
  /** GLP Script-to-Chunk: create linked subfolder while keeping original script */
  onScriptToChunkFolder?: (g: AacGestalt, words: string[]) => void
  stripHasWords: boolean
}

const KID_TONES: AacProsodyMood[] = ['excited', 'mad', 'whisper', 'question']

/**
 * GLP chunk/script bar — whole phrases, optional local audio, visual chunk split, tone chips.
 */
export function AacGestaltBar({
  gestalts,
  prosodyMood,
  theme,
  canEdit,
  soundOn,
  ttsOpts,
  onSpeakGestalt,
  onAddToStrip,
  onSaveStripAsGestalt,
  onDelete,
  onUpdateGestalt,
  onProsody,
  onAddChunkToStrip,
  onScriptToChunkFolder,
  stripHasWords,
}: Props) {
  const [recId, setRecId] = useState<string | null>(null)
  const media = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  const playGestalt = (g: AacGestalt) => {
    if (g.audioDataUrl) {
      try {
        const a = new Audio(g.audioDataUrl)
        a.volume = ttsOpts().volume ?? 1
        void a.play()
        return
      } catch {
        /* fall through */
      }
    }
    onSpeakGestalt(g)
  }

  const startRec = async (g: AacGestalt, withVideo = false) => {
    try {
      const stream = await getUserMediaKeepingSession(
        withVideo ? { audio: true, video: { facingMode: 'user', width: 320, height: 240 } } : { audio: true },
      )
      const mime = withVideo
        ? MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
          ? 'video/webm;codecs=vp8,opus'
          : 'video/webm'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : undefined
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
      chunks.current = []
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data)
      }
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(chunks.current, { type: withVideo ? 'video/webm' : 'audio/webm' })
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            onUpdateGestalt(
              withVideo
                ? { ...g, videoDataUrl: reader.result }
                : { ...g, audioDataUrl: reader.result },
            )
          }
        }
        reader.readAsDataURL(blob)
        setRecId(null)
      }
      media.current = rec
      rec.start()
      setRecId(withVideo ? `${g.id}:vid` : g.id)
      // Cap short clip length (hardware / storage friendly)
      window.setTimeout(() => {
        if (media.current === rec && rec.state === 'recording') stopRec()
      }, withVideo ? 8000 : 20000)
    } catch {
      setRecId(null)
    }
  }

  const stopRec = () => {
    media.current?.stop()
    media.current = null
  }

  const splitVisual = (g: AacGestalt, makeFolder = false) => {
    const words =
      g.words?.length > 1
        ? g.words
        : g.speak
            .split(/\s+/)
            .map((w) => w.trim())
            .filter(Boolean)
    if (words.length < 2) return
    onUpdateGestalt({ ...g, childChunks: words })
    if (makeFolder) onScriptToChunkFolder?.(g, words)
  }

  const kidTones = PROSODY_MOODS.filter((m) => KID_TONES.includes(m.id) || m.id === 'neutral' || m.id === 'calm' || m.id === 'frustrated')

  return (
    <div className={`aac-gestalt-bar theme-${theme}`} aria-label="Gestalt phrases">
      <div className="aac-prosody-row" role="group" aria-label="Voice feeling">
        <span className="aac-section-label">Tone</span>
        {kidTones.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`aac-prosody-chip ${prosodyMood === m.id ? 'is-active' : ''}`}
            onClick={() => {
              onProsody(m.id)
              speakText('Okay?', soundOn, ttsOpts())
            }}
            aria-pressed={prosodyMood === m.id}
            title={m.blurb}
          >
            <span aria-hidden="true">{m.emoji}</span> {m.label}
          </button>
        ))}
      </div>
      <div className="aac-gestalt-row">
        <span className="aac-section-label">Chunks</span>
        {canEdit ? (
          <button
            type="button"
            className="aac-gestalt-save"
            disabled={!stripHasWords}
            onClick={onSaveStripAsGestalt}
          >
            Save strip as chunk
          </button>
        ) : null}
        <div className="aac-gestalt-list" role="list">
          {gestalts.length === 0 ? (
            <span className="aac-sentence-placeholder">Save whole phrases here for gestalt speakers</span>
          ) : (
            gestalts.map((g) => (
              <div key={g.id} className="aac-gestalt-card" role="listitem">
                <div className="aac-gestalt-item">
                  <button
                    type="button"
                    className="aac-gestalt-speak"
                    onClick={() => playGestalt(g)}
                    aria-label={`Speak chunk: ${g.speak}`}
                  >
                    <span aria-hidden="true">{g.emoji}</span>
                    {g.label}
                    {g.audioDataUrl ? <em className="aac-boost-tag">audio</em> : null}
                  </button>
                  <button
                    type="button"
                    className="aac-gestalt-add"
                    onClick={() => onAddToStrip(g)}
                    aria-label={`Add chunk to sentence: ${g.label}`}
                    title="Add to strip"
                  >
                    +
                  </button>
                  {canEdit ? (
                    <>
                      <button
                        type="button"
                        className="aac-gestalt-add"
                        onClick={() =>
                          recId === g.id || recId === `${g.id}:vid`
                            ? stopRec()
                            : void startRec(g, false)
                        }
                        title="Record audio for this chunk (stored on device)"
                      >
                        {recId === g.id ? '■' : '🎙'}
                      </button>
                      <button
                        type="button"
                        className="aac-gestalt-add"
                        onClick={() =>
                          recId === `${g.id}:vid` || recId === g.id
                            ? stopRec()
                            : void startRec(g, true)
                        }
                        title="Optional short video (local only; may be unsupported)"
                      >
                        {recId === `${g.id}:vid` ? '■' : '🎬'}
                      </button>
                      <button
                        type="button"
                        className="aac-gestalt-add"
                        onClick={() => splitVisual(g, false)}
                        title="Show smaller visual chunks (keeps original)"
                      >
                        ✂
                      </button>
                      <button
                        type="button"
                        className="aac-gestalt-add"
                        onClick={() => splitVisual(g, true)}
                        title="Script-to-Chunk: linked subfolder (keeps original script)"
                      >
                        📁
                      </button>
                      <button
                        type="button"
                        className="aac-gestalt-del"
                        onClick={() => onDelete(g.id)}
                        aria-label={`Delete chunk ${g.label}`}
                      >
                        ×
                      </button>
                    </>
                  ) : null}
                </div>
                {g.childChunks?.length ? (
                  <div className="aac-gestalt-children" aria-label="Smaller chunks">
                    {g.childChunks.map((c) => (
                      <button
                        key={`${g.id}-${c}`}
                        type="button"
                        className="aac-gestalt-child"
                        onClick={() => onAddChunkToStrip(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                ) : null}
                {g.videoDataUrl ? (
                  <video className="aac-gestalt-video" src={g.videoDataUrl} controls playsInline muted />
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
      <p className="aac-context-note">
        Tone uses on-device Web Speech (or your recorded clip). Soft Steps does not upload audio/video.
        ✂ breaks a gestalt into smaller visuals without deleting the original script.
      </p>
    </div>
  )
}
