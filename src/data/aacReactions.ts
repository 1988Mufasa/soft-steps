/**
 * Local reaction / SFX — richer Web Audio synthesis (no cloud / no studio library).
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

function tone(
  freq: number,
  dur: number,
  type: OscillatorType,
  vol = 0.08,
  opts?: { slideTo?: number; delay?: number; attack?: number },
) {
  try {
    const a = audio()
    const t0 = a.currentTime + (opts?.delay ?? 0)
    const o = a.createOscillator()
    const g = a.createGain()
    const attack = opts?.attack ?? 0.012
    o.type = type
    o.frequency.setValueAtTime(freq, t0)
    if (opts?.slideTo != null) {
      o.frequency.exponentialRampToValueAtTime(Math.max(40, opts.slideTo), t0 + dur)
    }
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    o.connect(g)
    g.connect(a.destination)
    o.start(t0)
    o.stop(t0 + dur + 0.02)
  } catch {
    /* ignore */
  }
}

function noiseBurst(dur: number, vol: number, delay = 0, bandHz = 1200) {
  try {
    const a = audio()
    const t0 = a.currentTime + delay
    const frames = Math.max(1, Math.floor(a.sampleRate * dur))
    const buf = a.createBuffer(1, frames, a.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1
    const src = a.createBufferSource()
    src.buffer = buf
    const filter = a.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = bandHz
    filter.Q.value = 0.8
    const g = a.createGain()
    g.gain.setValueAtTime(vol, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(filter)
    filter.connect(g)
    g.connect(a.destination)
    src.start(t0)
    src.stop(t0 + dur + 0.02)
  } catch {
    /* ignore */
  }
}

/** Play a short local SFX. Optional TTS phrase for laugh when speech preferred. */
export function playReaction(id: AacReactionId) {
  switch (id) {
    case 'laugh':
      // Bouncy “ha-ha-ha” with light breath noise
      tone(380, 0.11, 'triangle', 0.07, { slideTo: 460 })
      noiseBurst(0.05, 0.025, 0.02, 900)
      tone(480, 0.11, 'triangle', 0.075, { delay: 0.1, slideTo: 560 })
      tone(560, 0.13, 'triangle', 0.065, { delay: 0.2, slideTo: 640 })
      noiseBurst(0.04, 0.02, 0.22, 1100)
      break
    case 'sigh':
      noiseBurst(0.55, 0.045, 0, 700)
      tone(320, 0.6, 'sine', 0.04, { slideTo: 110, attack: 0.08 })
      break
    case 'groan':
      tone(160, 0.55, 'sawtooth', 0.035, { slideTo: 95, attack: 0.05 })
      tone(90, 0.5, 'sine', 0.03, { delay: 0.05, slideTo: 70 })
      break
    case 'gasp':
      noiseBurst(0.09, 0.07, 0, 1800)
      tone(880, 0.1, 'sine', 0.08, { slideTo: 620 })
      break
    case 'silly':
      tone(280, 0.09, 'square', 0.045, { slideTo: 720 })
      tone(720, 0.09, 'square', 0.04, { delay: 0.09, slideTo: 180 })
      tone(360, 0.1, 'triangle', 0.05, { delay: 0.18, slideTo: 900 })
      noiseBurst(0.06, 0.03, 0.26, 1400)
      break
  }
}
