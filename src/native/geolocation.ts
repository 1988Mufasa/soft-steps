/**
 * On-device location for Soft Steps context suggestions.
 * Never uploads coordinates. Prefers Capacitor Geolocation when present,
 * otherwise browser geolocation.
 */

export type SoftStepsCoords = {
  latitude: number
  longitude: number
  accuracy?: number
  source: 'capacitor' | 'browser'
}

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

async function fromCapacitor(): Promise<SoftStepsCoords | null> {
  try {
    const mod = await import('@capacitor/geolocation')
    const pos = await mod.Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 12000,
      maximumAge: 60_000,
    })
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
      source: 'capacitor',
    }
  } catch {
    return null
  }
}

function fromBrowser(): Promise<SoftStepsCoords | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve(null)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          source: 'browser',
        })
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60_000 },
    )
  })
}

/** Fetch a single position. Returns null if denied/unavailable. */
export async function getDevicePosition(): Promise<SoftStepsCoords | null> {
  const cap = await fromCapacitor()
  if (cap) return cap
  return fromBrowser()
}

export function geolocationAvailable(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator
}
