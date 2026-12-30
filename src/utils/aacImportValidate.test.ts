import { describe, expect, it } from 'vitest'
import { createDefaultAacLibrary } from '../data/aacPresets'
import { parseAacBoardFile, buildAacBoardExport } from './aacBoardTransfer'
import {
  AAC_IMPORT_MAX_LABEL_CHARS,
  validateAacLibraryImport,
  validateFolderTransfer,
} from './aacImportValidate'
import { parseQrText } from './aacQrTransfer'

describe('AAC import schema caps', () => {
  it('accepts a default library and a board export', () => {
    const library = createDefaultAacLibrary()
    expect(validateAacLibraryImport(library)).toBe(true)
    expect(parseAacBoardFile(buildAacBoardExport(library))).toBeTruthy()
  })

  it('rejects missing button id/label and oversized labels', () => {
    const library = createDefaultAacLibrary()
    expect(
      validateAacLibraryImport({
        ...library,
        buttons: [{ ...library.buttons[0]!, id: '', label: 'Hi' }],
      }),
    ).toBe(false)
    expect(
      validateAacLibraryImport({
        ...library,
        buttons: [{ ...library.buttons[0]!, label: 'x'.repeat(AAC_IMPORT_MAX_LABEL_CHARS + 1) }],
      }),
    ).toBe(false)
  })

  it('parseQrText rejects missing buttons and missing folder id', () => {
    expect(
      parseQrText(
        JSON.stringify({
          kind: 'soft-steps-aac-folder',
          version: 1,
          folder: { id: 'family', title: 'Family' },
        }),
      ),
    ).toBeNull()
    expect(
      parseQrText(
        JSON.stringify({
          kind: 'soft-steps-aac-folder',
          version: 1,
          folder: { title: 'Family' },
          buttons: [],
        }),
      ),
    ).toBeNull()
  })

  it('rejects off-origin media URLs and path-like mulberry filenames', () => {
    const library = createDefaultAacLibrary()
    expect(
      validateAacLibraryImport({
        ...library,
        buttons: [
          {
            ...library.buttons[0]!,
            photoDataUrl: 'https://evil.example/kid.png',
          },
        ],
      }),
    ).toBe(false)
    expect(
      validateAacLibraryImport({
        ...library,
        buttons: [{ ...library.buttons[0]!, mulberryFile: '../secret.svg' }],
      }),
    ).toBe(false)
    expect(
      validateAacLibraryImport({
        ...library,
        buttons: [
          {
            ...library.buttons[0]!,
            photoDataUrl: 'data:image/png;base64,AAAA',
            mulberryFile: 'want_,_to.svg',
          },
        ],
      }),
    ).toBe(true)
  })

  it('parseQrText accepts a well-formed folder transfer', () => {
    const parsed = parseQrText(
      JSON.stringify({
        kind: 'soft-steps-aac-folder',
        version: 1,
        folder: { id: 'family', title: 'Family' },
        buttons: [{ id: 'mom', label: 'Mom' }],
      }),
    )
    expect(parsed && 'folder' in parsed && parsed.folder.id).toBe('family')
    expect(validateFolderTransfer(parsed)).toBeTruthy()
  })
})
