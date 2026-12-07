/**
 * Visual Scene Displays (VSD) + grid hybrid — hotspots suggest fringe/core words.
 * Core motor-planning slots never move.
 */

export type AacVsdHotspot = {
  id: string
  /** Percent of scene width/height (0–100) */
  x: number
  y: number
  w: number
  h: number
  label: string
  emoji: string
  /** Core / fringe button ids to suggest */
  suggestIds: string[]
  speak?: string
}

export type AacVsdScene = {
  id: string
  title: string
  emoji: string
  blurb: string
  /** Built-in CSS scene key, sample asset, or custom photo data URL */
  kind: 'playground' | 'snack' | 'photo'
  /** Local sample illustration path (preferred over CSS gradient when set) */
  sampleSrc?: string
  photoDataUrl?: string
  hotspots: AacVsdHotspot[]
}

export const SAMPLE_VSD_SCENES: AacVsdScene[] = [
  {
    id: 'vsd-playground',
    title: 'Playground',
    emoji: '🛝',
    blurb: 'Tap a hotspot — Soft Steps suggests matching words under the scene.',
    kind: 'playground',
    sampleSrc: '/vsd/playground.svg',
    hotspots: [
      {
        id: 'slide',
        x: 8,
        y: 18,
        w: 28,
        h: 42,
        label: 'Slide',
        emoji: '🛝',
        suggestIds: ['go', 'play', 'more', 'stop', 'help'],
        speak: 'slide',
      },
      {
        id: 'swing',
        x: 42,
        y: 28,
        w: 24,
        h: 40,
        label: 'Swing',
        emoji: '🪑',
        suggestIds: ['more', 'stop', 'help', 'want', 'go'],
        speak: 'swing',
      },
      {
        id: 'friends',
        x: 70,
        y: 40,
        w: 24,
        h: 36,
        label: 'Friends',
        emoji: '👥',
        suggestIds: ['play', 'look', 'help', 'wait', 'i'],
        speak: 'friends',
      },
    ],
  },
  {
    id: 'vsd-snack',
    title: 'Snack table',
    emoji: '🍎',
    blurb: 'Snack scene — tap food or cup for suggestions.',
    kind: 'snack',
    sampleSrc: '/vsd/snack.svg',
    hotspots: [
      {
        id: 'apple',
        x: 12,
        y: 30,
        w: 30,
        h: 40,
        label: 'Apple',
        emoji: '🍎',
        suggestIds: ['eat', 'want', 'more', 'alldone', 'i'],
        speak: 'apple',
      },
      {
        id: 'cup',
        x: 55,
        y: 28,
        w: 28,
        h: 42,
        label: 'Drink',
        emoji: '🥛',
        suggestIds: ['drink', 'want', 'more', 'alldone', 'help'],
        speak: 'drink',
      },
    ],
  },
]

export function phonemesFor(word: string): string[] {
  const w = word.trim().toLowerCase().replace(/[^a-záéíóúüñ']/gi, '')
  if (!w) return []
  // Lightweight spelling bridge — letter names (true IPA needs OS/voice packs)
  return w.split('')
}
