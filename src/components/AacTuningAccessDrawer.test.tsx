import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DEFAULT_AAC_PREFS } from '../data/aacPresets'
import { AacTuningAccessDrawer } from './AacTuningAccessDrawer'

describe('AacTuningAccessDrawer', () => {
  it('documents volume boost vs same-tile cooldown interaction', () => {
    render(
      <AacTuningAccessDrawer
        prefs={DEFAULT_AAC_PREFS}
        onChange={() => undefined}
        onClose={() => undefined}
      />,
    )
    const note = screen.getByTestId('volume-boost-cooldown-note')
    expect(note.textContent).toMatch(/Speak/i)
    expect(note.textContent).toMatch(/always speak immediately/i)
    expect(note.textContent).toMatch(/emergency/i)
    expect(note.textContent).toMatch(/volume boost/i)
    expect(note.textContent).toMatch(/does not make a cooling-down tile/i)
  })
})
