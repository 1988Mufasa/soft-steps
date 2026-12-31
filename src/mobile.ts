import { handleAppBackground, handleAppForeground } from './security/backgroundSession'
import { secureStorage } from './security/secureStorage'
import { Capacitor } from '@capacitor/core'
import { ensureVoicesLoaded } from './audio/voices'

type WakeLockSentinelLike = {
  released: boolean
  release: () => Promise<void>
  addEventListener?: (type: 'release', fn: () => void) => void
}

let wakeLock: WakeLockSentinelLike | null = null
let wakeLockWanted = false

async function requestWakeLock() {
  wakeLockWanted = true
  const nav = navigator as Navigator & {
    wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
  }
  if (!nav.wakeLock) return false
  try {
    wakeLock = await nav.wakeLock.request('screen')
    wakeLock.addEventListener?.('release', () => {
      wakeLock = null
    })
    return true
  } catch {
    wakeLock = null
    return false
  }
}

async function releaseWakeLock() {
  wakeLockWanted = false
  if (!wakeLock) return
  try {
    await wakeLock.release()
  } catch {
    /* ignore */
  }
  wakeLock = null
}

/** Keep the AAC tablet awake while Talk (or any native session) is foregrounded. */
export async function setKeepAwake(enabled: boolean) {
  if (enabled) {
    await requestWakeLock()
  } else {
    await releaseWakeLock()
  }
}

async function lockLandscape() {
  try {
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>
    }
    if (typeof orient?.lock === 'function') {
      await orient.lock('landscape')
    }
  } catch {
    /* Browser / OS may reject; native manifests already lock landscape. */
  }
}

function wireVisibilityWakeLock() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wakeLockWanted) {
      void requestWakeLock()
    }
  })
  window.addEventListener('focus', () => {
    if (wakeLockWanted) void requestWakeLock()
  })
}

function isTalkPath(pathname = window.location.pathname) {
  return pathname === '/' || pathname.startsWith('/talk')
}

function boardLockedFromStorage(): boolean {
  try {
    const raw = secureStorage.getItem('soft-steps-settings')
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      aacLibrary?: { prefs?: { boardLocked?: boolean; strictLockMode?: boolean } }
    }
    return Boolean(
      parsed.aacLibrary?.prefs?.boardLocked || parsed.aacLibrary?.prefs?.strictLockMode,
    )
  } catch {
    return false
  }
}

function strictLockFromStorage(): boolean {
  try {
    const raw = localStorage.getItem('soft-steps-strict-lock-v1')
    if (!raw) return false
    const parsed = JSON.parse(raw) as { enabled?: boolean }
    return Boolean(parsed.enabled)
  } catch {
    return false
  }
}

/** Soft mobile shell init — safe on web/PWA when plugins are absent. */
export async function initMobileShell() {
  document.documentElement.dataset.platform = Capacitor.getPlatform()
  document.documentElement.dataset.native = Capacitor.isNativePlatform() ? 'true' : 'false'

  // Safe-area CSS vars are already on :root; mark native so CSS can tighten chrome.
  if (Capacitor.isNativePlatform()) {
    document.documentElement.classList.add('is-native')
  }

  // Warm TTS voices early (Android WebView often loads them async).
  void ensureVoicesLoaded()

  // Landscape + keep-awake help both PWA and native tablet installs.
  void lockLandscape()
  wireVisibilityWakeLock()
  void setKeepAwake(true)

  if (!Capacitor.isNativePlatform()) return

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar')
    await StatusBar.setStyle({ style: Style.Dark })
    await StatusBar.setBackgroundColor({ color: '#F7F7F2' })
    // Prefer a non-overlay bar so the fixed Talk board keeps its safe insets predictable.
    try {
      await StatusBar.setOverlaysWebView({ overlay: false })
    } catch {
      /* older plugin */
    }
  } catch {
    /* plugin unavailable */
  }

  try {
    const { SplashScreen } = await import('@capacitor/splash-screen')
    await SplashScreen.hide()
  } catch {
    /* plugin unavailable */
  }

  try {
    const { App } = await import('@capacitor/app')
    App.addListener('backButton', ({ canGoBack }) => {
      // Strict lock / Adult Communication Lock: never leave Talk / exit while locked.
      if ((strictLockFromStorage() || boardLockedFromStorage()) && isTalkPath()) {
        return
      }
      if (strictLockFromStorage()) {
        // Hard block leaving caregiver routes via hardware back while strict lock is on.
        return
      }
      // On Talk home, Android back should not exit the AAC device by accident.
      if (isTalkPath() && !canGoBack) {
        return
      }
      if (canGoBack) {
        window.history.back()
        return
      }
      void App.exitApp()
    })

    App.addListener('appStateChange', ({ isActive }) => {
      if (isActive && wakeLockWanted) void requestWakeLock()
    })
    // pause/resume track real backgrounding; appStateChange also fires for iOS alerts.
    void App.addListener('pause', () => handleAppBackground())
    void App.addListener('resume', () => handleAppForeground())
  } catch {
    /* plugin unavailable */
  }
}
