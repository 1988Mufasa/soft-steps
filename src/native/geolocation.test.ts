import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getCurrentPosition = vi.fn()
const requestPermissions = vi.fn()

vi.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    getCurrentPosition: (...args: unknown[]) => getCurrentPosition(...args),
    requestPermissions: (...args: unknown[]) => requestPermissions(...args),
  },
}))

import {
  geolocationAvailable,
  getPlaceDetection,
  haversineMeters,
  placeDetectionStatusMessage,
  requestPlaceDetectionPermission,
} from './geolocation'

describe('haversineMeters', () => {
  it('returns ~0 for the same point', () => {
    expect(haversineMeters(39.768, -86.158, 39.768, -86.158)).toBeLessThan(1)
  })

  it('measures a short Indianapolis hop in hundreds of meters', () => {
    const d = haversineMeters(39.768, -86.158, 39.77, -86.158)
    expect(d).toBeGreaterThan(100)
    expect(d).toBeLessThan(400)
  })
})

describe('placeDetectionStatusMessage', () => {
  it('covers denied / restricted / timeout / unavailable without raw coordinates', () => {
    for (const reason of ['denied', 'restricted', 'timeout', 'unavailable', 'unsupported'] as const) {
      const msg = placeDetectionStatusMessage(reason)
      expect(msg.length).toBeGreaterThan(10)
      expect(msg).not.toMatch(/-?\d+\.\d{3,}/)
    }
  })
})

describe('getPlaceDetection / requestPlaceDetectionPermission', () => {
  beforeEach(() => {
    getCurrentPosition.mockReset()
    requestPermissions.mockReset()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('maps Cap permission denied without throwing', async () => {
    getCurrentPosition.mockRejectedValue(new Error('Location permission denied'))
    const result = await getPlaceDetection()
    expect(result).toEqual({ ok: false, reason: 'denied' })
  })

  it('maps Cap timeout', async () => {
    getCurrentPosition.mockRejectedValue(new Error('location timeout'))
    const result = await getPlaceDetection()
    expect(result).toEqual({ ok: false, reason: 'timeout' })
  })

  it('returns Cap coords with enableHighAccuracy false', async () => {
    getCurrentPosition.mockResolvedValue({
      coords: { latitude: 39.77, longitude: -86.15, accuracy: 100 },
    })
    const result = await getPlaceDetection()
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.coords.source).toBe('capacitor')
      expect(result.coords.latitude).toBeCloseTo(39.77)
    }
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.objectContaining({ enableHighAccuracy: false }),
    )
  })

  it('maps Cap unavailable / restricted without throwing', async () => {
    getCurrentPosition.mockRejectedValue(new Error('Location services unavailable'))
    await expect(getPlaceDetection()).resolves.toEqual({ ok: false, reason: 'unavailable' })
    getCurrentPosition.mockRejectedValue(new Error('Location restricted by policy'))
    await expect(getPlaceDetection()).resolves.toEqual({ ok: false, reason: 'restricted' })
  })

  it('requestPlaceDetectionPermission requests coarseLocation only', async () => {
    requestPermissions.mockResolvedValue({ coarseLocation: 'granted', location: 'granted' })
    await expect(requestPlaceDetectionPermission()).resolves.toBe('granted')
    expect(requestPermissions).toHaveBeenCalledWith({ permissions: ['coarseLocation'] })
  })

  it('requestPlaceDetectionPermission maps denied', async () => {
    requestPermissions.mockResolvedValue({ coarseLocation: 'denied', location: 'denied' })
    await expect(requestPlaceDetectionPermission()).resolves.toBe('denied')
  })

  it('geolocationAvailable reflects navigator', () => {
    vi.stubGlobal('navigator', { geolocation: {} })
    expect(geolocationAvailable()).toBe(true)
    vi.stubGlobal('navigator', {})
    expect(geolocationAvailable()).toBe(false)
  })
})
