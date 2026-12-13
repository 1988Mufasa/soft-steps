import { PLACE_FRINGE_PACKS, TIME_FRINGE_PACKS } from './aacContextPacks'
/**
 * Therapist / SLP features for Soft Steps as an AAC device.
 * Context suggestions, GLP gestalts, prosody, partner routines, regulation,
 * speech maps, and access stubs. Core motor-planning slots stay fixed.
 */

export type AacPlaceId =
  | 'home'
  | 'school'
  | 'park'
  | 'zoo'
  | 'meal'
  | 'play'
  | 'bedtime'
  | 'community'

export type AacProsodyMood = 'neutral' | 'excited' | 'calm' | 'frustrated' | 'mad' | 'whisper' | 'question'

export type AacPartnerRoutineId = 'dinner' | 'playtime' | 'bedtime' | 'custom'

export type AacContextSuggestion = {
  id: string
  label: string
  speak: string
  emoji: string
  /** Optional link into an existing fringe button id when present */
  buttonId?: string
  /** Built-in Mulberry SVG filename when available */
  mulberryFile?: string
}

export type AacGestalt = {
  id: string
  label: string
  /** Spoken as one unit (gestalt language) */
  speak: string
  emoji: string
  /** Optional word labels for trim/mix UI */
  words: string[]
  savedAt: number
  /** Local recorded audio (data URL) — played instead of TTS when set */
  audioDataUrl?: string
  /** Optional short local video clip (data URL) */
  videoDataUrl?: string
  /** Visual mitigation: smaller chunk labels derived from the gestalt (original kept) */
  childChunks?: string[]
}

export type AacSpeechMapEntry = {
  id: string
  /** Kid / partner approximation heard or typed */
  hear: string
  /** Clear target phrase spoken by Soft Steps */
  say: string
  emoji: string
  /** Optional board button id to glow */
  buttonId?: string
}

export const AAC_PLACES: {
  id: AacPlaceId
  label: string
  emoji: string
  suggestions: AacContextSuggestion[]
}[] = [
  {
    id: 'home',
    label: 'Home',
    emoji: '🏠',
    suggestions: [
      { id: 'home-mom', label: 'Mom', speak: 'Mom', emoji: '👩', buttonId: 'mom' },
      { id: 'home-dad', label: 'Dad', speak: 'Dad', emoji: '👨', buttonId: 'dad' },
      { id: 'home-tv', label: 'TV', speak: 'TV', emoji: '📺' },
      { id: 'home-bed', label: 'Bed', speak: 'bed', emoji: '🛏️' },
      { id: 'home-outside', label: 'Outside', speak: 'outside', emoji: '🌳' },
    ],
  },
  {
    id: 'school',
    label: 'School',
    emoji: '🏫',
    suggestions: [
      { id: 'sch-teacher', label: 'Teacher', speak: 'teacher', emoji: '👩‍🏫', buttonId: 'teacher' },
      { id: 'sch-friend', label: 'Friend', speak: 'friend', emoji: '🙂', buttonId: 'friend' },
      { id: 'sch-work', label: 'Work', speak: 'work', emoji: '📗' },
      { id: 'sch-recess', label: 'Recess', speak: 'recess', emoji: '⛹️' },
      { id: 'sch-line', label: 'Line up', speak: 'line up', emoji: '🧍' },
    ],
  },
  {
    id: 'park',
    label: 'Park',
    emoji: '🏞️',
    suggestions: [
      { id: 'park-swing', label: 'Swing', speak: 'swing', emoji: '🪑' },
      { id: 'park-slide', label: 'Slide', speak: 'slide', emoji: '🛝' },
      { id: 'park-run', label: 'Run', speak: 'run', emoji: '🏃' },
      { id: 'park-ball', label: 'Ball', speak: 'ball', emoji: '⚽' },
    ],
  },
  {
    id: 'zoo',
    label: 'Zoo',
    emoji: '🦁',
    suggestions: [
      { id: 'zoo-lion', label: 'Lion', speak: 'lion', emoji: '🦁' },
      { id: 'zoo-monkey', label: 'Monkey', speak: 'monkey', emoji: '🐵' },
      { id: 'zoo-look', label: 'Look', speak: 'look', emoji: '👀', buttonId: 'look' },
      { id: 'zoo-big', label: 'Big', speak: 'big', emoji: '🐘' },
    ],
  },
  {
    id: 'meal',
    label: 'Meal',
    emoji: '🍽️',
    suggestions: [
      { id: 'meal-water', label: 'Water', speak: 'water', emoji: '💧', buttonId: 'water' },
      { id: 'meal-snack', label: 'Snack', speak: 'snack', emoji: '🍪', buttonId: 'snack' },
      { id: 'meal-more', label: 'More', speak: 'more', emoji: '➕', buttonId: 'more' },
      { id: 'meal-done', label: 'All done', speak: 'all done', emoji: '✅', buttonId: 'alldone' },
      { id: 'meal-apple', label: 'Apple', speak: 'apple', emoji: '🍎', buttonId: 'apple' },
    ],
  },
  {
    id: 'play',
    label: 'Play',
    emoji: '🧸',
    suggestions: [
      { id: 'play-toy', label: 'Toy', speak: 'toy', emoji: '🧸' },
      { id: 'play-blocks', label: 'Blocks', speak: 'blocks', emoji: '🧱' },
      { id: 'play-music', label: 'Music', speak: 'music', emoji: '🎵' },
      { id: 'play-again', label: 'Again', speak: 'again', emoji: '🔁' },
    ],
  },
  {
    id: 'bedtime',
    label: 'Bedtime',
    emoji: '🌙',
    suggestions: [
      { id: 'bed-sleep', label: 'Sleep', speak: 'sleep', emoji: '😴' },
      { id: 'bed-book', label: 'Book', speak: 'book', emoji: '📖' },
      { id: 'bed-hug', label: 'Hug', speak: 'hug', emoji: '🤗' },
      { id: 'bed-light', label: 'Light off', speak: 'lights off', emoji: '💡' },
    ],
  },
  {
    id: 'community',
    label: 'Out',
    emoji: '🏪',
    suggestions: [
      { id: 'out-store', label: 'Store', speak: 'store', emoji: '🛒' },
      { id: 'out-car', label: 'Car', speak: 'car', emoji: '🚗' },
      { id: 'out-wait', label: 'Wait', speak: 'wait', emoji: '⏳', buttonId: 'wait' },
      { id: 'out-bathroom', label: 'Bathroom', speak: 'bathroom', emoji: '🚻', buttonId: 'bathroom' },
    ],
  },
]

