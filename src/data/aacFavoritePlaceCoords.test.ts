import { afterEach, describe, expect, it } from 'vitest'
import {
  favoritePlacesWithDeviceCoords,
  loadFavoritePlaceCoords,
  migrateFavoritePlacesOffSettings,
  resetFavoritePlaceCoordsForTests,
  saveFavoritePlaceCoords,
  stripFavoritePlaceCoords,
} from './aacFavoritePlaceCoords'
import { matchFavoritePlace } from './aacTherapist'

afterEach(() => {
  resetFavoritePlaceCoordsForTests()
})

describe('favorite place coords (device-local)', () => {
  it('strips lat/lng from settings-shaped places', () => {
    const stripped = stripFavoritePlaceCoords([
      { id: 'f1', placeId: 'home', label: 'Home', lat: 39.77, lng: -86.15, radiusM: 150 },
    ])
    expect(stripped[0]).toEqual({
      id: 'f1',
      placeId: 'home',
      label: 'Home',
      radiusM: 150,
    })
    expect(stripped[0]).not.toHaveProperty('lat')
    expect(stripped[0]).not.toHaveProperty('lng')
  })

  it('migrates legacy embedded coords into the device-local store', () => {
    const next = migrateFavoritePlacesOffSettings([
      { id: 'f1', placeId: 'school', label: 'School', lat: 40.1, lng: -85.2, radiusM: 200 },
    ])
    expect(next[0]?.lat).toBeUndefined()
    expect(loadFavoritePlaceCoords('f1')).toEqual({ lat: 40.1, lng: -85.2 })
  })

  it('enriches label-only favorites for GPS matching', () => {
    saveFavoritePlaceCoords('f1', { lat: 39.77, lng: -86.15 })
    const enriched = favoritePlacesWithDeviceCoords([
      { id: 'f1', placeId: 'home', label: 'Home', radiusM: 200 },
    ])
    const hit = matchFavoritePlace(39.77, -86.15, enriched, () => 10)
    expect(hit?.label).toBe('Home')
  })

  it('skips favorites without coords when matching', () => {
    const hit = matchFavoritePlace(
      39.77,
      -86.15,
      [{ id: 'f1', placeId: 'home', label: 'Home', radiusM: 200 }],
      () => 0,
    )
    expect(hit).toBeNull()
  })
})
