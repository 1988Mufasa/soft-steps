import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { AppProvider } from './store/AppContext'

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
  it.each(LEGACY_ROUTES)('redirects %s to Talk home', async (path) => {
    renderAt(path)
    await waitFor(() => {
      expect(screen.getByTestId('talk-home')).toBeInTheDocument()
    })
  })

  it('keeps grown-up and privacy routes', async () => {
    renderAt('/parent')
    await waitFor(() => expect(screen.getByTestId('parent-gate')).toBeInTheDocument())
    renderAt('/privacy')
    await waitFor(() => expect(screen.getByTestId('privacy')).toBeInTheDocument())
    renderAt('/talk/edit')
    await waitFor(() => expect(screen.getByTestId('aac-editor')).toBeInTheDocument())
  })
})
