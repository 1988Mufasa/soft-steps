export type VoiceStyle = 'child' | 'gentle' | 'clear' | 'expressive'

export type VoiceGenderHint = 'feminine' | 'masculine' | 'neutral'

export type VoiceOption = {
  uri: string
  name: string
  lang: string
  quality: 'high' | 'good' | 'basic'
  score: number
  /** Heuristic: name looks like a child / junior / kid pack */
  kidLikely: boolean
  /** Best-effort region tag from lang / name */
  region: 'US' | 'GB' | 'AU' | 'ES' | 'other'
  /** Best-effort gender from OS voice names (packs vary widely). */
  gender: VoiceGenderHint
}

type SpeechPrefs = {
  voiceURI: string
  style: VoiceStyle
}

let prefs: SpeechPrefs = {
  voiceURI: '',
  style: 'child',
}

let cached: VoiceOption[] | null = null

export function setSpeechPrefs(next: Partial<SpeechPrefs>) {
  prefs = { ...prefs, ...next }
}

export function getSpeechPrefs() {
  return prefs
}

/** Names that usually sound warmer / younger on OS packs (best-effort). */
const CHILD_NAME_RE =
  /child|kid|kids|junior|girl|boy|young|youth|tiny|little|preschool|school.?age|ellie|jenny.?neural|salli|ivy|joey/

const WARM_FEMALE_RE =
  /samantha|ava|zoe|karen|kathy|susan|allison|moira|tessa|fiona|veena|siri|aria|emma|sonia|zira|hazel|victoria|karen|female|woman|girl|jenny|salli|ivy|veena|moira/

const MASCULINE_RE =
  /\bmale\b|\bman\b|\bguy\b|\bboy\b|daniel|alex|fred|\btom\b|david|mark|george|bruce|ralph|james|matthew|thomas|aaron|ravi|\blee\b/

const PREMIUM_RE = /premium|enhanced|neural|natural|superstar|wavenet|studio|online \(natural\)/

export function genderHintFromName(name: string): VoiceGenderHint {
  const n = name.toLowerCase()
  const fem = WARM_FEMALE_RE.test(n) || /\bfemale\b|\bwoman\b|\bgirl\b/.test(n)
  const masc = MASCULINE_RE.test(n) && !/\bfemale\b/.test(n)
  // Prefer feminine when both heuristics fire (e.g. compound marketing names).
  if (fem) return 'feminine'
  if (masc) return 'masculine'
  return 'neutral'
}

function regionOf(v: SpeechSynthesisVoice): VoiceOption['region'] {
  const lang = v.lang.toLowerCase()
  const name = v.name.toLowerCase()
  if (lang.startsWith('es') || /spanish|méxico|mexico|español/.test(name)) return 'ES'
  if (lang.includes('en-gb') || lang.includes('en_gb') || /british|uk english|daniel|serena|kate/.test(name))
    return 'GB'
  if (lang.includes('en-au') || lang.includes('en_au') || /australian|karen|lee/.test(name)) return 'AU'
  if (lang.includes('en-us') || lang.includes('en_us') || /us english|samantha|zoe|ava|siri/.test(name))
    return 'US'
  if (lang.startsWith('en')) return 'US'
  return 'other'
}

function scoreVoice(v: SpeechSynthesisVoice): {
  score: number
  quality: VoiceOption['quality']
  kidLikely: boolean
  region: VoiceOption['region']
  gender: VoiceGenderHint
} {
  const name = `${v.name} ${v.lang}`.toLowerCase()
  let score = 0
  const kidLikely = CHILD_NAME_RE.test(name)
  const region = regionOf(v)
  const gender = genderHintFromName(name)

  // Prefer true child / junior packs when the OS provides them
  if (kidLikely) score += 90
  if (/child|kid|kids|junior/.test(name)) score += 40

  if (PREMIUM_RE.test(name)) score += 120
  if (WARM_FEMALE_RE.test(name)) score += 70
  if (/google us english|google uk english female|microsoft (aria|jenny|emma|sonia)/.test(name)) {
    score += 65
  }
  // Expressive / neural packs — better for natural kid-aged tone when present
  if (/expressive|friendly|cheerful|warm|conversational/.test(name)) score += 25
  if (/female|woman|girl/.test(name)) score += 15
  if (v.localService) score += 10
  if (/^en(-|_)|en$/.test(v.lang.toLowerCase()) || name.includes('english')) score += 25

  // Deprioritize low-quality / robotic / deep male
  if (/compact|eloquence|trinoids|zarvox|whisper|bad news|good news|bubbles|boing/.test(name)) {
    score -= 80
  }
  if (/male|man|guy|daniel|alex|fred|tom|david|mark|george|bruce|ralph/.test(name) && !/female/.test(name)) {
    score -= 25
  }

  const quality: VoiceOption['quality'] =
    score >= 100 ? 'high' : score >= 40 ? 'good' : 'basic'
  return { score, quality, kidLikely, region, gender }
}

