/**
 * Bilingual EN↔ES labels for Soft Steps AAC.
 * Same motor-planning ids/slots — only spoken/printed labels swap.
 */

export type AacBoardLang = 'en' | 'es'

/** Core + fringe + QuickFires + peer packs — keyed by button id (never moves slots). */
export const AAC_ES_BY_ID: Record<string, { label: string; speak: string }> = {
  // Core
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
  'lists-folder': { label: 'Listas', speak: 'listas de palabras' },
  'personal-folder': { label: 'Personal', speak: 'personal' },
  'actions-folder': { label: 'Acciones', speak: 'acciones' },

  // More core
  yes: { label: 'Sí', speak: 'sí' },
  you: { label: 'Tú', speak: 'tú' },
  me: { label: 'Yo', speak: 'yo' },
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

  // Feelings
  mad: { label: 'Enojado', speak: 'enojado' },
  scared: { label: 'Asustado', speak: 'asustado' },
  tired: { label: 'Cansado', speak: 'cansado' },
  hurt: { label: 'Me duele', speak: 'me duele' },
  good: { label: 'Bien', speak: 'bien' },
  bad: { label: 'Mal', speak: 'mal' },
  excited: { label: 'Emocionado', speak: 'emocionado' },
  calm: { label: 'Tranquilo', speak: 'tranquilo' },

  // Food
  water: { label: 'Agua', speak: 'agua' },
  snack: { label: 'Merienda', speak: 'merienda' },
  hungry: { label: 'Hambre', speak: 'tengo hambre' },
  thirsty: { label: 'Sed', speak: 'tengo sed' },
  juice: { label: 'Jugo', speak: 'jugo' },
  milk: { label: 'Leche', speak: 'leche' },
  apple: { label: 'Manzana', speak: 'manzana' },
  lunch: { label: 'Almuerzo', speak: 'almuerzo' },

  // People
  mom: { label: 'Mamá', speak: 'mamá' },
  dad: { label: 'Papá', speak: 'papá' },
  grandma: { label: 'Abuela', speak: 'abuela' },
  grandpa: { label: 'Abuelo', speak: 'abuelo' },
  pet: { label: 'Mascota', speak: 'mascota' },
  teacher: { label: 'Maestra', speak: 'maestra' },
  friend: { label: 'Amigo', speak: 'amigo' },
  aide: { label: 'Ayudante', speak: 'ayudante' },

  // Places
  school: { label: 'Escuela', speak: 'escuela' },
  park: { label: 'Parque', speak: 'parque' },
  outside: { label: 'Afuera', speak: 'afuera' },
  car: { label: 'Carro', speak: 'carro' },
  bed: { label: 'Cama', speak: 'cama' },
  class: { label: 'Salón', speak: 'salón de clase' },
  'home-place': { label: 'Casa', speak: 'casa' },
  recess: { label: 'Recreo', speak: 'recreo' },
  bus: { label: 'Autobús', speak: 'autobús' },

  // Toys / family
  sippy: { label: 'Vaso', speak: 'vaso' },
  'favorite-toy': { label: 'Mi juguete', speak: 'mi juguete' },
  tablet: { label: 'Tableta', speak: 'tableta' },
  ball: { label: 'Pelota', speak: 'pelota' },
  blocks: { label: 'Bloques', speak: 'bloques' },
  'book-play': { label: 'Libro', speak: 'libro' },
  backpack: { label: 'Mochila', speak: 'mochila' },
  pencil: { label: 'Lápiz', speak: 'lápiz' },

  // Needs / body
  break: { label: 'Descanso', speak: 'necesito un descanso' },
  quiet: { label: 'Silencio', speak: 'silencio' },
  sick: { label: 'Enfermo', speak: 'enfermo' },
  space: { label: 'Espacio', speak: 'necesito espacio' },
  hug: { label: 'Abrazo', speak: 'abrazo' },
  ouch: { label: 'Ay', speak: 'ay me duele' },
  tummy: { label: 'Barriga', speak: 'mi barriga' },
  head: { label: 'Cabeza', speak: 'mi cabeza' },

  // Actions
  listen: { label: 'Escucha', speak: 'escucha' },
  come: { label: 'Ven', speak: 'ven' },
  sit: { label: 'Siéntate', speak: 'siéntate' },
  walk: { label: 'Camina', speak: 'camina' },
  read: { label: 'Leer', speak: 'leer' },
  music: { label: 'Música', speak: 'música' },
  'recess-play': { label: 'Jugar afuera', speak: 'jugar afuera' },

  // Signs (same spoken words)
  'sign-more': { label: 'Más (seña)', speak: 'más' },
  'sign-help': { label: 'Ayuda (seña)', speak: 'ayuda' },
  'sign-alldone': { label: 'Ya terminé (seña)', speak: 'ya terminé' },
  'sign-want': { label: 'Quiero (seña)', speak: 'quiero' },

  // QuickFires
  'qf-yes': { label: 'Sí', speak: 'sí' },
  'qf-no': { label: 'No', speak: 'no' },
  'qf-please': { label: 'Por favor', speak: 'por favor' },
  'qf-thanks': { label: 'Gracias', speak: 'gracias' },
  'qf-hi': { label: 'Hola', speak: 'hola' },
  'qf-bye': { label: 'Adiós', speak: 'adiós' },
  'qf-sorry': { label: 'Lo siento', speak: 'lo siento' },
  'qf-dont-know': { label: 'No sé', speak: 'no sé' },
  'qf-wait': { label: 'Espera', speak: 'espera' },
  'qf-excuse': { label: 'Permiso', speak: 'con permiso' },
  'qf-my-turn': { label: 'Mi turno', speak: 'mi turno' },
  'qf-break': { label: 'Necesito un descanso', speak: 'necesito un descanso' },
  'qf-help-me': { label: 'Ayúdame', speak: 'ayúdame' },
  'qf-stop-it': { label: 'Para', speak: 'para por favor' },
  'qf-done': { label: 'Ya terminé', speak: 'ya terminé' },
  'qf-like': { label: 'Me gusta', speak: 'me gusta' },

  // Peer packs
  'peer-my-turn': { label: 'Mi turno', speak: 'mi turno' },
  'peer-your-turn': { label: 'Tu turno', speak: 'tu turno' },
  'peer-wait-up': { label: 'Espérame', speak: 'espérame' },
  'peer-come-on': { label: 'Vamos', speak: 'vamos' },
  'peer-that-was-fun': { label: 'Fue divertido', speak: 'fue divertido' },
  'peer-again': { label: '¡Otra vez!', speak: 'otra vez' },
  'peer-not-fair': { label: 'No es justo', speak: 'eso no es justo' },
  'peer-tag': { label: 'Tú la tienes', speak: 'tú la tienes' },
  'peer-gg': { label: 'GG', speak: 'ge ge' },
  'peer-lag': { label: 'Lag', speak: 'lag' },
  'peer-one-more': { label: 'Una más', speak: 'una partida más' },
  'peer-you-won': { label: 'Ganaste', speak: 'ganaste' },
  'peer-i-won': { label: 'Gané', speak: 'gané' },
  'peer-team': { label: 'Equipo', speak: 'hagamos equipo' },
  'peer-pause': { label: 'Pausa', speak: 'pausa' },
  'peer-no-camp': { label: 'No te escondas', speak: 'no te escondas' },
  'peer-bruh': { label: 'Bro', speak: 'bro' },
  'peer-no-way': { label: '¡No way!', speak: 'no puede ser' },
  'peer-bet': { label: 'Dale', speak: 'dale' },
  'peer-cap': { label: 'Mentira', speak: 'mentira' },
  'peer-facts': { label: 'Cierto', speak: 'cierto' },
  'peer-lol': { label: 'Jaja', speak: 'ja ja ja' },
  'peer-ikr': { label: '¿Verdad?', speak: 'verdad' },
  'peer-yikes': { label: 'Uy', speak: 'uy' },
}

export const AAC_ES_CATEGORY: Record<string, string> = {
  core: 'Núcleo',
  morecore: 'Más núcleo',
  food: 'Comida',
  family: 'Juguetes',
  places: 'Lugares',
  needs: 'Cuerpo',
  feelings: 'Sentimientos',
  people: 'Personas',
  actions: 'Acciones',
  signs: 'Señas',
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

export const REPAIR_MENU_LABEL = {
  en: 'Repair',
  es: 'Reparar',
} as const
