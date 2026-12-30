import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { AppProvider } from './store/AppContext'
import { openParentSession } from './security/parentSession'
import {
  enableStrictLockMode,
  generateRecoveryCode,
  resetStrictLockStateForTests,
} from './security/strictLockMode'

vi.mock('./pages/care/TalkAac', () => ({
  TalkAac: () => <div data-testid="talk-home">Talk AAC</div>,
}))

vi.mock('./pages/care/AacEditor', () => ({
  AacEditor: () => <div data-testid="aac-editor">Editor</div>,
}))

vi.mock('./pages/ParentGate', () => ({
  ParentGate: () => <div data-testid="parent-gate">Parent gate</div>,
}))

vi.mock('./pages/ParentDashboard', () => ({
  ParentDashboard: () => <div data-testid="parent-dash">Dashboard</div>,
}))

vi.mock('./pages/Privacy', () => ({
  Privacy: () => <div data-testid="privacy">Privacy</div>,
}))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProvider>
        <App />
      </AppProvider>
    </MemoryRouter>,
  )
}

const LEGACY_ROUTES = [
  '/meltdown',
  '/calm',
  '/check-in',
  '/feelings',
  '/schedule',
  '/schedule/morning',
  '/stories',
  '/hub',
  '/abc',
  '/shapes',
  '/colors',
  '/numbers',
  '/signs',
  '/foods',
  '/online',
  '/online/mix-quiz',
  '/videos',
  '/interest',
  '/friends',
  '/talk',
  '/legacy-unknown',
]

describe('legacy learning routes → Talk', () => {
  beforeEach(() => {
    localStorage.clear()
    resetStrictLockStateForTests()
    // Pre-seed hashed PIN so AppProvider's ensurePinHashed is sync and does not
    // race jsdom teardown (CI coverage was failing with unhandled localStorage errors).
    localStorage.setItem(
      'soft-steps-settings',
      JSON.stringify({
        pinHash: 'test-hash',
        pinSalt: 'test-salt',
        pinIterations: 210_000,
        pinIsDefault: true,
        pin: '',
      }),
    )
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
    resetStrictLockStateForTests()
  })

  it.each(LEGACY_ROUTES)('redirects %s to Talk home', async (path) => {
    renderAt(path)
    await waitFor(() => {
      expect(screen.getByTestId('talk-home')).toBeInTheDocument()
    })
  })

  it('keeps grown-up and privacy routes', async () => {
    renderAt('/parent')
    await waitFor(() => expect(screen.getByTestId('parent-gate')).toBeInTheDocument())
    cleanup()
    renderAt('/privacy')
    await waitFor(() => expect(screen.getByTestId('parent-gate')).toBeInTheDocument())
    expect(screen.queryByTestId('privacy')).not.toBeInTheDocument()
    cleanup()
    renderAt('/talk/edit')
    await waitFor(() => expect(screen.getByTestId('aac-editor')).toBeInTheDocument())
  })

  it('opens privacy only after a full Grown-ups PIN session', async () => {
    localStorage.setItem(
      'soft-steps-settings',
      JSON.stringify({
        pinHash: 'test-hash',
        pinSalt: 'test-salt',
        pinIterations: 210_000,
        pinIsDefault: false,
        pin: '',
      }),
    )
    openParentSession()
    renderAt('/privacy')
    await waitFor(() => expect(screen.getByTestId('privacy')).toBeInTheDocument())
  })

  it('strict lock redirects caregiver deep links to Talk', async () => {
    await enableStrictLockMode(generateRecoveryCode())
    for (const path of ['/parent', '/parent/dashboard', '/privacy', '/talk/edit']) {
      cleanup()
      renderAt(path)
      await waitFor(() => {
        expect(screen.getByTestId('talk-home')).toBeInTheDocument()
      })
      expect(screen.queryByTestId('parent-gate')).not.toBeInTheDocument()
      expect(screen.queryByTestId('parent-dash')).not.toBeInTheDocument()
      expect(screen.queryByTestId('privacy')).not.toBeInTheDocument()
      expect(screen.queryByTestId('aac-editor')).not.toBeInTheDocument()
    }
  })
})
