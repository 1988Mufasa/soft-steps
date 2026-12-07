/**
 * Bilingual EN↔ES labels for Soft Steps AAC.
 * Same motor-planning ids/slots — only spoken/printed labels swap.
 */

export type AacBoardLang = 'en' | 'es'

/** Core + common fringe translations keyed by button id (never moves slots). */
export const AAC_ES_BY_ID: Record<string, { label: string; speak: string }> = {
  i: { label: 'Yo', speak: 'yo' },
  want: { label: 'Quiero', speak: 'quiero' },
  alldone: { label: 'Ya terminé', speak: 'ya terminé' },
  help: { label: 'Ayuda', speak: 'ayuda' },
  open: { label: 'Abrir', speak: 'abrir' },
  more: { label: 'Más', speak: 'más' },
  potty: { label: 'Baño', speak: 'baño' },
  go: { label: 'Ir', speak: 'ir' },
  eat: { label: 'Comer', speak: 'comer' },
  no: { label: 'No', speak: 'no' },
  stop: { label: 'Parar', speak: 'parar' },
  play: { label: 'Jugar', speak: 'jugar' },
  chewy: { label: 'Masticable', speak: 'masticable' },
  yes: { label: 'Sí', speak: 'sí' },
  you: { label: 'Tú', speak: 'tú' },
  me: { label: 'Mí', speak: 'mí' },
  my: { label: 'Mi', speak: 'mi' },
  need: { label: 'Necesito', speak: 'necesito' },
  look: { label: 'Mira', speak: 'mira' },
  like: { label: 'Me gusta', speak: 'me gusta' },
  drink: { label: 'Beber', speak: 'beber' },
  bathroom: { label: 'Baño', speak: 'baño' },
  wait: { label: 'Espera', speak: 'espera' },
  please: { label: 'Por favor', speak: 'por favor' },
  thankyou: { label: 'Gracias', speak: 'gracias' },
  happy: { label: 'Feliz', speak: 'feliz' },
  sad: { label: 'Triste', speak: 'triste' },
  'lists-folder': { label: 'Listas', speak: 'listas de palabras' },
  'personal-folder': { label: 'Personal', speak: 'personal' },
  'actions-folder': { label: 'Acciones', speak: 'acciones' },
}

export function resolveAacLabel(
  btn: { id: string; label: string; speak?: string },
  lang: AacBoardLang,
): { label: string; speak: string } {
  if (lang === 'es') {
    const t = AAC_ES_BY_ID[btn.id]
    if (t) return t
  }
  return { label: btn.label, speak: (btn.speak || btn.label).trim() }
}

export const FLOOR_HOLD_PHRASES: {
  id: string
  emoji: string
  en: { label: string; speak: string }
  es: { label: string; speak: string }
}[] = [
  {
    id: 'hold-on',
    emoji: '✋',
    en: { label: 'Hold on', speak: 'Hold on' },
    es: { label: 'Espera', speak: 'Espera un momento' },
  },
  {
    id: 'wait',
    emoji: '⏳',
    en: { label: 'Wait', speak: 'Wait' },
    es: { label: 'Aguarda', speak: 'Aguarda' },
  },
  {
    id: 'something',
    emoji: '💬',
    en: { label: 'I have something', speak: 'I have something to say' },
    es: { label: 'Tengo algo', speak: 'Tengo algo que decir' },
  },
]

export const REPAIR_PHRASES: {
  id: string
  emoji: string
  en: { label: string; speak: string }
  es: { label: string; speak: string }
}[] = [
  {
    id: 'not-meant',
    emoji: '↩️',
    en: { label: "That's not what I meant", speak: "That's not what I meant" },
    es: { label: 'No era eso', speak: 'No era eso lo que quise decir' },
  },
  {
    id: 'listen-again',
    emoji: '🔁',
    en: { label: 'Listen again', speak: 'Please listen again' },
    es: { label: 'Escucha otra vez', speak: 'Por favor escucha otra vez' },
  },
  {
    id: 'joking',
    emoji: '😄',
    en: { label: "I'm joking", speak: "I'm joking" },
    es: { label: 'Estoy bromeando', speak: 'Estoy bromeando' },
  },
]
