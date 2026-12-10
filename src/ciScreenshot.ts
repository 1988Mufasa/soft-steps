/**
 * Cloud / GitHub Actions iPad Simulator screenshot hooks.
 * Active only when sessionStorage or ?ci= is set by the CI script — no effect in normal use.
 */

export type CiScreenshotTarget = 'talk' | 'gate' | 'settings'

const STORAGE_KEY = 'soft-steps-ci'

export function readCiScreenshotTarget(): CiScreenshotTarget | null {
  try {
    const fromQuery = new URLSearchParams(window.location.search).get('ci')
    if (fromQuery === 'talk' || fromQuery === 'gate' || fromQuery === 'settings') {
      return fromQuery
    }
  } catch {
    /* ignore */
  }
  try {
    const fromSession = sessionStorage.getItem(STORAGE_KEY)
    if (fromSession === 'talk' || fromSession === 'gate' || fromSession === 'settings') {
      return fromSession
    }
  } catch {
    /* ignore */
  }
  return null
}

export function isCiScreenshotMode(): boolean {
  return readCiScreenshotTarget() !== null
}
