/**
 * Adult quick-phrase banks for keyboard / literate mode.
 * Offline only — medical, workplace, social, small talk.
 * Spoken via TTS or banked clips; never uploaded.
 */

export const AAC_QUICK_PHRASE_BANK_IDS = [
  'medical',
  'workplace',
  'social',
  'small-talk',
] as const

export type AacQuickPhraseBankId = (typeof AAC_QUICK_PHRASE_BANK_IDS)[number]

export type AacQuickPhrase = {
  id: string
  label: string
  speak: string
}

export type AacQuickPhraseBank = {
  id: AacQuickPhraseBankId
  label: string
  blurb: string
  phrases: AacQuickPhrase[]
}

export const AAC_QUICK_PHRASE_BANKS: AacQuickPhraseBank[] = [
  {
    id: 'medical',
    label: 'Medical',
    blurb: 'Clinic, pharmacy, and body needs.',
    phrases: [
      { id: 'med-pain', label: 'I am in pain', speak: 'I am in pain.' },
      { id: 'med-help', label: 'I need help', speak: 'I need help.' },
      { id: 'med-allergy', label: 'I have an allergy', speak: 'I have an allergy.' },
      { id: 'med-meds', label: 'I need my medicine', speak: 'I need my medicine.' },
      { id: 'med-bathroom', label: 'I need the bathroom', speak: 'I need the bathroom.' },
      { id: 'med-wait', label: 'Please wait', speak: 'Please wait.' },
      { id: 'med-understand', label: 'I understand', speak: 'I understand.' },
      { id: 'med-repeat', label: 'Please say that again', speak: 'Please say that again.' },
    ],
  },
  {
    id: 'workplace',
    label: 'Workplace',
    blurb: 'Meetings, breaks, and coworkers.',
    phrases: [
      { id: 'work-break', label: 'I need a break', speak: 'I need a break.' },
      { id: 'work-meeting', label: 'I have a meeting', speak: 'I have a meeting.' },
      { id: 'work-email', label: 'Please email me', speak: 'Please email me.' },
      { id: 'work-later', label: 'Can we talk later?', speak: 'Can we talk later?' },
      { id: 'work-agree', label: 'I agree', speak: 'I agree.' },
      { id: 'work-clarify', label: 'Can you clarify?', speak: 'Can you clarify?' },
      { id: 'work-done', label: 'I am finished', speak: 'I am finished.' },
      { id: 'work-help', label: 'I need support', speak: 'I need support.' },
    ],
  },
  {
    id: 'social',
    label: 'Social',
    blurb: 'Friends, family, and community.',
    phrases: [
      { id: 'soc-hello', label: 'Hello', speak: 'Hello.' },
      { id: 'soc-how', label: 'How are you?', speak: 'How are you?' },
      { id: 'soc-thanks', label: 'Thank you', speak: 'Thank you.' },
      { id: 'soc-sorry', label: 'I am sorry', speak: 'I am sorry.' },
      { id: 'soc-miss', label: 'I miss you', speak: 'I miss you.' },
      { id: 'soc-love', label: 'I love you', speak: 'I love you.' },
      { id: 'soc-bye', label: 'Goodbye', speak: 'Goodbye.' },
      { id: 'soc-fun', label: 'That was fun', speak: 'That was fun.' },
    ],
  },
  {
    id: 'small-talk',
    label: 'Small talk',
    blurb: 'Everyday chat without clutter.',
    phrases: [
      { id: 'st-weather', label: 'Nice weather today', speak: 'Nice weather today.' },
      { id: 'st-weekend', label: 'How was your weekend?', speak: 'How was your weekend?' },
      { id: 'st-busy', label: 'I have been busy', speak: 'I have been busy.' },
      { id: 'st-good', label: 'I am doing well', speak: 'I am doing well.' },
      { id: 'st-tired', label: 'I am a bit tired', speak: 'I am a bit tired.' },
      { id: 'st-plans', label: 'Any plans today?', speak: 'Any plans today?' },
      { id: 'st-see', label: 'Nice to see you', speak: 'Nice to see you.' },
      { id: 'st-take-care', label: 'Take care', speak: 'Take care.' },
    ],
  },
]

export function getQuickPhraseBank(id: AacQuickPhraseBankId): AacQuickPhraseBank {
  return AAC_QUICK_PHRASE_BANKS.find((b) => b.id === id) ?? AAC_QUICK_PHRASE_BANKS[0]
}

export function normalizeQuickPhraseBankId(
  raw: string | null | undefined,
): AacQuickPhraseBankId {
  if (raw && (AAC_QUICK_PHRASE_BANK_IDS as readonly string[]).includes(raw)) {
    return raw as AacQuickPhraseBankId
  }
  return 'social'
}
