import { beforeEach, describe, expect, it, vi } from 'vitest'
import { coreMulberryFiles, mulberryPrecacheDone, precacheMulberryFirstRun } from './mulberryPrecache'

describe('mulberryPrecache', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('lists unique core Mulberry filenames for first-run warm cache', () => {
    const files = coreMulberryFiles()
    expect(files.length).toBeGreaterThan(8)
    expect(new Set(files).size).toBe(files.length)
    expect(files.every((f) => f.endsWith('.svg'))).toBe(true)
  })

  it('skips when Cache API is missing and marks done', async () => {
    vi.stubGlobal('caches', undefined)
    const result = await precacheMulberryFirstRun()
    expect(result.skipped).toBe(true)
    expect(mulberryPrecacheDone()).toBe(true)
  })

  it('is idempotent after the first run flag', async () => {
    localStorage.setItem('soft-steps-mulberry-precache-v1', '1')
    const result = await precacheMulberryFirstRun()
    expect(result).toEqual({ cached: 0, skipped: true })
  })
})