export function listSpeechVoices(): VoiceOption[] {
  if (!('speechSynthesis' in window)) return []
  const raw = window.speechSynthesis.getVoices()
  const options = raw.map((v) => {
    const { score, quality, kidLikely, region, gender } = scoreVoice(v)
    return {
      uri: v.voiceURI,
      name: v.name,
      lang: v.lang,
      quality,
      score,
      kidLikely,
      region,
      gender,
    }
  })
  options.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
  cached = options
  return options
}

export function ensureVoicesLoaded(): Promise<VoiceOption[]> {
  if (!('speechSynthesis' in window)) return Promise.resolve([])
  const existing = window.speechSynthesis.getVoices()
  if (existing.length) return Promise.resolve(listSpeechVoices())

  return new Promise((resolve) => {
    const done = () => resolve(listSpeechVoices())
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true })
    window.setTimeout(done, 700)
  })
}

export type VoiceAgeBand = 'young' | 'child' | 'teen' | 'adult'

/**
 * Best-effort age-band pick.
 * Soft Steps cannot ship true aging voices — OS / browser voice packs only.
 * Documented limits: many devices have no “child” voice; we raise pitch + prefer warm names.
 */
export function pickVoiceForBand(
  band: VoiceAgeBand,
  langPrefix = 'en',
): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const lang = langPrefix.toLowerCase().slice(0, 2)
  const scored = voices
    .map((v) => {
      const name = `${v.name} ${v.lang}`.toLowerCase()
      let score = 0
      if (v.lang.toLowerCase().startsWith(lang)) score += 40
      const kid = CHILD_NAME_RE.test(name)
      if (band === 'young') {
        if (kid) score += 80
        if (/girl|ivy|salli|joey|junior/.test(name)) score += 30
        if (WARM_FEMALE_RE.test(name)) score += 35
      } else if (band === 'child') {
        if (kid) score += 70
        if (WARM_FEMALE_RE.test(name)) score += 45
        if (/samantha|karen|zoe|ava|kathy/.test(name)) score += 20
      } else if (band === 'adult') {
        // Prefer natural adult packs; avoid child/junior voices
        if (kid) score -= 60
        if (/neural|natural|premium|enhanced|aria|jenny|emma|daniel|george|thomas/.test(name))
          score += 55
        if (WARM_FEMALE_RE.test(name)) score += 20
        if (/male|david|mark|james|matthew/.test(name)) score += 15
      } else {
        // teen — natural / neural, slightly less “cartoon kid”
        if (/teen|young|neural|natural|premium|aria|jenny|emma/.test(name)) score += 50
        if (kid) score -= 15
        if (WARM_FEMALE_RE.test(name)) score += 25
      }
      if (PREMIUM_RE.test(name)) score += 20
      if (v.localService) score += 8
      return { v, score }
    })
    .sort((a, b) => b.score - a.score)
  return scored[0]?.v ?? voices[0]
}

/** Prosody defaults — warm for kids; neutral for adults. */
export function prosodyForVoiceBand(band: VoiceAgeBand): { pitch: number; rate: number } {
  switch (band) {
    case 'young':
      return { pitch: 1.34, rate: 0.9 }
    case 'teen':
      return { pitch: 1.08, rate: 0.98 }
    case 'adult':
      return { pitch: 1.0, rate: 1.0 }
    case 'child':
    default:
      return { pitch: 1.26, rate: 0.94 }
  }
}

