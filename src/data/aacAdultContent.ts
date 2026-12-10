/**
 * Adult AAC vocabulary — age-appropriate core overlays + fringe packs.
 * Same fixed 4×4 core slot ids/positions; labels/symbols may read adult.
 * Included in offline Mulberry caching via MULBERRY_AAC_ALIASES + button mulberryFile.
 */

import type { AacButton, AacCategory, AacLibrary } from './aacPresets'

/** Child-leaning fringe ids hidden on adult boards (slots/core never move). */
export const CHILD_ONLY_BUTTON_IDS = new Set([
  'sippy',
  'favorite-toy',
  'blocks',
  'ball',
  'book-play',
  'recess',
  'recess-play',
  'backpack',
  'pencil',
  'crayon',
  'aide',
  'chewy', // core keeps slot; overlay renames — do not hide core
])

/** Core overlays — same id/row/col; adult wording only. */
export const ADULT_CORE_OVERLAYS: Record<
  string,
  Partial<Pick<AacButton, 'label' | 'speak' | 'emoji' | 'mulberryFile'>>
> = {
  potty: {
    label: 'Bathroom',
    speak: 'bathroom',
    emoji: '🚻',
    mulberryFile: 'toilets.svg',
  },
  play: {
    label: 'Break',
    speak: 'I need a break',
    emoji: '⏸️',
    mulberryFile: 'break_,_to.svg',
  },
  chewy: {
    label: 'Fidget',
    speak: 'fidget',
    emoji: '🔁',
    mulberryFile: 'squeeze_,_to.svg',
  },
  'lists-folder': {
    label: 'Word lists',
    speak: undefined,
    emoji: '📓',
  },
  'personal-folder': {
    label: 'People',
    emoji: '👤',
  },
  alldone: {
    label: 'Finished',
    speak: 'finished',
  },
}

/** Category title overlays for adult boards. */
export const ADULT_CATEGORY_TITLES: Record<string, { title: string; emoji: string }> = {
  family: { title: 'Personal items', emoji: '🔑' },
  places: { title: 'Places', emoji: '📍' },
  people: { title: 'People', emoji: '👥' },
  needs: { title: 'Body & health', emoji: '🩺' },
  food: { title: 'Food & drink', emoji: '🍽️' },
}

function adultFringe(
  id: string,
  label: string,
  emoji: string,
  categoryId: string,
  order: number,
  partOfSpeech: AacButton['partOfSpeech'],
  minStage: AacButton['minStage'],
  opts?: { speak?: string; mulberryFile?: string; boardContext?: AacButton['boardContext'] },
): AacButton {
  return {
    id,
    label,
    emoji,
    categoryId,
    order,
    partOfSpeech,
    minStage: minStage ?? 'developing',
    source: 'preset',
    speak: opts?.speak,
    mulberryFile: opts?.mulberryFile,
    boardContext: opts?.boardContext ?? 'both',
    audience: 'adult',
  }
}

/** Adult fringe categories (work, health, relationships, community, daily living). */
export const ADULT_CATEGORIES: AacCategory[] = [
  {
    id: 'work',
    title: 'Work',
    emoji: '💼',
    order: 20,
    source: 'preset',
    minStage: 'developing',
  },
  {
    id: 'community',
    title: 'Community',
    emoji: '🏙️',
    order: 21,
    source: 'preset',
    minStage: 'expanded',
  },
  {
    id: 'relationships',
    title: 'Relationships',
    emoji: '💬',
    order: 22,
    source: 'preset',
    minStage: 'expanded',
  },
  {
    id: 'daily',
    title: 'Daily living',
    emoji: '🏠',
    order: 23,
    source: 'preset',
    minStage: 'developing',
  },
]

