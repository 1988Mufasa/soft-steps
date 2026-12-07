/**
 * Local reaction / SFX stubs — Web Audio synthesis (no cloud).
 */

export type AacReactionId = 'laugh' | 'sigh' | 'groan' | 'gasp' | 'silly'

export const AAC_REACTIONS: {
  id: AacReactionId
  emoji: string
  label: string
  speak?: string
}[] = [
  { id: 'laugh', emoji: '😂', label: 'Laugh', speak: 'ha ha ha' },
  { id: 'sigh', emoji: '😮‍💨', label: 'Sigh' },
  { id: 'groan', emoji: '😩', label: 'Groan' },
  { id: 'gasp', emoji: '😲', label: 'Gasp' },
  { id: 'silly', emoji: '🤪', label: 'Silly' },
]

let ctx: AudioContext | null = null
function audio() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function beep(freq: number, dur: number, type: OscillatorType, vol = 0.08, slideTo?: number) {
  try {
    const a = audio()
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = type
    o.frequency.value = freq
    if (slideTo != null) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur)
    g.gain.value = vol
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur)
    o.connect(g)
    g.connect(a.destination)
    o.start()
    o.stop(a.currentTime + dur)
  } catch {
    /* ignore */
  }
}

/** Play a short local SFX. Optional TTS phrase for laugh when speech preferred. */
export function playReaction(id: AacReactionId) {
  switch (id) {
    case 'laugh':
      beep(420, 0.12, 'triangle', 0.07)
      window.setTimeout(() => beep(520, 0.12, 'triangle', 0.07), 90)
      window.setTimeout(() => beep(620, 0.14, 'triangle', 0.06), 180)
      break
    case 'sigh':
      beep(280, 0.55, 'sine', 0.05, 140)
      break
    case 'groan':
      beep(180, 0.45, 'sawtooth', 0.04, 120)
      break
    case 'gasp':
      beep(760, 0.08, 'sine', 0.09)
      break
    case 'silly':
      beep(300, 0.1, 'square', 0.05, 600)
      window.setTimeout(() => beep(600, 0.1, 'square', 0.05, 200), 100)
      break
  }
}
