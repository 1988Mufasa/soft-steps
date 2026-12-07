/**
 * First-run Mulberry precache — warm common AAC symbols into the Cache API
 * so Talk works offline sooner. Capacitor already ships the full set.
 */

import { MULBERRY_AAC_ALIASES, mulberryUrl } from '../data/mulberrySymbols'

const FLAG_KEY = 'soft-steps-mulberry-precache-v1'
const CACHE_NAME = 'mulberry-symbols'

/** Cap concurrent fetches so first paint stays snappy. */
const BATCH = 8

export function mulberryPrecacheDone(): boolean {
  try {
    return localStorage.getItem(FLAG_KEY) === '1'
  } catch {
    return false
  }
}

function markDone() {
  try {
    localStorage.setItem(FLAG_KEY, '1')
  } catch {
    /* ignore */
  }
}

/** Unique Mulberry filenames used by built-in AAC aliases. */
export function coreMulberryFiles(): string[] {
  return [...new Set(Object.values(MULBERRY_AAC_ALIASES))]
}

/**
 * Precache common Mulberry SVGs in the background (idempotent).
 * Safe to call from Talk mount — no-ops when already done or Cache API missing.
 */
export async function precacheMulberryFirstRun(): Promise<{ cached: number; skipped: boolean }> {
  if (mulberryPrecacheDone()) return { cached: 0, skipped: true }
  if (typeof caches === 'undefined') {
    markDone()
    return { cached: 0, skipped: true }
  }

  const files = coreMulberryFiles()
  let cached = 0
  try {
    const cache = await caches.open(CACHE_NAME)
    for (let i = 0; i < files.length; i += BATCH) {
      const slice = files.slice(i, i + BATCH)
      await Promise.all(
        slice.map(async (file) => {
          const url = mulberryUrl(file)
          try {
            const hit = await cache.match(url)
            if (hit) {
              cached += 1
              return
            }
            const res = await fetch(url, { cache: 'force-cache' })
            if (res.ok) {
              await cache.put(url, res.clone())
              cached += 1
            }
          } catch {
            /* offline / missing file — continue */
          }
        }),
      )
    }
  } catch {
    /* Cache API blocked */
  }
  markDone()
  return { cached, skipped: false }
}
