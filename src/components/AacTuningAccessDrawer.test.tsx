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
    expect(note.textContent).toMatch(/does not bypass the same-tile cooldown/i)
    expect(note.textContent).toMatch(/volume boost/i)
  })
})
