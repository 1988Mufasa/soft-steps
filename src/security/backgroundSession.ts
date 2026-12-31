/**
 * Clears the grown-up session when Soft Steps goes to the background or the
 * screen locks. Talk is never affected.
 *
 * System UI that Soft Steps opens itself (file picker, camera, share sheet,
 * print, permission prompts) can also hide the page. Those flows arm a short
 * exemption so the caregiver comes back to the same screen.
 */
import { isCiScreenshotMode } from '../ciScreenshot'
import {
  clearParentSession,
  isParentSessionValid,
  subscribeParentSession,
  touchParentSession,
} from './parentSession'
import { setNativePrivacyScreen } from './secureKeys'

/** How soon after arming the page must hide for the exemption to apply. */
export const SYSTEM_DIALOG_ARM_MS = 8_000
/** Longest a caregiver may stay in app-opened system UI and keep the session. */
export const SYSTEM_DIALOG_MAX_MS = 3 * 60_000
/** Covers a second hide event from the same flow (e.g. picker → camera). */
const SETTLE_MS = 1_500

let armedUntil = 0
let openDialogs = 0
let hidden = false
let deferredSince: number | null = null
let installed = false
const lockListeners = new Set<() => void>()

/** Called after backgrounding ends the grown-up session, so open tools can close. */
export function onBackgroundLock(fn: () => void): () => void {
  lockListeners.add(fn)
  return () => {
    lockListeners.delete(fn)
  }
}

function endSession() {
  clearParentSession()
  for (const fn of lockListeners) fn()
}

/** Call right before opening system UI that has no completion promise. */
export function expectSystemDialog(windowMs = SYSTEM_DIALOG_ARM_MS) {
  armedUntil = Math.max(armedUntil, Date.now() + windowMs)
}

function settle() {
  armedUntil = hidden ? armedUntil : Date.now() + SETTLE_MS
}

/** Keep the session while an app-opened system dialog is pending. */
export async function withSystemDialog<T>(run: () => Promise<T>): Promise<T> {
  openDialogs += 1
  try {
    return await run()
  } finally {
    openDialogs = Math.max(0, openDialogs - 1)
    settle()
  }
}

export function handleAppBackground(now = Date.now()) {
  if (hidden) return
  hidden = true
  if (isCiScreenshotMode()) return
  if (openDialogs > 0 || now <= armedUntil) {
    deferredSince = now
    return
  }
  endSession()
}

export function handleAppForeground(now = Date.now()) {
  if (!hidden) return
  hidden = false
  if (deferredSince === null) return
  const away = now - deferredSince
  deferredSince = null
  armedUntil = now + SETTLE_MS
  if (away > SYSTEM_DIALOG_MAX_MS || away < 0) endSession()
  else if (isParentSessionValid()) touchParentSession()
}

function isFileInput(t: EventTarget | null): boolean {
  return t instanceof HTMLInputElement && t.type === 'file'
}

export function installBackgroundSessionGuard() {
  if (installed) return
  installed = true

  // Capture phase also sees programmatic input.click() on attached inputs.
  document.addEventListener(
    'click',
    (e) => {
      // Longer window: iOS shows a source menu before the camera or picker opens.
      if (isFileInput(e.target)) expectSystemDialog(30_000)
    },
    true,
  )
  for (const type of ['change', 'cancel']) {
    document.addEventListener(
      type,
      (e) => {
        if (isFileInput(e.target)) settle()
      },
      true,
    )
  }
  // A fresh tap means any earlier one-shot dialog is over.
  document.addEventListener(
    'pointerdown',
    () => {
      if (!hidden) armedUntil = 0
    },
    true,
  )
  window.addEventListener('beforeprint', () => expectSystemDialog())
  window.addEventListener('afterprint', settle)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') handleAppBackground()
    else handleAppForeground()
  })
  window.addEventListener('pagehide', () => handleAppBackground())
  window.addEventListener('pageshow', () => handleAppForeground())
  subscribeParentSession(() => setNativePrivacyScreen(isParentSessionValid()))
}

export function resetBackgroundSessionForTests() {
  armedUntil = 0
  openDialogs = 0
  hidden = false
  deferredSince = null
}

/** getUserMedia that keeps the grown-up session through the permission prompt. */
export function getUserMediaKeepingSession(constraints: MediaStreamConstraints) {
  return withSystemDialog(() => navigator.mediaDevices.getUserMedia(constraints))
}
