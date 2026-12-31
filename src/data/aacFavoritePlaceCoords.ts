/**
 * Precise favorite-place coordinates stay in a device-local store.
 * Settings / backups / board JSON keep place labels + ids only (no lat/lng).
 */
import { secureStorage } from '../security/secureStorage'

import type { AacFavoritePlace } from './aacTherapist'

export type FavoritePlaceCoords = {
  lat: number
  lng: number
}

const STORAGE_KEY = 'soft-steps-favorite-place-coords-v1'

type CoordsMap = Record<string, FavoritePlaceCoords>

function readMap(): CoordsMap {
  try {
    const raw = secureStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    const out: CoordsMap = {}
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue
      const lat = (value as { lat?: unknown }).lat
      const lng = (value as { lng?: unknown }).lng
      if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
        out[id] = { lat, lng }
      }
    }
    return out
  } catch {
    return {}
  }
}

function writeMap(map: CoordsMap) {
  try {
    secureStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    /* quota / private mode — matching simply won't work until storage works */
  }
}

export function loadFavoritePlaceCoords(id: string): FavoritePlaceCoords | null {
  return readMap()[id] ?? null
}

export function saveFavoritePlaceCoords(id: string, coords: FavoritePlaceCoords) {
  const map = readMap()
  map[id] = { lat: coords.lat, lng: coords.lng }
  writeMap(map)
}

export function removeFavoritePlaceCoords(id: string) {
  const map = readMap()
  if (!(id in map)) return
  delete map[id]
  writeMap(map)
}

/** Drop precise coordinates from favorite places (labels/ids/radius remain). */
export function stripFavoritePlaceCoords(
  places: AacFavoritePlace[] | undefined,
): AacFavoritePlace[] {
  if (!Array.isArray(places)) return []
  return places.map((p) => ({
    id: p.id,
    placeId: p.placeId,
    label: p.label,
    radiusM: p.radiusM,
  }))
}

/**
 * If legacy settings still embed lat/lng, adopt them into the device-local coords store
 * and return places without coordinates (safe to persist in soft-steps-settings).
 */
export function migrateFavoritePlacesOffSettings(
  places: AacFavoritePlace[] | undefined,
): AacFavoritePlace[] {
  if (!Array.isArray(places)) return []
  return places.map((p) => {
    if (typeof p.lat === 'number' && typeof p.lng === 'number') {
      saveFavoritePlaceCoords(p.id, { lat: p.lat, lng: p.lng })
    }
    return {
      id: p.id,
      placeId: p.placeId,
      label: p.label,
      radiusM: p.radiusM,
    }
  })
}

/** Enrich label-only favorites with device-local coords for GPS matching. */
export function favoritePlacesWithDeviceCoords(places: AacFavoritePlace[]): AacFavoritePlace[] {
  return places.map((p) => {
    if (typeof p.lat === 'number' && typeof p.lng === 'number') return p
    const c = loadFavoritePlaceCoords(p.id)
    return c ? { ...p, lat: c.lat, lng: c.lng } : p
  })
}

/** Clear every saved coordinate on this device. */
export function clearAllFavoritePlaceCoords() {
  try {
    secureStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

/** Test helper — clear the device-local coords store. */
export const resetFavoritePlaceCoordsForTests = clearAllFavoritePlaceCoords
