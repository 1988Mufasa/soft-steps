/**
 * Peer-friendly social fringe for ages ~8–13 — Context / Topics packs.
 * Does not move core motor-planning slots.
 */

import type { AacPackSuggestion } from './aacContextPacks'

const s = (
  id: string,
  label: string,
  emoji: string,
  speak?: string,
): AacPackSuggestion => ({
  id,
  label,
  speak: speak ?? label,
  emoji,
})

export const PEER_SOCIAL_PACKS: {
  id: string
  title: string
  emoji: string
  blurb: string
  words: AacPackSuggestion[]
}[] = [
  {
    id: 'playground',
    title: 'Playground banter',
    emoji: '🛝',
    blurb: 'Recess / playground talk',
    words: [
      s('peer-my-turn', 'My turn', '✋'),
      s('peer-your-turn', 'Your turn', '👉'),
      s('peer-wait-up', 'Wait up', '⏳', 'Wait up!'),
      s('peer-come-on', 'Come on', '🏃', 'Come on!'),
      s('peer-that-was-fun', 'That was fun', '😄'),
      s('peer-again', 'Again!', '🔁', 'Again!'),
      s('peer-not-fair', 'Not fair', '😕', "That's not fair"),
      s('peer-tag', "You're it", '🏷️', "You're it!"),
    ],
  },
  {
    id: 'gaming',
    title: 'Gaming',
    emoji: '🎮',
    blurb: 'Controller / game night',
    words: [
      s('peer-gg', 'GG', '🎮', 'GG'),
      s('peer-lag', 'Lag', '🐌', 'Lag'),
      s('peer-one-more', 'One more', '1️⃣', 'One more game'),
      s('peer-you-won', 'You won', '🏆', 'You won!'),
      s('peer-i-won', 'I won', '🎉', 'I won!'),
      s('peer-team', 'Team up', '🤝', 'Team up'),
      s('peer-pause', 'Pause', '⏸️', 'Pause'),
      s('peer-no-camp', 'No camping', '🏕️', 'No camping'),
    ],
  },
  {
    id: 'reactions',
    title: 'Funny reactions',
    emoji: '😂',
    blurb: 'Quick peer reactions',
    words: [
      s('peer-bruh', 'Bruh', '😐', 'Bruh'),
      s('peer-no-way', 'No way', '😮', 'No way!'),
      s('peer-bet', 'Bet', '👍', 'Bet'),
      s('peer-cap', 'Cap', '🧢', 'Cap'),
      s('peer-facts', 'Facts', '📢', 'Facts'),
      s('peer-lol', 'LOL', '😂', 'LOL'),
      s('peer-ikr', 'I know right', '😅', 'I know right'),
      s('peer-yikes', 'Yikes', '😬', 'Yikes'),
    ],
  },
]
