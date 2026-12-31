/** What each unencrypted export carries, shown before it leaves the device. */

export type PlaintextExportKind =
  | 'device-package'
  | 'board-json'
  | 'admin-json'
  | 'folder-qr'
  | 'print-board'
  | 'week-summary'
  | 'iep-pdf'

export type PlaintextExportSpec = {
  title: string
  /** What the reader of the file can see. */
  contents: string
  confirmLabel: string
}

const BOARD_CONTENTS =
  'custom words and phrases, names on buttons, recent spoken phrases, photos, and voice recordings'

export const PLAINTEXT_EXPORTS: Record<PlaintextExportKind, PlaintextExportSpec> = {
  'device-package': {
    title: 'Board + progress file is not encrypted',
    contents: `Anyone who opens this file can read ${BOARD_CONTENTS}, plus mastered words and phrases.`,
    confirmLabel: 'Download unencrypted file',
  },
  'board-json': {
    title: 'Board file is not encrypted',
    contents: `Anyone who opens this file can read ${BOARD_CONTENTS}.`,
    confirmLabel: 'Download unencrypted file',
  },
  'admin-json': {
    title: 'Board-only file is not encrypted',
    contents: `Anyone who opens this file can read ${BOARD_CONTENTS}.`,
    confirmLabel: 'Download unencrypted file',
  },
  'folder-qr': {
    title: 'Folder QR is not encrypted',
    contents:
      'Anyone who scans or photographs this QR code can read the folder’s words, names, and phrases, and any short audio included.',
    confirmLabel: 'Show QR code',
  },
  'print-board': {
    title: 'Printed board is not protected',
    contents:
      'The printout or saved PDF shows every visible word on the board, including custom words and names. Anyone with the copy can read it.',
    confirmLabel: 'Print anyway',
  },
  'week-summary': {
    title: 'Week summary is not encrypted',
    contents:
      'Anyone who opens this text can read the profile name and this week’s check-in feelings and needs. Check-in sentences are left out.',
    confirmLabel: 'Export unencrypted summary',
  },
  'iep-pdf': {
    title: 'Progress PDF is not encrypted',
    contents:
      'Anyone who opens this PDF can read the profile name and communication counts. Search words are left out.',
    confirmLabel: 'Download unencrypted PDF',
  },
}

export const ENCRYPTED_ALTERNATIVE_COPY =
  'To move a board with personal or health-related content, use an encrypted .softsteps-backup from Grown-ups → Backup & restore. It needs a passphrase to open.'

export const ENCRYPTED_BACKUP_PATH = '/parent/dashboard#encrypted-backup'
export const ENCRYPTED_BACKUP_ANCHOR = 'encrypted-backup'
