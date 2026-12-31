import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Privacy } from '../pages/Privacy'
import { handleAppBackground, handleAppForeground, resetBackgroundSessionForTests } from '../security/backgroundSession'
import { clearParentSession, openParentSession, openTalkCaregiverSession } from '../security/parentSession'
import { hashPin } from '../security/pinCrypto'
import { flushSecureStorage, initSecureStorage, resetSecureStorageForTests, secureStorage } from '../security/secureStorage'
import { AppProvider } from '../store/AppContext'
import { saveSettings } from '../store/storage'
import { fakeKeyProvider } from '../test/fakeKeyProvider'
import { DEFAULT_SETTINGS } from '../types'
import { printAacBoard } from '../utils/aacBoardPdf'
import { buildAacBoardExport } from '../utils/aacBoardTransfer'
import { AacAdminPortal } from './AacAdminPortal'
import { AacDeviceHandoff } from './AacDeviceHandoff'
import { AacQrSharePanel } from './AacQrSharePanel'
import { PinGate } from './PinGate'
import { SecureStorageNotice, SecureStoragePanel } from './SecureStorageStatus'

const lib = DEFAULT_SETTINGS.aacLibrary

afterEach(() => {
  vi.restoreAllMocks()
  clearParentSession()
  resetBackgroundSessionForTests()
  resetSecureStorageForTests()
  localStorage.clear()
})

function mount(node: ReactNode) {
  return render(
    <MemoryRouter>
      <AppProvider>
        <Routes>
          <Route path="/" element={node} />
          <Route path="/parent/dashboard" element={<p>dashboard</p>} />
        </Routes>
      </AppProvider>
    </MemoryRouter>,
  )
}

async function setPin() {
  saveSettings({ ...DEFAULT_SETTINGS, ...(await hashPin('5821')) })
}

function admin(over: Partial<Parameters<typeof AacAdminPortal>[0]> = {}) {
  const noop = () => undefined
  return mount(
    <AacAdminPortal
      library={lib}
      prefs={lib.prefs}
      childLabel="Sam"
      usageLog={[]}
      onChangePrefs={noop}
      onExportBackup={noop}
      onImportLibrary={noop}
      onOpenEditor={noop}
      onOpenVoiceBank={noop}
      onStartCoaching={noop}
      onClose={noop}
      {...over}
    />,
  )
}

describe('PinGate', () => {
  it('needs the PIN and hides content again on background', async () => {
    await setPin()
    openTalkCaregiverSession()
    mount(
      <PinGate title="PIN for history">
        <p>private text</p>
      </PinGate>,
    )
    expect(screen.queryByText('private text')).toBeNull()
    const input = await screen.findByLabelText('PIN')
    await waitFor(() => expect(input).toBeEnabled())
    fireEvent.change(input, { target: { value: '5821' } })
    fireEvent.click(screen.getByRole('button', { name: 'Unlock' }))
    expect(await screen.findByText('private text', {}, { timeout: 5000 })).toBeInTheDocument()
    act(() => {
      handleAppBackground()
      handleAppForeground()
    })
    expect(await screen.findByTestId('pin-gate')).toBeInTheDocument()
    expect(screen.queryByText('private text')).toBeNull()
  })
})

