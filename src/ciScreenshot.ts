/**
 * Cloud / GitHub Actions iPad Simulator screenshot hooks.
 *
 * - sessionStorage `soft-steps-ci` is set by CI-injected `/ci-boot.js` inside the
 *   simulator app bundle (production `public/ci-boot.js` is a no-op).
 * - Public `?ci=` query and sessionStorage `soft-steps-ci` are DEV / Vitest /
 *   VITE_SOFT_STEPS_CI only so shipped installs cannot bypass caregiver gates.
 *   CI smoke and iOS simulator builds must set VITE_SOFT_STEPS_CI=1.
 */

export type CiScreenshotTarget = 'talk' | 'gate' | 'settings'

const STORAGE_KEY = 'soft-steps-ci'

const CI_TARGETS = new Set<string>(['talk', 'gate', 'settings'])

function asCiTarget(raw: string | null | undefined): CiScreenshotTarget | null {
  if (raw && CI_TARGETS.has(raw)) return raw as CiScreenshotTarget
  return null
}

/** Exported for unit tests — production callers use readCiScreenshotTarget(). */
export function resolveCiScreenshotTarget(input: {
  allowPublicQuery: boolean
  queryValue: string | null
  sessionValue: string | null
}): CiScreenshotTarget | null {
  if (!input.allowPublicQuery) return null
  const fromQuery = asCiTarget(input.queryValue)
  if (fromQuery) return fromQuery
  return asCiTarget(input.sessionValue)
}

/** DEV, Vitest, or an explicit CI build flag — never production store installs. */
export function allowSoftStepsCiHooks(): boolean {
  return Boolean(
    import.meta.env.DEV ||
      import.meta.env.MODE === 'test' ||
      import.meta.env.VITE_SOFT_STEPS_CI === '1',
  )
}

function allowPublicCiQuery(): boolean {
  return allowSoftStepsCiHooks()
}

export function readCiScreenshotTarget(): CiScreenshotTarget | null {
  const allow = allowSoftStepsCiHooks()
  let queryValue: string | null = null
  try {
    queryValue = new URLSearchParams(window.location.search).get('ci')
  } catch {
    /* ignore */
  }
  let sessionValue: string | null = null
  if (allow) {
    try {
      sessionValue = sessionStorage.getItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }
  return resolveCiScreenshotTarget({
    allowPublicQuery: allowPublicCiQuery(),
    queryValue,
    sessionValue,
  })
}

export function isCiScreenshotMode(): boolean {
  return readCiScreenshotTarget() !== null
}
