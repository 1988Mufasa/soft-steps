import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from '../App'
import { AppProvider } from '../store/AppContext'
import { AacUsageLogPanel } from './AacUsageLogPanel'
import { clearParentSession, openParentSession } from '../security/parentSession'

vi.mock('../pages/care/TalkAac', () => ({
  TalkAac: () => (
    <div data-testid="talk-home" data-user-profile="child">
      Talk AAC
    </div>
  ),
}))

vi.mock('../pages/care/AacEditor', () => ({
  AacEditor: () => <div data-testid="aac-editor">Editor</div>,
}))

vi.mock('../pages/ParentGate', () => ({
  ParentGate: () => <div data-testid="parent-gate">Parent gate</div>,
}))

vi.mock('../pages/ParentDashboard', () => ({
  ParentDashboard: () => (
    <div data-testid="parent-dash">
      <AacUsageLogPanel gated />
    </div>
  ),
}))

vi.mock('../pages/Privacy', () => ({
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

describe('Usage log gate', () => {
  it('is not on Talk and has no deep-link / hash / debug route that bypasses the gate', async () => {
    clearParentSession()
    for (const path of [
      '/',
      '/#usage',
      '/?usage=1',
      '/usage',
      '/usage-log',
      '/parent/usage',
      '/debug/usage',
      '/talk/usage',
    ]) {
      const { unmount } = renderAt(path)
      await waitFor(() => {
        expect(screen.queryByTestId('aac-usage-log')).not.toBeInTheDocument()
      })
      if (!path.startsWith('/parent')) {
        expect(screen.getByTestId('talk-home')).toBeInTheDocument()
      }
      unmount()
    }
  })

  it('does not expose a standalone usage route — unknown paths fall through to Talk', async () => {
    clearParentSession()
    renderAt('/usage-log')
    await waitFor(() => expect(screen.getByTestId('talk-home')).toBeInTheDocument())
    expect(screen.queryByTestId('aac-usage-log')).not.toBeInTheDocument()
  })

  it('only shows usage log when a PIN (full) session is active', async () => {
    clearParentSession()
    render(
      <MemoryRouter initialEntries={['/parent/dashboard']}>
        <AppProvider>
          <Routes>
            <Route
              path="/parent/dashboard"
              element={
                <div data-testid="parent-dash">
                  <AacUsageLogPanel gated />
                </div>
              }
            />
          </Routes>
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.queryByTestId('aac-usage-log')).not.toBeInTheDocument()

    openParentSession()
    render(
      <MemoryRouter initialEntries={['/parent/dashboard']}>
        <AppProvider>
          <Routes>
            <Route
              path="/parent/dashboard"
              element={
                <div data-testid="parent-dash">
                  <AacUsageLogPanel gated />
                </div>
              }
            />
          </Routes>
        </AppProvider>
      </MemoryRouter>,
    )
    expect(screen.getByTestId('aac-usage-log')).toBeInTheDocument()
    expect(screen.getByLabelText(/Usage log for parents and therapists/i)).toBeInTheDocument()
  })
})
