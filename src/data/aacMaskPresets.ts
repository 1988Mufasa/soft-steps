/**
 * One-tap progressive vocabulary presets.
 * Only toggles `masked` — never moves row/col motor-planning slots.
 */

import type { AacButton, AacLibrary } from './aacPresets'
import { REGULATION_BUTTONS } from './aacTherapist'

export type AacMaskPresetId =
  | 'starter-core'
  | 'glp-stage1'
  | 'sensory-meltdown'
  | 'ages-3-4'
  | 'ages-5-6'
  | 'ages-7-8'
  | 'ages-9-10'
  /** Adult simplify — essential needs only (ALS / fatigue / dementia support). */
  | 'essential-needs'
  | 'fatigue-simplify'
  | 'clear'

/** Direction for progressive masking UI (slots never move). */
export type AacMaskDirection = 'grow' | 'simplify'

export const AAC_MASK_PRESETS: {
  id: AacMaskPresetId
  label: string
  emoji: string
  blurb: string
  /** grow = reveal for child progress; simplify = hide denser boards over time */
  direction: AacMaskDirection
  /** Core/fringe ids that stay UNMASKED (visible). Others on core become masked. */
  keepVisibleIds?: string[]
}[] = [
  {
    id: 'ages-3-4',
    label: 'Ages 3–4 · Core 8',
    emoji: '🌱',
    blurb: 'Fewest visible tiles — essentials only; slots stay put.',
    direction: 'grow',
    keepVisibleIds: ['want', 'alldone', 'help', 'more', 'no', 'stop', 'eat', 'play'],
  },
  {
    id: 'ages-5-6',
    label: 'Ages 5–6 · Core 12',
    emoji: '🌿',
    blurb: 'A dozen everyday words; still masked fringe on core.',
    direction: 'grow',
    keepVisibleIds: [
      'want',
      'alldone',
      'help',
      'more',
      'potty',
      'no',
      'stop',
      'go',
      'eat',
      'play',
      'i',
      'open',
    ],
  },
  {
    id: 'ages-7-8',
    label: 'Ages 7–8 · Core open',
    emoji: '🌳',
    blurb: 'Most core visible; light masking only.',
    direction: 'grow',
    keepVisibleIds: undefined, // handled specially — unmask all core
  },
  {
    id: 'ages-9-10',
    label: 'Ages 9–10 · Full core',
    emoji: '⭐',
    blurb: 'Unmask core for peer / expanded talk.',
    direction: 'grow',
  },
  {
    id: 'starter-core',
    label: 'Starter Core 8–12',
    emoji: '🌱',
    blurb: 'Ages ~3–5 starter set — keep 8–12 essentials, mask the rest (slots stay).',
    direction: 'grow',
    keepVisibleIds: [
      'want',
      'alldone',
      'help',
      'more',
      'potty',
      'no',
      'stop',
      'go',
      'eat',
      'play',
      'i',
      'open',
    ],
  },
  {
    id: 'glp-stage1',
    label: 'GLP Stage 1',
    emoji: '🧩',
    blurb: 'Scripts/regulators first — keep social & request cores; mask fringe noise.',
    direction: 'grow',
    keepVisibleIds: [
      'i',
      'want',
      'more',
      'help',
      'alldone',
      'stop',
      'no',
      'go',
      'play',
      'eat',
    ],
  },
  {
    id: 'sensory-meltdown',
    label: 'Sensory / Meltdown',
    emoji: '🛡️',
    blurb: 'Keep regulation self-advocacy words; mask everything else on core.',
    direction: 'simplify',
    keepVisibleIds: ['stop', 'help', 'alldone', 'no', 'more', 'want'],
  },
  {
    id: 'essential-needs',
    label: 'Essential needs',
    emoji: '🩺',
    blurb:
      'Adult simplify — bathroom, help, stop, more, eat, drink/pain path. Dense boards shrink; slots stay.',
    direction: 'simplify',
    keepVisibleIds: ['help', 'stop', 'no', 'more', 'want', 'eat', 'potty', 'alldone'],
  },
  {
    id: 'fatigue-simplify',
    label: 'Fatigue / ALS simplify',
    emoji: '🔋',
    blurb:
      'Very small set for high motor cost days — help, stop, more, want, bathroom. Reverse of child growth.',
    direction: 'simplify',
    keepVisibleIds: ['help', 'stop', 'more', 'want', 'potty', 'alldone'],
  },
  {
    id: 'clear',
    label: 'Clear all masks',
    emoji: '✨',
    blurb: 'Unmask every tile — positions unchanged. Motor-planning lock stays on.',
    direction: 'grow',
  },
]

/** Regulation ids that map onto core buttons for sensory preset extras. */
export const SENSORY_REG_CORE_IDS = REGULATION_BUTTONS.map((b) => b.buttonId).filter(
  Boolean,
) as string[]

export function applyMaskPreset(library: AacLibrary, presetId: AacMaskPresetId): AacButton[] {
  if (presetId === 'clear' || presetId === 'ages-9-10' || presetId === 'ages-7-8') {
    // Full / near-full core visible — never move slots
    return library.buttons.map((b) => ({ ...b, masked: false }))
  }
  const preset = AAC_MASK_PRESETS.find((p) => p.id === presetId)
  const keep = new Set(preset?.keepVisibleIds ?? [])
  if (presetId === 'sensory-meltdown') {
    SENSORY_REG_CORE_IDS.forEach((id) => keep.add(id))
  }
  return library.buttons.map((b) => {
    // Only mask core interactive tiles — never delete, never move
    if (b.categoryId !== 'core') return b
    if (b.folderTile) return { ...b, masked: !keep.has(b.id) }
    return { ...b, masked: !keep.has(b.id) }
  })
}

export function maskPresetsForDirection(direction: AacMaskDirection) {
  return AAC_MASK_PRESETS.filter((p) => p.direction === direction)
}

/** Motor-planning lock copy — Soft Steps never rearranges row/col. */
export const MOTOR_PLANNING_LOCK_BLURB =
  'Motor-planning lock is always on for the fixed 4×4 core. Mask presets only hide or reveal tiles in place — they never rearrange slots, even when simplifying for fatigue or growing a child board.'
