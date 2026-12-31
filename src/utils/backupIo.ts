/**
 * Offline-safe backup file I/O.
 * Native: write to cache + OS share sheet (Files / AirDrop / iCloud Drive / Drive apps).
 * Web/PWA: browser download. No Soft Steps servers, no OAuth, no Drive/iCloud SDKs.
 */

import { withSystemDialog } from '../security/backgroundSession'
import { Capacitor } from '@capacitor/core'
import {
  BACKUP_FILE_EXTENSION,
  BACKUP_MIME,
  backupFilename,
  downloadText,
} from './backup'

export type BackupShareResult =
  | { ok: true; method: 'share' | 'download'; filename: string }
  | { ok: false; error: string }

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

/**
 * Save an already-encrypted backup envelope to the share sheet or Downloads.
 * `contents` must be the JSON string of SoftStepsEncryptedBackup — never plaintext.
 */
export async function shareEncryptedBackupFile(
  contents: string,
  filename = backupFilename(),
): Promise<BackupShareResult> {
  const safeName = filename.endsWith(BACKUP_FILE_EXTENSION)
    ? filename
    : `${filename}${BACKUP_FILE_EXTENSION}`

  if (!Capacitor.isNativePlatform()) {
    downloadText(safeName, contents, BACKUP_MIME)
    return { ok: true, method: 'download', filename: safeName }
  }

  try {
    const { Directory, Encoding, Filesystem } = await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')

    // Prefer UTF-8 text write; fall back to base64 if Encoding unsupported.
    let uri: string
    try {
      await Filesystem.writeFile({
        path: safeName,
        data: contents,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })
      const result = await Filesystem.getUri({
        path: safeName,
        directory: Directory.Cache,
      })
      uri = result.uri
    } catch {
      await Filesystem.writeFile({
        path: safeName,
        data: utf8ToBase64(contents),
        directory: Directory.Cache,
      })
      const result = await Filesystem.getUri({
        path: safeName,
        directory: Directory.Cache,
      })
      uri = result.uri
    }

    await withSystemDialog(() => Share.share({
      title: 'Soft Steps encrypted backup',
      text: 'Encrypted Soft Steps backup — needs your passphrase to open. Soft Steps never uploads this file.',
      url: uri,
      dialogTitle: 'Save or share encrypted backup',
    }))
    return { ok: true, method: 'share', filename: safeName }
  } catch (err) {
    // Share cancelled or plugin missing — fall back to browser-style download.
    try {
      downloadText(safeName, contents, BACKUP_MIME)
      return { ok: true, method: 'download', filename: safeName }
    } catch {
      const message = err instanceof Error ? err.message : 'Could not share backup file.'
      return { ok: false, error: message }
    }
  }
}

/** Accept attribute for the restore file picker (document picker / Files). */
export const BACKUP_FILE_ACCEPT = [
  BACKUP_FILE_EXTENSION,
  '.json',
  'application/json',
  BACKUP_MIME,
].join(',')
