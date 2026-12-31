import { expectSystemDialog } from '../security/backgroundSession'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AAC_PLACES,
  buildContextSuggestions,
  matchFavoritePlace,
  timeBucketFor,
  type AacFavoritePlace,
  type AacPlaceId,
  type AacTimeBucket,
  type FringeWordRef,
  type RankedContextSuggestion,
  uidTherapist,
} from '../data/aacTherapist'
import type { AacSensoryTheme } from '../data/aacPresets'
import type { AacBoardLang } from '../data/aacI18n'
import {
  favoritePlacesWithDeviceCoords,
  saveFavoritePlaceCoords,
  stripFavoritePlaceCoords,
} from '../data/aacFavoritePlaceCoords'
import {
  geolocationAvailable,
  getPlaceDetection,
  haversineMeters,
  placeDetectionStatusMessage,
  type SoftStepsCoords,
} from '../native/geolocation'
import {
  confirmOnDeviceSpeechAvailable,
  createOnDeviceSpeechRecognition,
  ON_DEVICE_SPEECH_UNAVAILABLE_COPY,
  supportsOnDeviceSpeechRecognition,
  type SoftStepsSpeechRecog,
} from '../native/speechRecognition'
import { mulberryUrl } from '../data/mulberrySymbols'

type Props = {
  activePlace: AacPlaceId | null
  placeManualLock: boolean
  partnerUtterance: string
  theme: AacSensoryTheme
  /** Partner mic ASR language tracks the Talk board EN/ES toggle */
  boardLang?: AacBoardLang
  gpsEnabled: boolean
  favoritePlaces: AacFavoritePlace[]
  fringeWords: FringeWordRef[]
  canEditGrownUp: boolean
  onSelectPlace: (id: AacPlaceId | null, manual: boolean) => void
  onPartnerUtterance: (text: string) => void
  onPickSuggestion: (s: RankedContextSuggestion) => void
  onRequestEnableGps: () => void
  onDisableGps: () => void
  onSaveFavoritePlaces: (places: AacFavoritePlace[]) => void
}

/**
 * Environment-aware fringe suggestions. Core motor-planning grid never moves.
 * Live GPS fixes stay in memory only; persisted place context is a label/id.
 * Precise coords for matching live in a device-local store — never settings/backups.
 */
