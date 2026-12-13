import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GuidedAccessGuide } from './GuidedAccessGuide'

describe('GuidedAccessGuide preference edits', () => {
  it('states that math/PIN is a deterrent and pairs with OS Guided Access / pin', () => {
    render(<GuidedAccessGuide onClose={() => undefined} />)
    const note = screen.getByTestId('ga-soft-gate-note')
    expect(note).toHaveTextContent(/deterrent/i)
    expect(note).toHaveTextContent(/not full device security|cannot fully stop leaving/i)
    expect(note).toHaveTextContent(/Guided Access/i)
    expect(note).toHaveTextContent(/screen pinning/i)
    expect(note).toHaveTextContent(/strict lock/i)
  })

  it('hides lock toggles when allowPreferenceEdits is false (tips-only)', async () => {
    const user = userEvent.setup()
    render(
      <GuidedAccessGuide
        onClose={() => undefined}
        allowPreferenceEdits={false}
        lockToTalkOnLaunch={false}
        softKioskEnabled={false}
        onLockToTalkChange={vi.fn()}
        onSoftKioskChange={vi.fn()}
        onEnableLockNow={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('tab', { name: /In-app/i }))
    expect(screen.queryByTestId('ga-lock-to-talk')).not.toBeInTheDocument()
    expect(screen.queryByTestId('ga-soft-kiosk')).not.toBeInTheDocument()
    expect(screen.queryByTestId('ga-lock-now')).not.toBeInTheDocument()
    expect(screen.getByTestId('ga-tips-only')).toBeInTheDocument()
  })

  it('shows lock toggles only after a grown-up unlock path enables edits', async () => {
    const user = userEvent.setup()
    render(
      <GuidedAccessGuide
        onClose={() => undefined}
        allowPreferenceEdits
        lockToTalkOnLaunch={true}
        softKioskEnabled={true}
        onLockToTalkChange={vi.fn()}
        onSoftKioskChange={vi.fn()}
        onEnableLockNow={vi.fn()}
      />,
    )
    await user.click(screen.getByRole('tab', { name: /In-app/i }))
    expect(screen.getByTestId('ga-lock-to-talk')).toBeInTheDocument()
    expect(screen.getByTestId('ga-soft-kiosk')).toBeInTheDocument()
    expect(screen.getByTestId('ga-lock-now')).toBeInTheDocument()
    expect(screen.queryByTestId('ga-tips-only')).not.toBeInTheDocument()
  })
})