export const ADULT_FRINGE_BUTTONS: AacButton[] = [
  // Work
  adultFringe('adult-work', 'Work', '💼', 'work', 0, 'noun', 'developing', {
    mulberryFile: 'work_,_to.svg',
  }),
  adultFringe('adult-meeting', 'Meeting', '🗓️', 'work', 1, 'noun', 'expanded'),
  adultFringe('adult-boss', 'Supervisor', '👤', 'work', 2, 'noun', 'expanded', {
    speak: 'supervisor',
  }),
  adultFringe('adult-break-work', 'Break', '☕', 'work', 3, 'noun', 'developing', {
    speak: 'I need a break',
    mulberryFile: 'break_,_to.svg',
  }),
  adultFringe('adult-email', 'Email', '📧', 'work', 4, 'noun', 'expanded'),
  adultFringe('adult-computer', 'Computer', '💻', 'work', 5, 'noun', 'developing', {
    mulberryFile: 'computer_1.svg',
  }),
  adultFringe('adult-schedule', 'Schedule', '📋', 'work', 6, 'noun', 'expanded'),
  adultFringe('adult-finished-work', 'Finished', '✅', 'work', 7, 'adjective', 'developing', {
    speak: 'I am finished',
    mulberryFile: 'finish.svg',
  }),

  // Health
  adultFringe('adult-doctor', 'Doctor', '🩺', 'needs', 20, 'noun', 'expanded', {
    mulberryFile: 'doctor_1a.svg',
  }),
  adultFringe('adult-appointment', 'Appointment', '📅', 'needs', 21, 'noun', 'expanded'),
  adultFringe('adult-medicine', 'Medicine', '💊', 'needs', 22, 'noun', 'developing', {
    mulberryFile: 'medicine.svg',
  }),
  adultFringe('adult-pain', 'Pain', '⚡', 'needs', 23, 'noun', 'developing', {
    speak: 'I am in pain',
    mulberryFile: 'stomach_ache.svg',
  }),
  adultFringe('adult-pharmacy', 'Pharmacy', '🏪', 'needs', 24, 'noun', 'expanded'),
  adultFringe('adult-insurance', 'Insurance', '📄', 'needs', 25, 'noun', 'expanded'),

  // Relationships / social
  adultFringe('adult-partner', 'Partner', '💞', 'relationships', 0, 'noun', 'expanded'),
  adultFringe('adult-friend-adult', 'Friend', '🤝', 'relationships', 1, 'noun', 'developing'),
  adultFringe('adult-family', 'Family', '👨‍👩‍👧', 'relationships', 2, 'noun', 'developing'),
  adultFringe('adult-alone', 'Alone time', '🧘', 'relationships', 3, 'noun', 'expanded', {
    speak: 'I need alone time',
  }),
  adultFringe('adult-visit', 'Visit', '🚪', 'relationships', 4, 'verb', 'expanded'),
  adultFringe('adult-call', 'Call', '📞', 'relationships', 5, 'verb', 'developing', {
    speak: 'please call',
  }),
  adultFringe('adult-text', 'Text me', '💬', 'relationships', 6, 'verb', 'expanded', {
    speak: 'please text me',
  }),
  adultFringe('adult-respect', 'Respect', '🤲', 'relationships', 7, 'noun', 'expanded', {
    speak: 'please respect my space',
  }),

  // Community
  adultFringe('adult-store', 'Store', '🛒', 'community', 0, 'noun', 'developing', {
    mulberryFile: 'shop.svg',
  }),
  adultFringe('adult-bank', 'Bank', '🏦', 'community', 1, 'noun', 'expanded'),
  adultFringe('adult-bus-adult', 'Bus', '🚌', 'community', 2, 'noun', 'developing', {
    mulberryFile: 'bus.svg',
  }),
  adultFringe('adult-appointment-place', 'Office', '🏢', 'community', 3, 'noun', 'expanded'),
  adultFringe('adult-library', 'Library', '📚', 'community', 4, 'noun', 'expanded', {
    mulberryFile: 'book_shelf.svg',
  }),
  adultFringe('adult-church', 'Place of worship', '⛪', 'community', 5, 'noun', 'expanded', {
    speak: 'place of worship',
  }),
  adultFringe('adult-restaurant', 'Restaurant', '🍽️', 'community', 6, 'noun', 'expanded'),
  adultFringe('adult-help-desk', 'Help desk', 'ℹ️', 'community', 7, 'noun', 'expanded', {
    speak: 'help desk',
  }),

  // Daily living
  adultFringe('adult-keys', 'Keys', '🔑', 'daily', 0, 'noun', 'developing'),
  adultFringe('adult-wallet', 'Wallet', '👛', 'daily', 1, 'noun', 'developing'),
  adultFringe('adult-phone', 'Phone', '📱', 'daily', 2, 'noun', 'starter', {
    mulberryFile: 'mobile_phone.svg',
  }),
  adultFringe('adult-money', 'Money', '💵', 'daily', 3, 'noun', 'developing'),
  adultFringe('adult-coffee', 'Coffee', '☕', 'daily', 4, 'noun', 'developing'),
  adultFringe('adult-shower', 'Shower', '🚿', 'daily', 5, 'noun', 'developing', {
    mulberryFile: 'shower.svg',
  }),
  adultFringe('adult-laundry', 'Laundry', '👕', 'daily', 6, 'noun', 'expanded'),
  adultFringe('adult-groceries', 'Groceries', '🛍️', 'daily', 7, 'noun', 'expanded'),
  adultFringe('adult-rent', 'Rent', '🏠', 'daily', 8, 'noun', 'expanded', {
    speak: 'rent',
  }),
  adultFringe('adult-bills', 'Bills', '🧾', 'daily', 9, 'noun', 'expanded'),
]