export function AacContextBar({
  activePlace,
  placeManualLock,
  partnerUtterance,
  theme,
  boardLang = 'en',
  gpsEnabled,
  favoritePlaces,
  fringeWords,
  canEditGrownUp,
  onSelectPlace,
  onPartnerUtterance,
  onPickSuggestion,
  onRequestEnableGps,
  onDisableGps,
  onSaveFavoritePlaces,
}: Props) {
  const [now, setNow] = useState(() => new Date())
  const [bucketId, setBucketId] = useState<AacTimeBucket>(() => timeBucketFor().id)
  /** Ephemeral fix for “save here” — never written to prefs as raw coords. */
  const [coords, setCoords] = useState<SoftStepsCoords | null>(null)
  const [gpsStatus, setGpsStatus] = useState('')
  const [gpsPlaceLabel, setGpsPlaceLabel] = useState<string | null>(null)
  const [listening, setListening] = useState(false)
  const [onDeviceMic, setOnDeviceMic] = useState(() => supportsOnDeviceSpeechRecognition())
  const recogLang = boardLang === 'es' ? 'es-ES' : 'en-US'

  useEffect(() => {
    let cancelled = false
    void confirmOnDeviceSpeechAvailable(recogLang).then((ok) => {
      if (!cancelled) setOnDeviceMic(ok)
    })
    return () => {
      cancelled = true
    }
  }, [recogLang])
  /** Start collapsed so Talk stays calm until an adult expands Context. */
  const [collapsed, setCollapsed] = useState(true)
  const recogRef = useRef<SoftStepsSpeechRecog | null>(null)

  // Refresh clock / time bucket every minute
  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setNow(d)
      setBucketId(timeBucketFor(d).id)
    }
    tick()
    const id = window.setInterval(tick, 30_000)
    return () => window.clearInterval(id)
  }, [])

  // GPS watch when enabled — on-device only; never blocks Talk
  useEffect(() => {
    if (!gpsEnabled) {
      setCoords(null)
      setGpsPlaceLabel(null)
      setGpsStatus('')
      return
    }
    let cancelled = false
    const poll = async () => {
      setGpsStatus('Locating on this device…')
      const result = await getPlaceDetection()
      if (cancelled) return
      if (!result.ok) {
        setGpsStatus(placeDetectionStatusMessage(result.reason))
        setCoords(null)
        setGpsPlaceLabel(null)
        return
      }
      const pos = result.coords
      setCoords(pos)
      const enriched = favoritePlacesWithDeviceCoords(favoritePlaces)
      const hit = matchFavoritePlace(pos.latitude, pos.longitude, enriched, haversineMeters)
      if (hit) {
        setGpsPlaceLabel(hit.label)
        setGpsStatus(`Near ${hit.label} — on-device match only, never uploaded.`)
        if (!placeManualLock) onSelectPlace(hit.placeId, false)
      } else {
        setGpsPlaceLabel(null)
        setGpsStatus(
          'GPS on — no saved favorite nearby yet. Save a place when you are at Home/School.',
        )
      }
    }
    void poll()
    const id = window.setInterval(() => void poll(), 90_000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- place callback stable enough via prefs
  }, [gpsEnabled, favoritePlaces, placeManualLock])

  const { bucket, suggestions } = useMemo(
    () =>
      buildContextSuggestions({
        placeId: activePlace,
        partnerUtterance,
        fringe: fringeWords,
        now,
        // Place packs are rich (zoo animals, meal foods…) — show more when a place is active
        limit: activePlace ? 20 : 12,
      }),
    [activePlace, partnerUtterance, fringeWords, now],
  )

  // Keep bucket chip in sync if clock crossed a boundary
  useEffect(() => {
    if (bucket.id !== bucketId) setBucketId(bucket.id)
  }, [bucket.id, bucketId])

  const stopMic = () => {
    try {
      recogRef.current?.stop()
    } catch {
      /* ignore */
    }
    setListening(false)
  }

  const startMic = () => {
    void (async () => {
      if (!onDeviceMic) {
        setGpsStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
        return
      }
      const recog = createOnDeviceSpeechRecognition()
      if (!recog) {
        setGpsStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
        return
      }
      if (!(await confirmOnDeviceSpeechAvailable(recogLang))) {
        setOnDeviceMic(false)
        setGpsStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
        return
      }
      recogRef.current = recog
      recog.lang = recogLang
      recog.continuous = false
      recog.interimResults = false
      recog.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? ''
        if (transcript.trim()) onPartnerUtterance(transcript.trim())
      }
      recog.onerror = (ev) => {
        setListening(false)
        if (ev.error === 'not-allowed') {
          setGpsStatus('Mic permission denied.')
        } else if (ev.error) {
          // On-device-only: treat engine failures as unavailable — never retry without processLocally.
          setGpsStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
        }
      }
      recog.onend = () => setListening(false)
      try {
        expectSystemDialog()
        recog.start()
        setListening(true)
      } catch {
        setListening(false)
        setGpsStatus(ON_DEVICE_SPEECH_UNAVAILABLE_COPY)
      }
    })()
  }

  const saveHereAsFavorite = async (placeId: AacPlaceId) => {
    let pos = coords
    if (!pos) {
      const result = await getPlaceDetection()
      pos = result.ok ? result.coords : null
      if (!result.ok) {
        setGpsStatus(placeDetectionStatusMessage(result.reason))
        return
      }
    }
    if (!pos) {
      setGpsStatus('Need a location fix to save this favorite place.')
      return
    }
    const meta = AAC_PLACES.find((p) => p.id === placeId)
    const entry: AacFavoritePlace = {
      id: uidTherapist('fav'),
      placeId,
      label: meta?.label ?? placeId,
      radiusM: 150,
    }
    saveFavoritePlaceCoords(entry.id, { lat: pos.latitude, lng: pos.longitude })
    const next = stripFavoritePlaceCoords([
      entry,
      ...favoritePlaces.filter((f) => f.placeId !== placeId),
    ]).slice(0, 12)
    onSaveFavoritePlaces(next)
    setGpsPlaceLabel(entry.label)
    setGpsStatus(
      `Saved “${entry.label}” at this spot (label in settings; precise coords stay on this device only — never in backups).`,
    )
    onSelectPlace(placeId, false)
  }

  if (collapsed) {
    return (
      <div className={`aac-context-bar is-collapsed theme-${theme}`}>
        <button type="button" className="aac-context-show" onClick={() => setCollapsed(false)}>
          Show Context · {bucket.emoji} {bucket.label}
          {activePlace ? ` · ${AAC_PLACES.find((p) => p.id === activePlace)?.label}` : ''}
          {suggestions[0] ? ` · ${suggestions[0].label}` : ''}
        </button>
      </div>
    )
  }

  return (
    <div className={`aac-context-bar theme-${theme}`} aria-label="Context vocabulary">
      <div className="aac-context-status" role="status">
        <strong>
          {bucket.emoji} {bucket.label}
        </strong>
        <span className="fine-print">
          {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · device clock
        </span>
        {gpsPlaceLabel ? (
          <span className="aac-context-gps-pill" data-testid="aac-context-gps-place">
            📍 {gpsPlaceLabel}
          </span>
        ) : null}
        <button type="button" className="aac-context-hide" onClick={() => setCollapsed(true)}>
          Hide
        </button>
      </div>

      <div className="aac-context-places" role="list" aria-label="Place">
        {AAC_PLACES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="listitem"
            className={`aac-context-chip ${activePlace === p.id ? 'is-active' : ''}`}
            onClick={() =>
              onSelectPlace(activePlace === p.id && placeManualLock ? null : p.id, true)
            }
            aria-pressed={activePlace === p.id}
          >
            <span aria-hidden="true">{p.emoji}</span> {p.label}
          </button>
        ))}
      </div>

      <div className="aac-context-partner-row">
        <label className="aac-context-partner">
          <span>Partner said</span>
          <input
            type="text"
            value={partnerUtterance}
            maxLength={120}
            placeholder="Type or dictate what the partner just said"
            onChange={(e) => onPartnerUtterance(e.target.value)}
          />
        </label>
        {onDeviceMic ? (
          <button
            type="button"
            className={`btn btn-secondary aac-context-mic ${listening ? 'is-listening' : ''}`}
            onClick={() => (listening ? stopMic() : startMic())}
            aria-pressed={listening}
            title="On-device speech only — Soft Steps disables Mic when cloud ASR would be required"
            data-testid="aac-context-mic"
          >
            {listening ? 'Stop' : 'Mic'}
          </button>
        ) : (
          <span className="fine-print" data-testid="aac-context-mic-unavailable" role="status">
            Mic off — on-device speech unavailable (no cloud speech).
          </span>
        )}
        {partnerUtterance ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => onPartnerUtterance('')}
            aria-label="Clear partner utterance"
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className="aac-context-suggestions" role="list" aria-label="Suggested fringe words">
        {suggestions.length === 0 ? (
          <span className="aac-sentence-placeholder">No suggestions yet</span>
        ) : (
          suggestions.map((s) => {
            const boosted = s.reasons.some((r) => r.startsWith('partner'))
            const fromPlace = s.reasons.some((r) => r.startsWith('place:'))
            const src = s.mulberryFile ? mulberryUrl(s.mulberryFile) : undefined
            return (
              <button
                key={s.id}
                type="button"
                role="listitem"
                className={`aac-context-suggest ${boosted ? 'is-boosted' : ''} ${fromPlace ? 'is-place-pack' : ''}`}
                onClick={() => onPickSuggestion(s)}
                aria-label={s.speak}
                title={s.reasons.join(', ')}
              >
                {src ? (
                  <img className="aac-context-symbol" src={src} alt="" />
                ) : (
                  <span aria-hidden="true">{s.emoji}</span>
                )}
                {s.label}
                {boosted ? <em className="aac-boost-tag">partner</em> : null}
              </button>
            )
          })
        )}
      </div>

      <div className="aac-context-gps-row" data-testid="aac-context-gps-row">
        {gpsEnabled ? (
          <>
            <span className="fine-print" data-testid="aac-context-gps-status">
              {gpsStatus || 'GPS on — on-device only, never uploaded.'}
            </span>
            {canEditGrownUp && activePlace ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => void saveHereAsFavorite(activePlace)}
              >
                Save here as {AAC_PLACES.find((p) => p.id === activePlace)?.label}
              </button>
            ) : null}
            {canEditGrownUp ? (
              <button type="button" className="btn btn-ghost" onClick={onDisableGps}>
                Turn GPS off
              </button>
            ) : null}
          </>
        ) : (
          <>
            <span className="fine-print" data-testid="aac-context-gps-status">
              GPS place detection is off (default). Grown-ups can enable approximate location for
              matching saved places; Soft Steps never uploads location and does not ask at launch.
              Precise coordinates stay on this device for matching and are excluded from backups.
              {!geolocationAvailable() ? ' This browser has no geolocation.' : ''}
            </span>
            {canEditGrownUp ? (
              <button
                type="button"
                className="btn btn-secondary"
                data-testid="aac-context-enable-gps"
                onClick={onRequestEnableGps}
              >
                Enable GPS (Grown-ups)
              </button>
            ) : null}
          </>
        )}
        {favoritePlaces.length > 0 ? (
          <span className="fine-print">
            Saved places: {favoritePlaces.map((f) => f.label).join(', ')}
          </span>
        ) : null}
      </div>

      <p className="aac-context-note">
        Suggestions appear only in this bar — Core Words slots never move. Partner matches boost
        fringe vocabulary from what was just said. Partner Mic runs only with on-device speech
        recognition; Soft Steps never falls back to cloud ASR.
      </p>
    </div>
  )
}