export type AacTimeBucket = 'morning' | 'meal' | 'afternoon' | 'evening' | 'night'

export const TIME_BUCKETS: {
  id: AacTimeBucket
  label: string
  emoji: string
  /** Inclusive start hour, exclusive end (wraps for night) */
  startHour: number
  endHour: number
  suggestions: AacContextSuggestion[]
  /** Soft place auto-hint when no GPS/manual place */
  placeHint?: AacPlaceId
}[] = [
  {
    id: 'morning',
    label: 'Morning',
    emoji: '🌅',
    startHour: 5,
    endHour: 11,
    placeHint: 'home',
    suggestions: [
      { id: 'tod-breakfast', label: 'Breakfast', speak: 'breakfast', emoji: '🥣' },
      { id: 'tod-morning', label: 'Good morning', speak: 'Good morning', emoji: '🌅' },
      { id: 'tod-ready', label: 'Ready', speak: 'I am ready', emoji: '✅' },
      { id: 'tod-shoes', label: 'Shoes', speak: 'shoes', emoji: '👟' },
    ],
  },
  {
    id: 'meal',
    label: 'Meal time',
    emoji: '🍽️',
    startHour: 11,
    endHour: 14,
    placeHint: 'meal',
    suggestions: [
      { id: 'tod-lunch', label: 'Lunch', speak: 'lunch', emoji: '🥪' },
      { id: 'tod-hungry', label: 'Hungry', speak: 'I am hungry', emoji: '😋', buttonId: 'hungry' },
      { id: 'tod-drink', label: 'Drink', speak: 'drink', emoji: '🥛', buttonId: 'drink' },
      { id: 'tod-more-food', label: 'More', speak: 'more', emoji: '➕', buttonId: 'more' },
    ],
  },
  {
    id: 'afternoon',
    label: 'Afternoon',
    emoji: '☀️',
    startHour: 14,
    endHour: 17,
    placeHint: 'play',
    suggestions: [
      { id: 'tod-snack', label: 'Snack', speak: 'snack', emoji: '🍪', buttonId: 'snack' },
      { id: 'tod-play', label: 'Play', speak: 'play', emoji: '🧩', buttonId: 'play' },
      { id: 'tod-outside', label: 'Outside', speak: 'outside', emoji: '🌳' },
      { id: 'tod-friend', label: 'Friend', speak: 'friend', emoji: '🙂', buttonId: 'friend' },
    ],
  },
  {
    id: 'evening',
    label: 'Evening',
    emoji: '🌇',
    startHour: 17,
    endHour: 21,
    placeHint: 'meal',
    suggestions: [
      { id: 'tod-dinner', label: 'Dinner', speak: 'dinner', emoji: '🍽️' },
      { id: 'tod-bath', label: 'Bath', speak: 'bath', emoji: '🛁' },
      { id: 'tod-tv', label: 'TV', speak: 'TV', emoji: '📺' },
      { id: 'tod-family', label: 'Family', speak: 'family', emoji: '👨‍👩‍👧' },
    ],
  },
  {
    id: 'night',
    label: 'Night',
    emoji: '🌙',
    startHour: 21,
    endHour: 5,
    placeHint: 'bedtime',
    suggestions: [
      { id: 'tod-sleep', label: 'Sleep', speak: 'sleep', emoji: '😴' },
      { id: 'tod-book', label: 'Book', speak: 'book', emoji: '📖' },
      { id: 'tod-quiet', label: 'Quiet', speak: 'I need quiet', emoji: '🤫' },
      { id: 'tod-hug', label: 'Hug', speak: 'hug', emoji: '🤗' },
    ],
  },
]



