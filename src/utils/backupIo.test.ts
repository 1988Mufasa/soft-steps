import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const downloadText = vi.fn<(filename: string, text: string, mime?: string) => void>()
const isNativePlatform = vi.fn<() => boolean>(() => false)
const writeFile = vi.fn<(opts: unknown) => Promise<Record<string, never>>>(async () => ({}))
const getUri = vi.fn<(opts: unknown) => Promise<{ uri: string }>>(async () => ({
  uri: 'file:///cache/soft-steps.softsteps-backup',
}))
const share = vi.fn<(opts: unknown) => Promise<Record<string, never>>>(async () => ({}))

vi.mock('./backup', async () => {
  const actual = await vi.importActual<typeof import('./backup')>('./backup')
  return {
    ...actual,
    downloadText: (filename: string, text: string, mime?: string) =>
      downloadText(filename, text, mime),
  }
})

vi.mock('@capacitor/core', () => ({
  registerPlugin: () => ({}),
  Capacitor: {
    isNativePlatform: () => isNativePlatform(),
    getPlatform: () => (isNativePlatform() ? 'ios' : 'web'),
  },
}))

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: {
    writeFile: (opts: unknown) => writeFile(opts),
    getUri: (opts: unknown) => getUri(opts),
  },
}))

vi.mock('@capacitor/share', () => ({
  Share: {
    share: (opts: unknown) => share(opts),
  },
}))

import {
  BACKUP_FILE_ACCEPT,
  shareEncryptedBackupFile,
} from './backupIo'
import { BACKUP_FILE_EXTENSION, BACKUP_MIME } from './backup'

describe('backupIo shareEncryptedBackupFile', () => {
  beforeEach(() => {
    downloadText.mockReset()
    writeFile.mockClear()
    getUri.mockClear()
    share.mockReset()
    share.mockResolvedValue({})
    writeFile.mockResolvedValue({})
    getUri.mockResolvedValue({ uri: 'file:///cache/soft-steps.softsteps-backup' })
    isNativePlatform.mockReturnValue(false)
  })

  afterEach(() => {
    isNativePlatform.mockReturnValue(false)
  })

  it('downloads on web and appends .softsteps-backup when missing', async () => {
    const body = JSON.stringify({ format: 'softsteps-backup', encrypted: true })
    const result = await shareEncryptedBackupFile(body, 'pilot-board')

    expect(result).toEqual({
      ok: true,
      method: 'download',
      filename: `pilot-board${BACKUP_FILE_EXTENSION}`,
    })
    expect(downloadText).toHaveBeenCalledTimes(1)
    expect(downloadText).toHaveBeenCalledWith(
      `pilot-board${BACKUP_FILE_EXTENSION}`,
      body,
      BACKUP_MIME,
    )
    expect(writeFile).not.toHaveBeenCalled()
    expect(BACKUP_FILE_ACCEPT).toContain(BACKUP_FILE_EXTENSION)
    expect(BACKUP_FILE_ACCEPT).toContain(BACKUP_MIME)
  })

  it('keeps an already-correct backup filename on web', async () => {
    const name = `soft-steps-backup${BACKUP_FILE_EXTENSION}`
    const result = await shareEncryptedBackupFile('{"ok":true}', name)
    expect(result).toEqual({ ok: true, method: 'download', filename: name })
    expect(downloadText).toHaveBeenCalledWith(name, '{"ok":true}', BACKUP_MIME)
  })

  it('writes UTF-8 to cache and opens the OS share sheet on native', async () => {
    isNativePlatform.mockReturnValue(true)
    const contents = '{"v":3,"ciphertext":"abc"}'
    const result = await shareEncryptedBackupFile(contents, 'device-export')

    expect(result).toEqual({
      ok: true,
      method: 'share',
      filename: `device-export${BACKUP_FILE_EXTENSION}`,
    })
    expect(writeFile).toHaveBeenCalled()
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'file:///cache/soft-steps.softsteps-backup',
        title: expect.stringMatching(/encrypted backup/i),
      }),
    )
    expect(downloadText).not.toHaveBeenCalled()
  })

  it('falls back to base64 write when UTF-8 encoding is unsupported', async () => {
    isNativePlatform.mockReturnValue(true)
    writeFile
      .mockRejectedValueOnce(new Error('Encoding unsupported'))
      .mockResolvedValueOnce({})

    const contents = '{"fallback":"b64"}'
    const result = await shareEncryptedBackupFile(contents, 'b64-write')
    expect(result).toEqual({
      ok: true,
      method: 'share',
      filename: `b64-write${BACKUP_FILE_EXTENSION}`,
    })
    expect(writeFile).toHaveBeenCalledTimes(2)
    const secondWrite = writeFile.mock.calls[1]?.[0] as { data?: string; encoding?: string }
    expect(secondWrite?.encoding).toBeUndefined()
    expect(typeof secondWrite?.data).toBe('string')
    expect(secondWrite?.data).not.toBe(contents)
    expect(share).toHaveBeenCalled()
  })

  it('falls back to download when the share sheet fails', async () => {
    isNativePlatform.mockReturnValue(true)
    share.mockRejectedValueOnce(new Error('Share cancelled'))

    const result = await shareEncryptedBackupFile('{"x":1}', 'fallback')
    expect(result).toEqual({
      ok: true,
      method: 'download',
      filename: `fallback${BACKUP_FILE_EXTENSION}`,
    })
    expect(downloadText).toHaveBeenCalledWith(
      `fallback${BACKUP_FILE_EXTENSION}`,
      '{"x":1}',
      BACKUP_MIME,
    )
  })

  it('returns ok:false when share and download both fail', async () => {
    isNativePlatform.mockReturnValue(true)
    share.mockRejectedValueOnce(new Error('Share cancelled'))
    downloadText.mockImplementationOnce(() => {
      throw new Error('download blocked')
    })

    const result = await shareEncryptedBackupFile('{"x":1}', 'both-fail')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/Share cancelled/)
  })
})