/**
 * Prefer a regional OS voice pack when available.
 * Soft Steps cannot install packs — documents limits in VoicePicker / Grown-ups.
 */
export function pickVoiceForRegion(
  region: 'auto' | 'en-US' | 'en-GB' | 'en-AU' | 'es',
  band: VoiceAgeBand = 'child',
): SpeechSynthesisVoice | null {
  if (region === 'auto') return pickVoiceForBand(band, 'en')
  const prefix = region === 'es' ? 'es' : region.toLowerCase()
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null
  const ranked = listSpeechVoices()
    .filter((o) => {
      if (region === 'es') return o.lang.toLowerCase().startsWith('es') || o.region === 'ES'
      if (region === 'en-GB') return o.region === 'GB' || o.lang.toLowerCase().includes('en-gb')
      if (region === 'en-AU') return o.region === 'AU' || o.lang.toLowerCase().includes('en-au')
      return o.region === 'US' || o.lang.toLowerCase().includes('en-us') || o.lang.toLowerCase().startsWith('en')
    })
    .sort((a, b) => Number(b.kidLikely) - Number(a.kidLikely) || b.score - a.score)
  const hit = ranked[0]
  if (hit) return voices.find((v) => v.voiceURI === hit.uri) ?? null
  return pickVoiceForBand(band, prefix.slice(0, 2))
}

export function resolveVoice(
  langHint?: string,
  voiceURIOverride?: string,
): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return null

  if (voiceURIOverride) {
    const hit = voices.find((v) => v.voiceURI === voiceURIOverride)
    if (hit) return hit
  }

  if (prefs.voiceURI) {
    const chosen = voices.find((v) => v.voiceURI === prefs.voiceURI)
    if (chosen) {
      if (!langHint || chosen.lang.toLowerCase().startsWith(langHint.slice(0, 2).toLowerCase())) {
        return chosen
      }
    }
  }

  // Auto: prefer kid-named voices, else warm high-quality
  if (langHint) {
    const prefix = langHint.slice(0, 2).toLowerCase()
    const ranked = listSpeechVoices().filter((o) => o.lang.toLowerCase().startsWith(prefix))
    const kid = ranked.find((o) => o.kidLikely)
    const pick = kid ?? ranked[0]
    if (pick) return voices.find((v) => v.voiceURI === pick.uri) || null
    const any = voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
    if (any) return any
  }

  const ranked = listSpeechVoices()
  const kid = ranked.find((o) => o.kidLikely)
  const best = kid ?? ranked[0]
  if (!best) return voices[0]
  return voices.find((v) => v.voiceURI === best.uri) || voices[0]
}

export function styleToProsody(style: VoiceStyle): { pitch: number; rate: number } {
  switch (style) {
    case 'gentle':
      return { pitch: 1.15, rate: 0.88 }
    case 'clear':
      return { pitch: 1.05, rate: 0.92 }
    case 'expressive':
      // Slightly more dynamic — still within Web Speech limits (no true emotion engine)
      return { pitch: 1.32, rate: 1.0 }
    case 'child':
    default:
      // Warm kid-friendly — slightly raised pitch, moderate rate (not cartoonish)
      return { pitch: 1.28, rate: 0.94 }
  }
}

export function getCachedVoiceOptions() {
  return cached ?? listSpeechVoices()
}

/** Human-readable note for UI when no OS child voice exists. */
export function kidVoiceOsLimitNote(voices: VoiceOption[] = getCachedVoiceOptions()): string {
  const hasKid = voices.some((v) => v.kidLikely)
  if (hasKid) {
    return 'A child/junior system voice was found. Soft Steps prefers it and still raises pitch slightly for warmth. Regional / expressive tone still depends on installed OS packs.'
  }
  return 'No true child voice pack is installed on this device. Soft Steps picks the warmest available system voice and raises pitch / eases rate. On Mac: System Settings → Accessibility → Spoken Content → Manage Voices. On iOS/Android: install a kid/junior TTS voice if the OS offers one. Soft Steps cannot ship aging or regional packs — only pitch, rate, and pack selection.'
}