// Built-in packs override thin defaults so place chips always have rich fringe out of the box.
for (const place of AAC_PLACES) {
  const pack = PLACE_FRINGE_PACKS[place.id]
  if (pack?.length) place.suggestions = pack
}
for (const bucket of TIME_BUCKETS) {
  const pack = TIME_FRINGE_PACKS[bucket.id]
  if (pack?.length) bucket.suggestions = pack
}

export function timeBucketFor(now = new Date()): (typeof TIME_BUCKETS)[number] {
  const h = now.getHours()
  for (const b of TIME_BUCKETS) {
    if (b.startHour < b.endHour) {
      if (h >= b.startHour && h < b.endHour) return b
    } else if (h >= b.startHour || h < b.endHour) {
      return b
    }
  }
  return TIME_BUCKETS[0]
}

/** @deprecated use timeBucketFor — kept for callers */
export function timeOfDaySuggestions(now = new Date()): AacContextSuggestion[] {
  return timeBucketFor(now).suggestions
}

export type AacFavoritePlace = {
  id: string
  placeId: AacPlaceId
  label: string
  /**
   * Precise coordinates are optional and must not live in settings/backups.
   * Runtime GPS matching loads them from the device-local coords store.
   */
  lat?: number
  lng?: number
  /** Meters — default 120 */
  radiusM: number
}

export type RankedContextSuggestion = AacContextSuggestion & {
  score: number
  reasons: string[]
}

export type FringeWordRef = {
  id: string
  label: string
  speak?: string
  emoji?: string
  categoryId?: string
}

const PARTNER_STOPWORDS = new Set([
  'a', 'an', 'the', 'to', 'do', 'you', 'want', 'and', 'or', 'at', 'in', 'on', 'is', 'it',
  'for', 'of', 'we', 'can', 'please', 'said', 'say', 'just', 'that', 'this', 'with', 'your',
])

function normalizeTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2 && !PARTNER_STOPWORDS.has(t))
}

/** Score fringe vocabulary against a partner utterance (local string match only). */
export function scoreFringeAgainstPartner(
  utterance: string,
  fringe: FringeWordRef[],
): RankedContextSuggestion[] {
  const tokens = normalizeTokens(utterance)
  if (!tokens.length) return []
  const out: RankedContextSuggestion[] = []
  for (const f of fringe) {
    const label = (f.label || '').toLowerCase()
    const speak = (f.speak || '').toLowerCase()
    let score = 0
    const reasons: string[] = []
    for (const t of tokens) {
      if (label === t || speak === t) {
        score += 8
        reasons.push(`partner:${t}`)
      } else if (label.includes(t) || speak.includes(t) || t.includes(label)) {
        score += 4
        reasons.push(`partner:~${t}`)
      }
    }
    if (score > 0) {
      out.push({
        id: `fringe-${f.id}`,
        label: f.label,
        speak: f.speak || f.label,
        emoji: f.emoji || '💬',
        buttonId: f.id,
        score,
        reasons,
      })
    }
  }
  return out.sort((a, b) => b.score - a.score)
}

export function matchFavoritePlace(
  lat: number,
  lng: number,
  favorites: AacFavoritePlace[],
  haversine: (aLat: number, aLng: number, bLat: number, bLng: number) => number,
): AacFavoritePlace | null {
  let best: { place: AacFavoritePlace; d: number } | null = null
  for (const f of favorites) {
    if (typeof f.lat !== 'number' || typeof f.lng !== 'number') continue
    const d = haversine(lat, lng, f.lat, f.lng)
    const radius = f.radiusM > 0 ? f.radiusM : 120
    if (d <= radius && (!best || d < best.d)) best = { place: f, d }
  }
  return best?.place ?? null
}