describe('plaintext export warning', () => {
  it('warns before every device package export', () => {
    const run = vi.fn()
    mount(<AacDeviceHandoff onExportPackage={run} onImportPackage={() => undefined} />)
    const btn = screen.getByRole('button', { name: /Download board/ })
    fireEvent.click(btn)
    expect(run).not.toHaveBeenCalled()
    expect(screen.getByTestId('plaintext-export-warning')).toHaveTextContent('.softsteps-backup')
    fireEvent.click(screen.getByTestId('plaintext-export-cancel'))
    expect(run).not.toHaveBeenCalled()
    fireEvent.click(btn)
    fireEvent.click(screen.getByTestId('plaintext-export-confirm'))
    expect(run).toHaveBeenCalledTimes(1)
    fireEvent.click(btn)
    fireEvent.click(screen.getByTestId('plaintext-export-use-encrypted'))
    expect(screen.getByText('dashboard')).toBeInTheDocument()
  })

  it('warns before Admin JSON and IEP PDF', () => {
    const run = vi.fn()
    admin({ onExportBackup: run })
    fireEvent.click(screen.getByRole('button', { name: /30 day/ }))
    expect(screen.getByTestId('plaintext-export-warning')).toHaveAttribute('data-export-kind', 'iep-pdf')
    fireEvent.keyDown(screen.getByTestId('plaintext-export-cancel'), { key: 'Escape' })
    fireEvent.click(screen.getByRole('tab', { name: 'Copy / Share' }))
    fireEvent.click(screen.getByRole('button', { name: /Board-only JSON/ }))
    expect(run).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('plaintext-export-confirm'))
    expect(run).toHaveBeenCalled()
  })

  it('keeps the QR hidden until confirmed', () => {
    mount(
      <AacQrSharePanel
        library={lib}
        categories={lib.categories}
        buttonsFor={(id) => lib.buttons.filter((b) => b.categoryId === id)}
        onImport={() => undefined}
        onClose={() => undefined}
      />,
    )
    fireEvent.click(screen.getByTestId('qr-reveal'))
    expect(screen.getByTestId('plaintext-export-warning')).toHaveAttribute('data-export-kind', 'folder-qr')
    fireEvent.click(screen.getByTestId('plaintext-export-confirm'))
    expect(screen.queryByTestId('qr-reveal')).toBeNull()
  })

  it('prints in the same page and cleans up', () => {
    let printed = ''
    vi.spyOn(window, 'print').mockImplementation(() => {
      printed = document.getElementById('aac-print-root')?.textContent ?? ''
    })
    expect(printAacBoard(lib)).toBe(true)
    expect(printed).toContain('Talk board')
    window.dispatchEvent(new Event('afterprint'))
    expect(document.getElementById('aac-print-root')).toBeNull()
  })
})

describe('Admin import', () => {
  it('requires a full PIN session', async () => {
    await setPin()
    openTalkCaregiverSession()
    const onImport = vi.fn()
    const { container } = admin({ onImportLibrary: onImport })
    fireEvent.click(screen.getByRole('tab', { name: 'Copy / Share' }))
    fireEvent.click(screen.getByRole('button', { name: /Import on this device/ }))
    expect(screen.getByTestId('pin-gate')).toBeInTheDocument()

    const file = new File([JSON.stringify(buildAacBoardExport(lib))], 'b.json')
    const input = container.querySelector('input[type="file"]')!
    fireEvent.change(input, { target: { files: [file] } })
    expect(await screen.findByText(/PIN required/)).toBeInTheDocument()

    act(() => {
      openParentSession()
    })
    expect(await screen.findByTestId('admin-import-unlocked')).toBeInTheDocument()
    fireEvent.change(input, { target: { files: [file] } })
    const yes = await screen.findByTestId('destructive-confirm-yes')
    clearParentSession()
    fireEvent.click(yes)
    expect(onImport).not.toHaveBeenCalled()
  })
})

describe('storage status and privacy copy', () => {
  it('shows a dismissible notice and recovery controls when locked', async () => {
    await initSecureStorage({ provider: fakeKeyProvider() })
    secureStorage.setItem('soft-steps-checkin-history', '[]')
    await flushSecureStorage()
    await initSecureStorage({ provider: fakeKeyProvider() })
    openParentSession()
    mount(
      <>
        <SecureStorageNotice />
        <SecureStoragePanel />
      </>,
    )
    expect(screen.getByTestId('secure-storage-summary')).toHaveTextContent(/could not find the key/)
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }))
    expect(screen.queryByTestId('secure-storage-notice')).toBeNull()
    fireEvent.click(screen.getByTestId('secure-storage-discard'))
    fireEvent.click(screen.getByTestId('destructive-confirm-no'))
    expect(localStorage.getItem('soft-steps-checkin-history')).toMatch(/^ssenc1:/)
  })

  it('discloses encryption, exports, and HIPAA status', async () => {
    await initSecureStorage({ provider: { ...fakeKeyProvider(), kind: 'web-crypto' } })
    await setPin()
    openParentSession()
    mount(<Privacy />)
    expect(screen.getByTestId('privacy-at-rest')).toHaveTextContent(/non-extractable/)
    expect(screen.getByTestId('privacy-plaintext-exports')).toHaveTextContent(/leave out message history, recent and other spoken phrases/)
    expect(screen.getByTestId('privacy-plaintext-exports')).toHaveTextContent(/individual words used from the board/)
    expect(screen.getByTestId('privacy-hipaa')).toHaveTextContent(/does not claim HIPAA compliance/)
    expect(screen.getByTestId('privacy-hipaa')).toHaveTextContent(/BAA/)
  })
})
