import type { SecureStorageStatus } from './secureStorage'

export const ENCRYPTED_AT_REST_LIST =
  'message history, recent spoken phrases, check-ins, session notes, Speech Map, activity-log words, mastered words and phrases, birth dates, saved place locations, custom photos, and voice recordings'

export const NOT_ENCRYPTED_AT_REST_LIST =
  'board words and layout, saved phrases, profile names, settings, and daily usage counts'

export const WEB_KEY_LIMITS =
  'In a web browser the key is a non-extractable WebCrypto key kept by this browser. Page scripts cannot read the key itself, but any script running on this site, a browser extension, or someone using developer tools in this browser profile could still use it to read the data. Clearing site data deletes the key and the data.'

export const AT_REST_LIMITS =
  'Encryption protects stored files. It does not hide anything from someone using Soft Steps on an unlocked device.'

export function secureStorageSummary(status: SecureStorageStatus): string {
  switch (status.mode) {
    case 'encrypted': {
      const where =
        status.keyStore === 'ios-keychain'
          ? 'The key is kept in the iOS Keychain on this device only.'
          : status.keyStore === 'android-keystore'
            ? 'The key is protected by the Android Keystore on this device.'
            : WEB_KEY_LIMITS
      const failed = status.writeFailed
        ? ' Some data could not be saved encrypted just now (storage may be full). Soft Steps will try again.'
        : ''
      return `Encrypted on this device (AES-GCM): ${ENCRYPTED_AT_REST_LIST}. ${where}${failed}`
    }
    case 'locked':
      return status.reason === 'missing-key'
        ? 'Soft Steps could not find the key for encrypted data on this device.'
        : status.reason === 'keystore-error'
          ? 'Soft Steps could not reach this device’s secure key storage.'
          : 'Soft Steps could not decrypt some data saved on this device.'
    default:
      return 'Encryption is not available here, so Soft Steps data is stored without app encryption. This can happen in private browsing or on a non-HTTPS page.'
  }
}