/** Mulberry aliases for adult fringe (offline precache). */
export const ADULT_MULBERRY_ALIASES: Record<string, string> = {
  bathroom: 'toilets.svg',
  fidget: 'squeeze_,_to.svg',
  work: 'work_,_to.svg',
  computer: 'computer_1.svg',
  medicine: 'medicine.svg',
  doctor: 'doctor_1a.svg',
  store: 'shop.svg',
  library: 'book_shelf.svg',
  phone: 'mobile_phone.svg',
  shower: 'shower.svg',
  finished: 'finish.svg',
  break: 'break_,_to.svg',
}

/**
 * Apply adult vocabulary overlays + fringe packs.
 * Does not move core row/col. Preserves custom (non-preset) buttons.
 */
export function applyAdultVocabulary(library: AacLibrary): AacLibrary {
  const adultIds = new Set(ADULT_FRINGE_BUTTONS.map((b) => b.id))
  const catIds = new Set(ADULT_CATEGORIES.map((c) => c.id))

  const categories = [
    ...library.categories
      .filter((c) => !catIds.has(c.id) || c.source === 'custom')
      .map((c) => {
        const overlay = ADULT_CATEGORY_TITLES[c.id]
        if (!overlay || c.source !== 'preset') return c
        return { ...c, title: overlay.title, emoji: overlay.emoji }
      }),
    ...ADULT_CATEGORIES.map((c) => ({ ...c })),
  ].sort((a, b) => a.order - b.order)

  const buttons = library.buttons
    .filter((b) => {
      // Drop previous adult preset fringe so we can re-seed cleanly; keep customs
      if (adultIds.has(b.id) && b.source === 'preset') return false
      return true
    })
    .map((b) => {
      if (b.categoryId === 'core' && b.source === 'preset') {
        const overlay = ADULT_CORE_OVERLAYS[b.id]
        if (overlay) {
          return {
            ...b,
            ...overlay,
            // Keep motor-planning fields
            id: b.id,
            row: b.row,
            col: b.col,
            order: b.order,
            categoryId: b.categoryId,
          }
        }
      }
      // Hide child-only fringe (never core slots)
      if (
        b.source === 'preset' &&
        b.categoryId !== 'core' &&
        CHILD_ONLY_BUTTON_IDS.has(b.id)
      ) {
        return { ...b, hidden: true, audience: 'child' as const }
      }
      return b
    })

  return {
    ...library,
    categories,
    buttons: [...buttons, ...ADULT_FRINGE_BUTTONS.map((b) => ({ ...b }))],
  }
}

/**
 * Restore child-facing preset core labels / unhide child fringe.
 * Keeps custom buttons and adult fringe removed when leaving adult mode.
 */
export function stripAdultVocabulary(
  library: AacLibrary,
  childPresetButtons: AacButton[],
  childPresetCategories: AacCategory[],
): AacLibrary {
  const adultIds = new Set(ADULT_FRINGE_BUTTONS.map((b) => b.id))
  const adultCatIds = new Set(ADULT_CATEGORIES.map((c) => c.id))
  const childById = new Map(childPresetButtons.map((b) => [b.id, b]))
  const childCatById = new Map(childPresetCategories.map((c) => [c.id, c]))

  const categories = library.categories
    .filter((c) => !adultCatIds.has(c.id) || c.source === 'custom')
    .map((c) => {
      const preset = childCatById.get(c.id)
      if (preset && c.source === 'preset') {
        return { ...c, title: preset.title, emoji: preset.emoji, order: preset.order }
      }
      return c
    })

  const buttons = library.buttons
    .filter((b) => !(adultIds.has(b.id) && b.source === 'preset'))
    .map((b) => {
      const preset = childById.get(b.id)
      if (preset && b.source === 'preset') {
        return {
          ...b,
          label: preset.label,
          speak: preset.speak,
          emoji: preset.emoji,
          mulberryFile: preset.mulberryFile ?? b.mulberryFile,
          hidden: preset.hidden ?? false,
          audience: undefined,
          row: preset.row ?? b.row,
          col: preset.col ?? b.col,
          order: preset.order,
          categoryId: preset.categoryId,
        }
      }
      return b
    })

  return { ...library, categories, buttons }
}
