/**
 * Plain-language caregiver copy for auto-age (EN + ES).
 * Board language selects which set; Talk never shows these strings.
 */

import type { AacBoardLang } from './aacI18n'
import type { AgeBand } from './ageBands'
import { ageSettingLabel } from './ageBands'

export type AutoAgeCopy = {
  optInLabel: string
  optInHelp: string
  birthDateLabel: string
  birthDateHelp: string
  editHeading: string
  turnOff: string
  missingBirthDate: string
  noticeTitle: string
  noticeBody: (fromBand: AgeBand, toBand: AgeBand, years: number) => string
  noticeDismiss: string
  privacyNote: string
}

const EN: AutoAgeCopy = {
  optInLabel: 'Update age automatically on their birthday',
  optInHelp:
    'Optional. Soft Steps can move this child to the next age level on their birthday. You can turn this off anytime. Birth date stays on this device only and is not included in backups.',
  birthDateLabel: 'Birthday',
  birthDateHelp: 'Used only to update their age level. Soft Steps does not share it.',
  editHeading: 'Birthday age updates',
  turnOff: 'Turn off automatic age updates',
  missingBirthDate:
    'Automatic age updates are on, but no birthday is saved on this device. Enter a birthday below, or turn the option off.',
  noticeTitle: 'Age level updated',
  noticeBody: (fromBand, toBand, years) =>
    `Soft Steps updated this child’s age level from ${ageSettingLabel(fromBand)} to ${ageSettingLabel(toBand)} (about ${years} years old). Settings you customized were left alone. Layout and the 4×4 core did not move.`,
  noticeDismiss: 'Got it',
  privacyNote:
    'Exact birth dates stay on this device and are excluded from encrypted backups and Admin JSON (same idea as the strict-lock recovery secret).',
}

const ES: AutoAgeCopy = {
  optInLabel: 'Actualizar la edad automáticamente en su cumpleaños',
  optInHelp:
    'Opcional. Soft Steps puede pasar a este niño al siguiente nivel de edad en su cumpleaños. Puede desactivarlo cuando quiera. La fecha de nacimiento permanece solo en este dispositivo y no se incluye en las copias de seguridad.',
  birthDateLabel: 'Cumpleaños',
  birthDateHelp: 'Solo se usa para actualizar el nivel de edad. Soft Steps no la comparte.',
  editHeading: 'Actualizaciones de edad por cumpleaños',
  turnOff: 'Desactivar actualizaciones automáticas de edad',
  missingBirthDate:
    'Las actualizaciones automáticas están activas, pero no hay un cumpleaños guardado en este dispositivo. Escriba un cumpleaños abajo, o desactive la opción.',
  noticeTitle: 'Nivel de edad actualizado',
  noticeBody: (fromBand, toBand, years) =>
    `Soft Steps actualizó el nivel de edad de este niño de ${ageSettingLabel(fromBand)} a ${ageSettingLabel(toBand)} (unos ${years} años). Los ajustes que usted personalizó se mantuvieron. El diseño y el núcleo 4×4 no se movieron.`,
  noticeDismiss: 'Entendido',
  privacyNote:
    'Las fechas de nacimiento exactas permanecen en este dispositivo y se excluyen de las copias cifradas y del JSON de Admin (igual que el secreto de recuperación del bloqueo estricto).',
}

export function autoAgeCopy(lang: AacBoardLang | string | undefined): AutoAgeCopy {
  return lang === 'es' ? ES : EN
}
