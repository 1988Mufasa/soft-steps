/**
 * Offline predictive text for the Adult Literate / dual-mode keyboard.
 * Pure local word-frequency + prefix match — no network, no accounts.
 */

/** Compact everyday lexicon (EN). AAC core / fringe labels are merged at call sites. */
const BASE_LEXICON: string[] = [
  'i',
  'you',
  'we',
  'they',
  'he',
  'she',
  'it',
  'my',
  'your',
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'to',
  'of',
  'in',
  'on',
  'at',
  'for',
  'with',
  'from',
  'about',
  'into',
  'want',
  'need',
  'like',
  'love',
  'hate',
  'feel',
  'think',
  'know',
  'please',
  'thank',
  'thanks',
  'sorry',
  'help',
  'stop',
  'go',
  'come',
  'wait',
  'more',
  'less',
  'yes',
  'no',
  'not',
  'okay',
  'ok',
  'hello',
  'hi',
  'goodbye',
  'bye',
  'good',
  'bad',
  'great',
  'fine',
  'tired',
  'hungry',
  'thirsty',
  'pain',
  'hurt',
  'sick',
  'doctor',
  'nurse',
  'medicine',
  'hospital',
  'bathroom',
  'water',
  'food',
  'eat',
  'drink',
  'home',
  'work',
  'school',
  'today',
  'tomorrow',
  'yesterday',
  'morning',
  'afternoon',
  'evening',
  'night',
  'now',
  'later',
  'soon',
  'always',
  'never',
  'maybe',
  'because',
  'when',
  'where',
  'what',
  'who',
  'why',
  'how',
  'can',
  'could',
  'would',
  'should',
  'will',
  'am',
  'is',
  'are',
  'was',
  'were',
  'been',
  'have',
  'has',
  'had',
  'do',
  'does',
  'did',
  'done',
  'finished',
  'break',
  'rest',
  'quiet',
  'loud',
  'hot',
  'cold',
  'family',
  'friend',
  'people',
  'meeting',
  'email',
  'phone',
  'message',
  'appointment',
  'emergency',
  'allergy',
  'wheelchair',
  'please',
  'excuse',
  'me',
]

function normalizeToken(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9'-]/g, '')
}

/** Merge AAC labels into the prediction pool (deduped). */
export function buildPredictiveLexicon(extraWords: string[] = []): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const w of [...BASE_LEXICON, ...extraWords]) {
    const t = normalizeToken(w)
    if (!t || seen.has(t)) continue
    seen.add(t)
    out.push(t)
  }
  return out
}

/**
 * Suggest completions for the current partial word (prefix).
 * Also offers next-word guesses when the buffer ends in a space.
 */
export function predictText(
  buffer: string,
  lexicon: string[],
  limit = 5,
): string[] {
  const capped = Math.max(1, Math.min(8, limit))
  const endsWithSpace = /\s$/.test(buffer)
  const parts = buffer.trimEnd().split(/\s+/)
  const partial = endsWithSpace ? '' : normalizeToken(parts[parts.length - 1] ?? '')
  const previous = endsWithSpace
    ? normalizeToken(parts[parts.length - 1] ?? '')
    : normalizeToken(parts[parts.length - 2] ?? '')

  if (!partial) {
    // Next-word: prefer short social / AAC starters after common seeds.
    const seeds = nextWordSeeds(previous)
    const pooled = [...seeds, ...lexicon]
    const seen = new Set<string>()
    const out: string[] = []
    for (const w of pooled) {
      const t = normalizeToken(w)
      if (!t || seen.has(t) || t === previous) continue
      seen.add(t)
      out.push(t)
      if (out.length >= capped) break
    }
    return out
  }

  const scored = lexicon
    .filter((w) => w.startsWith(partial) && w !== partial)
    .map((w) => ({
      w,
      score: (w.length === partial.length + 1 ? 2 : 0) + (w.length < partial.length + 6 ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.w.length - b.w.length || a.w.localeCompare(b.w))

  return scored.slice(0, capped).map((s) => s.w)
}

function nextWordSeeds(previous: string): string[] {
  switch (previous) {
    case 'i':
      return ['want', 'need', 'feel', 'am', 'have', 'can']
    case 'i\'m':
    case 'im':
      return ['tired', 'hungry', 'okay', 'fine', 'sorry']
    case 'please':
      return ['help', 'wait', 'stop', 'come']
    case 'need':
      return ['help', 'water', 'bathroom', 'break', 'medicine']
    case 'want':
      return ['water', 'food', 'break', 'more', 'help']
    case 'thank':
      return ['you']
    case 'excuse':
      return ['me']
    default:
      return ['please', 'help', 'yes', 'no', 'thank', 'you']
  }
}

/** Apply a prediction into the typing buffer (replace partial or append next word). */
export function applyPrediction(buffer: string, suggestion: string): string {
  const endsWithSpace = /\s$/.test(buffer)
  if (endsWithSpace || !buffer.trim()) {
    const base = buffer.replace(/\s+$/, '')
    return `${base}${base ? ' ' : ''}${suggestion} `
  }
  const parts = buffer.split(/(\s+)/)
  // Replace last non-space token
  for (let i = parts.length - 1; i >= 0; i--) {
    if (parts[i].trim()) {
      parts[i] = suggestion
      break
    }
  }
  return `${parts.join('')} `
}