export function buildContextSuggestions(opts: {
  placeId: AacPlaceId | null
  partnerUtterance: string
  fringe: FringeWordRef[]
  now?: Date
  limit?: number
}): { bucket: (typeof TIME_BUCKETS)[number]; suggestions: RankedContextSuggestion[] } {
  const bucket = timeBucketFor(opts.now)
  const limit = opts.limit ?? (opts.placeId ? 18 : 12)
  const byId = new Map<string, RankedContextSuggestion>()

  const add = (sug: AacContextSuggestion, score: number, reason: string) => {
    const key = sug.buttonId || sug.id
    const prev = byId.get(key)
    if (prev) {
      prev.score += score
      if (!prev.reasons.includes(reason)) prev.reasons.push(reason)
      if (!prev.mulberryFile && sug.mulberryFile) prev.mulberryFile = sug.mulberryFile
      return
    }
    byId.set(key, { ...sug, score, reasons: [reason] })
  }

  // Time pack always contributes
  for (const item of TIME_FRINGE_PACKS[bucket.id] ?? bucket.suggestions) {
    add(item, opts.placeId ? 2 : 4, `time:${bucket.id}`)
  }

  // Place pack — primary source when a place is active (no custom programming required)
  if (opts.placeId) {
    const pack = PLACE_FRINGE_PACKS[opts.placeId] ?? AAC_PLACES.find((p) => p.id === opts.placeId)?.suggestions ?? []
    for (const item of pack) add(item, 10, `place:${opts.placeId}`)
  } else if (bucket.placeHint) {
    const pack = PLACE_FRINGE_PACKS[bucket.placeHint] ?? []
    for (const item of pack.slice(0, 6)) add(item, 3, `time-hint:${bucket.placeHint}`)
  }

  for (const hit of scoreFringeAgainstPartner(opts.partnerUtterance, opts.fringe)) {
    add(hit, hit.score, hit.reasons[0] ?? 'partner')
  }

  const suggestions = [...byId.values()].sort((a, b) => b.score - a.score).slice(0, limit)
  return { bucket, suggestions }
}

export const PROSODY_MOODS: {
  id: AacProsodyMood
  label: string
  emoji: string
  /** Multipliers applied on top of board speechPitch / speechRate */
  pitchMul: number
  rateMul: number
  volume: number
  blurb: string
}[] = [
  { id: 'neutral', label: 'Neutral', emoji: '😐', pitchMul: 1, rateMul: 1, volume: 1, blurb: 'Default voice' },
  { id: 'excited', label: 'Excited', emoji: '🤩', pitchMul: 1.18, rateMul: 1.12, volume: 1, blurb: 'Higher & faster' },
  { id: 'calm', label: 'Calm', emoji: '😌', pitchMul: 0.92, rateMul: 0.82, volume: 0.85, blurb: 'Softer & slower' },
  {
    id: 'frustrated',
    label: 'Frustrated',
    emoji: '😣',
    pitchMul: 0.85,
    rateMul: 0.95,
    volume: 1,
    blurb: 'Lower pitch',
  },
  {
    id: 'mad',
    label: 'Mad',
    emoji: '😠',
    pitchMul: 0.78,
    rateMul: 1.05,
    volume: 1,
    blurb: 'Firm / lower',
  },
  {
    id: 'whisper',
    label: 'Whisper',
    emoji: '🤫',
    pitchMul: 1.05,
    rateMul: 0.88,
    volume: 0.35,
    blurb: 'Quiet volume',
  },
  {
    id: 'question',
    label: 'Question',
    emoji: '❓',
    pitchMul: 1.22,
    rateMul: 0.95,
    volume: 1,
    blurb: 'Rising pitch',
  },
]

export function prosodyOverrides(
  mood: AacProsodyMood,
  basePitch: number,
  baseRate: number,
): { pitch: number; rate: number; volume: number } {
  const m = PROSODY_MOODS.find((x) => x.id === mood) ?? PROSODY_MOODS[0]
  return {
    pitch: Math.min(1.8, Math.max(0.5, basePitch * m.pitchMul)),
    rate: Math.min(1.4, Math.max(0.5, baseRate * m.rateMul)),
    volume: m.volume,
  }
}

