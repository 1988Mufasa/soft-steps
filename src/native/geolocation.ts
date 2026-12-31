/**
 * On-device location for Soft Steps context suggestions.
 * Never uploads coordinates. Prefers Capacitor Geolocation when present,
 * otherwise browser geolocation. Coarse / when-in-use only.
 *
 * Permission is requested only from grown-up enable flows — never at launch.
 */
import { expectSystemDialog, withSystemDialog } from '../security/backgroundSession'

export type SoftStepsCoords = {
  latitude: number
  longitude: number
  accuracy?: number
  source: 'capacitor' | 'browser'
}

export type PlaceDetectionFailure =
  | 'denied'
  | 'restricted'
  | 'timeout'
  | 'unavailable'
  | 'unsupported'

export type PlaceDetectionResult =
  | { ok: true; coords: SoftStepsCoords }
  | { ok: false; reason: PlaceDetectionFailure }

export type PlacePermissionOutcome = 'granted' | 'denied' | 'prompt' | 'unavailable'

const POSITION_TIMEOUT_MS = 12_000
const POSITION_MAX_AGE_MS = 60_000

export function haversineMeters(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number,
): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(bLat - aLat)
  const dLng = toRad(bLng - aLng)
  const lat1 = toRad(aLat)
  const lat2 = toRad(bLat)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

function classifyBrowserError(code: number | undefined): PlaceDetectionFailure {
  // 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT
  if (code === 1) return 'denied'
  if (code === 3) return 'timeout'
  if (code === 2) return 'unavailable'
  return 'unavailable'
}

async function loadCapGeolocation(): Promise<typeof import('@capacitor/geolocation') | null> {
  try {
    return await import('@capacitor/geolocation')
  } catch {
    return null
  }
}

/**
 * Ask for coarse / when-in-use location. Call only after a grown-up opt-in
 * (parental gate or Display & icons). Safe no-op on web (browser prompts on read).
 */
export async function requestPlaceDetectionPermission(): Promise<PlacePermissionOutcome> {
  const mod = await loadCapGeolocation()
  if (!mod) {
    if (!geolocationAvailable()) return 'unavailable'
    expectSystemDialog()
    return 'prompt'
  }
  try {
    const status = await withSystemDialog(() =>
      mod.Geolocation.requestPermissions({
        permissions: ['coarseLocation'],
      }),
    )
    const state = status.coarseLocation ?? status.location
    if (state === 'granted') return 'granted'
    if (state === 'denied') return 'denied'
    if (state === 'prompt' || state === 'prompt-with-rationale') return 'prompt'
    return 'denied'
  } catch {
    // Web / restricted / services off — fall through to browser prompt on read.
    if (!geolocationAvailable()) return 'unavailable'
    return 'prompt'
  }
}

async function fromCapacitor(): Promise<PlaceDetectionResult | null> {
  const mod = await loadCapGeolocation()
  if (!mod) return null
  try {
    const pos = await mod.Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: POSITION_TIMEOUT_MS,
      maximumAge: POSITION_MAX_AGE_MS,
    })
    return {
      ok: true,
      coords: {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        source: 'capacitor',
      },
    }
  } catch (err) {
    const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase()
    if (message.includes('denied') || message.includes('permission')) {
      return { ok: false, reason: 'denied' }
    }
    if (message.includes('restrict')) {
      return { ok: false, reason: 'restricted' }
    }
    if (message.includes('timeout')) {
      return { ok: false, reason: 'timeout' }
    }
    if (message.includes('unavailable') || message.includes('disabled')) {
      return { ok: false, reason: 'unavailable' }
    }
    return { ok: false, reason: 'unavailable' }
  }
}

function fromBrowser(): Promise<PlaceDetectionResult> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve({ ok: false, reason: 'unsupported' })
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          ok: true,
          coords: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            source: 'browser',
          },
        })
      },
      (err) => {
        resolve({ ok: false, reason: classifyBrowserError(err?.code) })
      },
      { enableHighAccuracy: false, timeout: POSITION_TIMEOUT_MS, maximumAge: POSITION_MAX_AGE_MS },
    )
  })
}

/** Fetch a single position. Never throws — Talk must stay usable. */
export async function getPlaceDetection(): Promise<PlaceDetectionResult> {
  try {
    const cap = await fromCapacitor()
    if (cap) return cap
    return await fromBrowser()
  } catch {
    return { ok: false, reason: 'unavailable' }
  }
}

/** Convenience wrapper — null when denied/unavailable/timeout. */
export async function getDevicePosition(): Promise<SoftStepsCoords | null> {
  const result = await getPlaceDetection()
  return result.ok ? result.coords : null
}

export function geolocationAvailable(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator
}

export function placeDetectionStatusMessage(reason: PlaceDetectionFailure): string {
  switch (reason) {
    case 'denied':
      return 'Location permission denied. Soft Steps stays usable — turn GPS off or allow location in device Settings.'
    case 'restricted':
      return 'Location is restricted on this device. Manual place chips still work.'
    case 'timeout':
      return 'Location timed out. Try again outdoors or leave GPS off — Talk is unaffected.'
    case 'unsupported':
      return 'This browser has no geolocation. Manual place chips still work.'
    case 'unavailable':
    default:
      return 'Location unavailable. Manual place chips still work — Soft Steps never uploads location.'
  }
}
