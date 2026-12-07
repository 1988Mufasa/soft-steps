/**
 * SLP weekly coaching prompts — offline highlights for parents (no accounts).
 */

export type AacCoachingPrompt = {
  id: string
  title: string
  emoji: string
  blurb: string
  /** Core / fringe button ids to highlight for ~10 minutes */
  wordIds: string[]
  minutes: number
}

export const AAC_COACHING_PROMPTS: AacCoachingPrompt[] = [
  {
    id: 'bath',
    title: 'Bath time',
    emoji: '🛁',
    blurb: 'Model more / all done / splash during bath.',
    wordIds: ['more', 'alldone', 'stop', 'help', 'want'],
    minutes: 10,
  },
  {
    id: 'snack',
    title: 'Snack',
    emoji: '🍎',
    blurb: 'Model I + want + more + all done at snack.',
    wordIds: ['i', 'want', 'more', 'alldone', 'eat'],
    minutes: 10,
  },
  {
    id: 'playground',
    title: 'Playground',
    emoji: '🛝',
    blurb: 'Model go / play / help / stop / more outside.',
    wordIds: ['go', 'play', 'help', 'stop', 'more'],
    minutes: 10,
  },
  {
    id: 'bedtime',
    title: 'Bedtime',
    emoji: '🌙',
    blurb: 'Model all done / help / stop / want at wind-down.',
    wordIds: ['alldone', 'help', 'stop', 'want', 'i'],
    minutes: 10,
  },
]

export function coachingActiveUntil(
  promptId: string | null | undefined,
  startedAt: number | null | undefined,
): number | null {
  if (!promptId || !startedAt) return null
  const prompt = AAC_COACHING_PROMPTS.find((p) => p.id === promptId)
  if (!prompt) return null
  return startedAt + prompt.minutes * 60_000
}

export function activeCoachingWordIds(
  promptId: string | null | undefined,
  startedAt: number | null | undefined,
  now = Date.now(),
): string[] {
  const until = coachingActiveUntil(promptId, startedAt)
  if (!until || now > until) return []
  return AAC_COACHING_PROMPTS.find((p) => p.id === promptId)?.wordIds ?? []
}
