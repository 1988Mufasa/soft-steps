import { expectSystemDialog } from '../security/backgroundSession'
import {
  coreButtonsInViewport,
  fringeCategories,
  buttonsForCategory,
  type AacLibrary,
} from '../data/aacPresets'

const PRINT_ROOT_ID = 'aac-print-root'
const PRINTING_CLASS = 'is-printing-board'

/**
 * Print a low-tech AAC board from the current page. Staying in the same page
 * avoids pop-up blockers and keeps the grown-up session through the print dialog.
 */
export function printAacBoard(library: AacLibrary) {
  const core = coreButtonsInViewport(library).filter((b) => !b.masked)
  const folders = fringeCategories(library)
  const rows = [
    '<h1>Soft Steps — Talk board (low-tech backup)</h1>',
    `<p>Printed ${new Date().toLocaleString()} · Mulberry Symbols © Steve Lee (CC BY-SA 4.0) where used</p>`,
    '<h2>Core</h2>',
    '<div class="grid">',
    ...core.map(
      (b) =>
        `<div class="tile"><div class="emoji">${escapeHtml(b.emoji)}</div><div class="label">${escapeHtml(b.label)}</div></div>`,
    ),
    '</div>',
  ]
  for (const folder of folders) {
    const words = buttonsForCategory(library, folder.id)
    if (!words.length) continue
    rows.push(`<h2>${escapeHtml(folder.emoji)} ${escapeHtml(folder.title)}</h2>`)
    rows.push('<div class="grid">')
    for (const b of words) {
      rows.push(
        `<div class="tile"><div class="emoji">${escapeHtml(b.emoji)}</div><div class="label">${escapeHtml(b.label)}</div></div>`,
      )
    }
    rows.push('</div>')
  }
  document.getElementById(PRINT_ROOT_ID)?.remove()
  const root = document.createElement('div')
  root.id = PRINT_ROOT_ID
  root.innerHTML = rows.join('\n')
  document.body.appendChild(root)
  document.body.classList.add(PRINTING_CLASS)

  const cleanup = () => {
    window.removeEventListener('afterprint', cleanup)
    root.remove()
    document.body.classList.remove(PRINTING_CLASS)
  }
  window.addEventListener('afterprint', cleanup)
  expectSystemDialog()
  try {
    window.print()
    return true
  } catch {
    cleanup()
    return false
  }
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