export const REGULATION_BUTTONS: AacContextSuggestion[] = [
  { id: 'reg-loud', label: 'Too loud', speak: 'It is too loud', emoji: '🔊' },
  { id: 'reg-break', label: 'Need a break', speak: 'I need a break', emoji: '⏸️' },
  { id: 'reg-help', label: 'Help', speak: 'Help', emoji: '🆘', buttonId: 'help' },
  { id: 'reg-dont-touch', label: "Don't touch", speak: "Don't touch", emoji: '🙅' },
  { id: 'reg-done', label: 'All done', speak: 'All done', emoji: '✅', buttonId: 'alldone' },
  { id: 'reg-stop', label: 'Stop', speak: 'Stop', emoji: '🛑', buttonId: 'stop' },
  {
    id: 'reg-dont-want',
    label: "I don't want to",
    speak: "I don't want to",
    emoji: '🙅‍♂️',
  },
  {
    id: 'reg-leave-alone',
    label: 'Leave me alone',
    speak: 'Leave me alone',
    emoji: '🚪',
  },
  {
    id: 'reg-need-space',
    label: 'I need space',
    speak: 'I need space',
    emoji: '↔️',
  },
  {
    id: 'reg-bathroom',
    label: 'Bathroom',
    speak: 'Bathroom',
    emoji: '🚻',
    buttonId: 'bathroom',
  },
]

/**
 * Always-visible Talk strip — boundary / self-advocacy phrases for immediate access.
 * Core 4×4 never moves; strip sits above the board body.
 */
export const ADVOCACY_STRIP: AacContextSuggestion[] = [
  {
    id: 'adv-dont-want',
    label: "I don't want to",
    speak: "I don't want to",
    emoji: '🙅',
  },
  {
    id: 'adv-leave',
    label: 'Leave me alone',
    speak: 'Leave me alone',
    emoji: '🚪',
  },
  {
    id: 'adv-space',
    label: 'I need space',
    speak: 'I need space',
    emoji: '↔️',
  },
  {
    id: 'adv-bathroom',
    label: 'Bathroom',
    speak: 'Bathroom',
    emoji: '🚻',
    buttonId: 'bathroom',
  },
  {
    id: 'adv-break',
    label: 'Need a break',
    speak: 'I need a break',
    emoji: '⏸️',
  },
  {
    id: 'adv-stop',
    label: 'Stop',
    speak: 'Stop',
    emoji: '🛑',
    buttonId: 'stop',
  },
]

export const PARTNER_ROUTINES: {
  id: AacPartnerRoutineId
  label: string
  emoji: string
  prompt: string
  /** Core / fringe button ids to highlight in order */
  path: string[]
}[] = [
  {
    id: 'dinner',
    label: 'Dinner',
    emoji: '🍽️',
    prompt: 'Model: I + want + (food). Wait, then reinforce.',
    path: ['i', 'want', 'eat', 'more'],
  },
  {
    id: 'playtime',
    label: 'Playtime',
    emoji: '🧸',
    prompt: 'Model: I + want + play. Pause for the child’s turn.',
    path: ['i', 'want', 'play', 'more'],
  },
  {
    id: 'bedtime',
    label: 'Bedtime',
    emoji: '🌙',
    prompt: 'Model: help / all done / stop — keep it calm and slow.',
    path: ['help', 'alldone', 'stop', 'more'],
  },
  {
    id: 'custom',
    label: 'Custom path',
    emoji: '⭐',
    prompt: 'Uses the partner path set in Edit (Grown-ups).',
    path: [],
  },
]

export const DEFAULT_SPEECH_MAP: AacSpeechMapEntry[] = [
  { id: 'sm-wa', hear: 'wa', say: 'I want', emoji: '🙌', buttonId: 'want' },
  { id: 'sm-hep', hear: 'hep', say: 'Help', emoji: '🆘', buttonId: 'help' },
  { id: 'sm-mo', hear: 'mo', say: 'More', emoji: '➕', buttonId: 'more' },
  { id: 'sm-no', hear: 'nn', say: 'No', emoji: '✖️', buttonId: 'no' },
]

export function matchSpeechMap(
  heard: string,
  map: AacSpeechMapEntry[],
): AacSpeechMapEntry | null {
  const n = heard.trim().toLowerCase().replace(/[^a-z0-9\s']/g, ' ').replace(/\s+/g, ' ')
  if (!n) return null
  const exact = map.find((e) => e.hear.trim().toLowerCase() === n)
  if (exact) return exact
  const starts = map.find((e) => n.startsWith(e.hear.trim().toLowerCase()) || e.hear.trim().toLowerCase().startsWith(n))
  if (starts) return starts
  return map.find((e) => n.includes(e.hear.trim().toLowerCase())) ?? null
}

export function uidTherapist(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
