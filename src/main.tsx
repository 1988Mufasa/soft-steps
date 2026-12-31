import { migrateLegacySafetySnapshot } from './utils/backup'
import { installBackgroundSessionGuard } from './security/backgroundSession'
import { initSecureStorage } from './security/secureStorage'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import './styles/fonts.css'
import './index.css'
import App from './App'
import { applyClientSecurityHints } from './security/headers'
import { AppProvider } from './store/AppContext'
import { initMobileShell } from './mobile'

applyClientSecurityHints()
registerSW({ immediate: true })
installBackgroundSessionGuard()

async function start() {
  // Decrypt before the first render so Talk reads settings synchronously. Never rejects.
  await initSecureStorage()
  await migrateLegacySafetySnapshot()
  if (import.meta.env.DEV || import.meta.env.VITE_SOFT_STEPS_CI === '1') {
    const { installE2EStorageHook } = await import('./e2eStorageHook')
    await installE2EStorageHook()
  }
}

void start()
  .catch(() => undefined)
  .then(() => {
    void initMobileShell()
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <BrowserRouter>
          <AppProvider>
            <App />
          </AppProvider>
        </BrowserRouter>
      </StrictMode>,
    )
  })
