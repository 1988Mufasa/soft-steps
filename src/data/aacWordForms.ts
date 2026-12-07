/**
 * Common AAC word-form popups (tenses / plurals) for press-and-hold.
 * Keeps the main board uncluttered while giving SLPs grammar options.
 * EN + ES tables — boardLang selects which set to show.
 */

import type { AacBoardLang } from './aacI18n'

const FORMS_EN: Record<string, string[]> = {
  want: ['want', 'wants', 'wanted', 'wanting'],
  need: ['need', 'needs', 'needed', 'needing'],
  help: ['help', 'helps', 'helped', 'helping'],
  stop: ['stop', 'stops', 'stopped', 'stopping'],
  go: ['go', 'goes', 'went', 'going'],
  more: ['more'],
  look: ['look', 'looks', 'looked', 'looking'],
  like: ['like', 'likes', 'liked', 'liking'],
  play: ['play', 'plays', 'played', 'playing'],
  eat: ['eat', 'eats', 'ate', 'eating'],
  drink: ['drink', 'drinks', 'drank', 'drinking'],
  wait: ['wait', 'waits', 'waited', 'waiting'],
  listen: ['listen', 'listens', 'listened', 'listening'],
  come: ['come', 'comes', 'came', 'coming'],
  sit: ['sit', 'sits', 'sat', 'sitting'],
  walk: ['walk', 'walks', 'walked', 'walking'],
  read: ['read', 'reads', 'reading'],
  snack: ['snack', 'snacks'],
  friend: ['friend', 'friends'],
  // Common core / fringe ids
  i: ['I', 'me', 'my', 'mine'],
  you: ['you', 'your', 'yours'],
  it: ['it', 'its'],
  that: ['that', 'those'],
  this: ['this', 'these'],
  not: ['not', "don't", "doesn't", "didn't"],
  yes: ['yes'],
  no: ['no'],
  finished: ['finished', 'all done', 'done'],
  all_done: ['all done', 'finished', 'done'],
}

/** Spanish morphology for the same motor-planning button ids / common labels. */
const FORMS_ES: Record<string, string[]> = {
  want: ['quiero', 'quiere', 'queremos', 'quería'],
  need: ['necesito', 'necesita', 'necesitamos', 'necesitaba'],
  help: ['ayuda', 'ayúdame', 'ayudar', 'ayudó'],
  stop: ['para', 'paren', 'parar', 'paré'],
  go: ['voy', 'va', 'vamos', 'fue', 'ir'],
  more: ['más'],
  look: ['mira', 'miren', 'mirar', 'miró'],
  like: ['me gusta', 'le gusta', 'nos gusta', 'gustó'],
  play: ['juego', 'juega', 'juguemos', 'jugué'],
  eat: ['como', 'come', 'comemos', 'comí'],
  drink: ['bebo', 'bebe', 'bebemos', 'bebí'],
  wait: ['espera', 'esperen', 'esperar', 'esperé'],
  listen: ['escucha', 'escucha', 'escuchar', 'escuché'],
  come: ['ven', 'viene', 'vengan', 'vino'],
  sit: ['siéntate', 'siéntense', 'sentarse', 'senté'],
  walk: ['camino', 'camina', 'caminemos', 'caminé'],
  read: ['leo', 'lee', 'leamos', 'leí'],
  snack: ['bocadillo', 'bocadillos'],
  friend: ['amigo', 'amiga', 'amigos', 'amigas'],
  i: ['yo', 'me', 'mi', 'mío', 'mía'],
  you: ['tú', 'te', 'tu', 'usted'],
  it: ['eso', 'lo', 'la'],
  that: ['eso', 'esa', 'esos', 'esas'],
  this: ['esto', 'esta', 'estos', 'estas'],
  not: ['no', 'nunca'],
  yes: ['sí'],
  no: ['no'],
  finished: ['terminado', 'ya', 'listo'],
  all_done: ['ya terminé', 'listo', 'terminé'],
  quiero: ['quiero', 'quiere', 'queremos', 'quería'],
  necesito: ['necesito', 'necesita', 'necesitamos'],
  ayuda: ['ayuda', 'ayúdame', 'ayudar'],
  mas: ['más'],
  mira: ['mira', 'miren', 'mirar'],
}

function lookup(table: Record<string, string[]>, id: string, label: string): string[] {
  const key = id.toLowerCase().replace(/[^a-z0-9_]/g, '')
  const fromId = table[key]
  if (fromId?.length) return fromId
  const labelKey = label
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '')
  const fromLabel = table[labelKey]
  if (fromLabel?.length) return fromLabel
  return []
}

/** Returns alternate forms for a button id/label for the active board language. */
export function wordFormsFor(
  id: string,
  label: string,
  lang: AacBoardLang = 'en',
): string[] {
  if (lang === 'es') {
    const es = lookup(FORMS_ES, id, label)
    if (es.length) return es
  }
  return lookup(FORMS_EN, id, label)
}
