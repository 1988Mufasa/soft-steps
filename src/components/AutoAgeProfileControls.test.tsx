import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AutoAgeProfileControls } from './AutoAgeProfileControls'
import { DEFAULT_SETTINGS } from '../types'
import { saveProfileBirthDate } from '../data/profileBirthDate'

afterEach(() => {
  localStorage.clear()
})

describe('AutoAgeProfileControls missing birthday notice', () => {
  it('shows the missing-birthday notice when opt-in is on and this device has no DOB', () => {
    const profile = { ...DEFAULT_SETTINGS.profiles[0]!, autoAgeEnabled: true }
    render(<AutoAgeProfileControls profile={profile} onChange={() => undefined} />)
    expect(screen.getByTestId('auto-age-missing-dob')).toBeInTheDocument()
    expect(screen.getByTestId('auto-age-opt-in')).toBeChecked()
  })

  it('hides the notice when a device-local birthday is stored', () => {
    const profile = { ...DEFAULT_SETTINGS.profiles[0]!, autoAgeEnabled: true }
    saveProfileBirthDate(profile.id, '2018-06-15')
    render(<AutoAgeProfileControls profile={profile} onChange={() => undefined} />)
    expect(screen.queryByTestId('auto-age-missing-dob')).not.toBeInTheDocument()
  })
})
