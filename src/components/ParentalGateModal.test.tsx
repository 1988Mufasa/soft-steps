import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ParentalGateModal } from './ParentalGateModal'

describe('ParentalGateModal', () => {
  it('verifies a correct simple-math answer and rejects a wrong one with a fresh challenge', async () => {
    const user = userEvent.setup()
    const onVerified = vi.fn()
    const onCancel = vi.fn()

    window.__SOFT_STEPS_E2E__ = {
      parentalChallenge: { kind: 'math', prompt: '6 + 2 = ?', answer: '8' },
    }

    render(
      <ParentalGateModal
        challengeMode="simple-math"
        difficulty="easy"
        onVerified={onVerified}
        onCancel={onCancel}
      />,
    )

    expect(screen.getByTestId('parental-gate-prompt')).toHaveTextContent('6 + 2 = ?')

    // Pin the retry challenge before the wrong-answer refresh timer fires.
    window.__SOFT_STEPS_E2E__ = {
      parentalChallenge: { kind: 'math', prompt: '5 + 3 = ?', answer: '8' },
    }
    await user.click(screen.getByTestId('parental-gate-key-9'))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Not quite/)
    })
    expect(onVerified).not.toHaveBeenCalled()

    await waitFor(() => {
      expect(screen.getByTestId('parental-gate-prompt')).toHaveTextContent('5 + 3 = ?')
    })

    await user.click(screen.getByTestId('parental-gate-key-8'))
    await waitFor(() => expect(onVerified).toHaveBeenCalledTimes(1))
  })

  it('cancels without verifying', async () => {
    const user = userEvent.setup()
    const onVerified = vi.fn()
    const onCancel = vi.fn()
    window.__SOFT_STEPS_E2E__ = {
      parentalChallenge: { kind: 'math', prompt: '1 + 1 = ?', answer: '2' },
    }
    render(<ParentalGateModal onVerified={onVerified} onCancel={onCancel} />)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
    expect(onVerified).not.toHaveBeenCalled()
  })
})
