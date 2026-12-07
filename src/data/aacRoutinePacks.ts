/**
 * Topic folders by routine — fringe packs for Morning / School / Meal / Bedtime.
 * Core 4×4 motor-planning slots are never modified by these packs.
 */

export type AacRoutinePackId = 'morning' | 'school' | 'meal' | 'bedtime'

export type AacRoutineWord = {
  id: string
  label: string
  emoji: string
  speak?: string
  /** Prefer linking an existing board button when present */
  buttonId?: string
  mulberryFile?: string
}

export type AacRoutinePack = {
  id: AacRoutinePackId
  title: string
  emoji: string
  blurb: string
  words: AacRoutineWord[]
}

const w = (
  id: string,
  label: string,
  emoji: string,
  opts?: { speak?: string; buttonId?: string; mulberryFile?: string },
): AacRoutineWord => ({
  id,
  label,
  emoji,
  speak: opts?.speak ?? label,
  buttonId: opts?.buttonId,
  mulberryFile: opts?.mulberryFile,
})

/** Built-in routine Topic packs — open from Topics without rearranging core. */
export const AAC_ROUTINE_PACKS: AacRoutinePack[] = [
  {
    id: 'morning',
    title: 'Morning',
    emoji: '🌅',
    blurb: 'Wake-up, get ready, breakfast — fringe only.',
    words: [
      w('rt-m-morning', 'Good morning', '🌅', { speak: 'Good morning' }),
      w('rt-m-bathroom', 'Bathroom', '🚻', { buttonId: 'bathroom', mulberryFile: 'toilets.svg' }),
      w('rt-m-wash', 'Wash hands', '🧼', { speak: 'wash hands' }),
      w('rt-m-clothes', 'Clothes', '👕', { speak: 'clothes on' }),
      w('rt-m-breakfast', 'Breakfast', '🥣', { mulberryFile: 'cereal.svg' }),
      w('rt-m-eat', 'Eat', '🍽️', { buttonId: 'eat', mulberryFile: 'eat_,_to.svg' }),
      w('rt-m-brush', 'Brush teeth', '🪥', { speak: 'brush teeth', mulberryFile: 'toothbrush.svg' }),
      w('rt-m-shoes', 'Shoes', '👟'),
      w('rt-m-coat', 'Coat', '🧥', { mulberryFile: 'coat.svg' }),
      w('rt-m-ready', 'Ready', '✅', { speak: 'I am ready' }),
      w('rt-m-bus', 'Bus', '🚌', { mulberryFile: 'bus.svg' }),
      w('rt-m-school', 'School', '🏫', { mulberryFile: 'school.svg' }),
      w('rt-m-help', 'Help', '🆘', { buttonId: 'help', mulberryFile: 'help_,_to.svg' }),
      w('rt-m-more', 'More', '➕', { buttonId: 'more', mulberryFile: 'more.svg' }),
      w('rt-m-done', 'All done', '✅', { buttonId: 'alldone', speak: 'all done', mulberryFile: 'finish.svg' }),
    ],
  },
  {
    id: 'school',
    title: 'School',
    emoji: '🏫',
    blurb: 'Classroom, recess, teacher — fringe only.',
    words: [
      w('rt-s-teacher', 'Teacher', '👩‍🏫', { buttonId: 'teacher', mulberryFile: 'teacher_1a.svg' }),
      w('rt-s-friend', 'Friend', '🙂', { buttonId: 'friend' }),
      w('rt-s-school', 'School', '🏫', { mulberryFile: 'school.svg' }),
      w('rt-s-work', 'Work', '📗', { speak: 'work' }),
      w('rt-s-book', 'Book', '📖', { mulberryFile: 'communication_book.svg' }),
      w('rt-s-pencil', 'Pencil', '✏️', { mulberryFile: 'pencil.svg' }),
      w('rt-s-recess', 'Recess', '⛹️', { speak: 'recess' }),
      w('rt-s-line', 'Line up', '🧍', { speak: 'line up' }),
      w('rt-s-lunch', 'Lunch', '🥪', { mulberryFile: 'lunch_1.svg' }),
      w('rt-s-bathroom', 'Bathroom', '🚻', { buttonId: 'bathroom', mulberryFile: 'toilets.svg' }),
      w('rt-s-quiet', 'Quiet', '🤫', { mulberryFile: 'quiet.svg' }),
      w('rt-s-help', 'Help', '🆘', { buttonId: 'help', mulberryFile: 'help_,_to.svg' }),
      w('rt-s-finished', "I'm finished", '✅', { speak: "I'm finished", mulberryFile: 'finish.svg' }),
      w('rt-s-break', 'Break', '⏸️', { buttonId: 'break', mulberryFile: 'break_,_to.svg' }),
      w('rt-s-home', 'Home', '🏠', { mulberryFile: 'house.svg' }),
    ],
  },
  {
    id: 'meal',
    title: 'Meal',
    emoji: '🍽️',
    blurb: 'Hungry, drinks, favorites — fringe only.',
    words: [
      w('rt-e-hungry', 'Hungry', '😋', { buttonId: 'hungry', mulberryFile: 'hungry.svg' }),
      w('rt-e-thirsty', 'Thirsty', '🥤', { buttonId: 'thirsty', mulberryFile: 'thirsty.svg' }),
      w('rt-e-eat', 'Eat', '🍽️', { buttonId: 'eat', mulberryFile: 'eat_,_to.svg' }),
      w('rt-e-drink', 'Drink', '🥛', { buttonId: 'drink', mulberryFile: 'drink_2_,_to.svg' }),
      w('rt-e-water', 'Water', '💧', { buttonId: 'water', mulberryFile: 'water.svg' }),
      w('rt-e-milk', 'Milk', '🥛', { mulberryFile: 'milk.svg' }),
      w('rt-e-juice', 'Juice', '🧃', { mulberryFile: 'apple_juice.svg' }),
      w('rt-e-apple', 'Apple', '🍎', { buttonId: 'apple', mulberryFile: 'apple.svg' }),
      w('rt-e-banana', 'Banana', '🍌', { mulberryFile: 'banana.svg' }),
      w('rt-e-pizza', 'Pizza', '🍕', { mulberryFile: 'pizza.svg' }),
      w('rt-e-snack', 'Snack', '🍪', { buttonId: 'snack', mulberryFile: 'biscuits.svg' }),
      w('rt-e-more', 'More', '➕', { buttonId: 'more', mulberryFile: 'more.svg' }),
      w('rt-e-like', 'I like it', '👍', { speak: 'I like it' }),
      w('rt-e-dont', "I don't like it", '👎', { speak: "I don't like it" }),
      w('rt-e-done', 'All done', '✅', { buttonId: 'alldone', speak: 'all done', mulberryFile: 'finish.svg' }),
    ],
  },
  {
    id: 'bedtime',
    title: 'Bedtime',
    emoji: '🌙',
    blurb: 'Pajamas, story, sleep — fringe only.',
    words: [
      w('rt-b-pajamas', 'Pajamas', '👕', { speak: 'pajamas', mulberryFile: 'pyjamas.svg' }),
      w('rt-b-brush', 'Brush teeth', '🪥', { speak: 'brush teeth', mulberryFile: 'toothbrush.svg' }),
      w('rt-b-bath', 'Bath', '🛁', { speak: 'bath' }),
      w('rt-b-story', 'Story', '📖', { speak: 'story', mulberryFile: 'communication_book.svg' }),
      w('rt-b-bed', 'Bed', '🛏️', { mulberryFile: 'single_bed.svg' }),
      w('rt-b-blanket', 'Blanket', '🧸', { mulberryFile: 'blanket.svg' }),
      w('rt-b-hug', 'Hug', '🤗', { mulberryFile: 'hug_,_to.svg' }),
      w('rt-b-light', 'Lights off', '💡', { speak: 'lights off' }),
      w('rt-b-quiet', 'Quiet', '🤫', { mulberryFile: 'quiet.svg' }),
      w('rt-b-water', 'Water', '💧', { buttonId: 'water', mulberryFile: 'water.svg' }),
      w('rt-b-mom', 'Mom', '👩', { buttonId: 'mom', mulberryFile: 'mum_parent.svg' }),
      w('rt-b-dad', 'Dad', '👨', { buttonId: 'dad', mulberryFile: 'dad_parent.svg' }),
      w('rt-b-sleep', 'Sleep', '😴', { mulberryFile: 'sleep_male_,_to.svg' }),
      w('rt-b-night', 'Good night', '🌙', { speak: 'Good night' }),
    ],
  },
]

export function routinePackById(id: string | null | undefined): AacRoutinePack | undefined {
  if (!id) return undefined
  return AAC_ROUTINE_PACKS.find((p) => p.id === id)
}
