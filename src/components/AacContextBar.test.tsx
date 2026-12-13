import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AacContextBar } from './AacContextBar'

vi.mock('../native/geolocation', async () => {
  const actual = await vi.importActual<typeof import('../native/geolocation')>(
    '../native/geolocation',
  )
  return {
    ...actual,
    getPlaceDetection: vi.fn(),
    geolocationAvailable: () => true,
  }
})

import { getPlaceDetection } from '../native/geolocation'

const getPlaceDetectionMock = vi.mocked(getPlaceDetection)

describe('AacContextBar GPS place detection', () => {
  beforeEach(() => {
    getPlaceDetectionMock.mockReset()
  })

  it('stays off by default and never shows raw coordinates when enabling fails', async () => {
    const user = userEvent.setup()
    getPlaceDetectionMock.mockResolvedValue({ ok: false, reason: 'denied' })

    render(
      <AacContextBar
        activePlace={null}
        placeManualLock={false}
        partnerUtterance=""
        theme="calm-light"
        gpsEnabled
        favoritePlaces={[]}
        fringeWords={[]}
        canEditGrownUp
        onSelectPlace={vi.fn()}
        onPartnerUtterance={vi.fn()}
        onPickSuggestion={vi.fn()}
        onRequestEnableGps={vi.fn()}
        onDisableGps={vi.fn()}
        onSaveFavoritePlaces={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Show Context/i }))
    await waitFor(() => {
      expect(screen.getByTestId('aac-context-gps-status')).toHaveTextContent(/denied/i)
    })
    expect(screen.getByTestId('aac-context-gps-status').textContent).not.toMatch(/-?\d+\.\d{3,}/)
    expect(screen.queryByTestId('aac-context-gps-place')).toBeNull()
  })

  it('shows a place label (not lat/lng) when a favorite matches', async () => {
    const user = userEvent.setup()
    getPlaceDetectionMock.mockResolvedValue({
      ok: true,
      coords: { latitude: 39.77, longitude: -86.15, accuracy: 50, source: 'browser' },
    })
    const onSelectPlace = vi.fn()

    render(
      <AacContextBar
        activePlace={null}
        placeManualLock={false}
        partnerUtterance=""
        theme="calm-light"
        gpsEnabled
        favoritePlaces={[
          {
            id: 'fav1',
            placeId: 'home',
            label: 'Home',
            lat: 39.77,
            lng: -86.15,
            radiusM: 200,
          },
        ]}
        fringeWords={[]}
        canEditGrownUp
        onSelectPlace={onSelectPlace}
        onPartnerUtterance={vi.fn()}
        onPickSuggestion={vi.fn()}
        onRequestEnableGps={vi.fn()}
        onDisableGps={vi.fn()}
        onSaveFavoritePlaces={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Show Context/i }))
    await waitFor(() => {
      expect(screen.getByTestId('aac-context-gps-place')).toHaveTextContent('Home')
    })
    expect(screen.getByTestId('aac-context-gps-status').textContent).not.toMatch(/39\.77/)
    expect(onSelectPlace).toHaveBeenCalledWith('home', false)
  })

  it('offers Enable GPS when off and does not poll location', async () => {
    const user = userEvent.setup()
    const onRequestEnableGps = vi.fn()

    render(
      <AacContextBar
        activePlace={null}
        placeManualLock={false}
        partnerUtterance=""
        theme="calm-light"
        gpsEnabled={false}
        favoritePlaces={[]}
        fringeWords={[]}
        canEditGrownUp
        onSelectPlace={vi.fn()}
        onPartnerUtterance={vi.fn()}
        onPickSuggestion={vi.fn()}
        onRequestEnableGps={onRequestEnableGps}
        onDisableGps={vi.fn()}
        onSaveFavoritePlaces={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Show Context/i }))
    expect(screen.getByTestId('aac-context-gps-status')).toHaveTextContent(/off \(default\)/i)
    await user.click(screen.getByTestId('aac-context-enable-gps'))
    expect(onRequestEnableGps).toHaveBeenCalled()
    expect(getPlaceDetectionMock).not.toHaveBeenCalled()
  })
})
