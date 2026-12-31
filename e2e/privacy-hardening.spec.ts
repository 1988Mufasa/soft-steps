import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const PIN = '5678'
const HISTORY = 'soft-steps-aac-message-history-by-profile'
const CHECKINS = 'soft-steps-checkin-history'
const BIRTH = 'soft-steps-profile-birthdates-v1'
const COORDS = 'soft-steps-favorite-place-coords-v1'
const PROGRESS = 'soft-steps-aac-progress-by-profile'
const SETTINGS = 'soft-steps-settings'
const PHOTO =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
const CLIP = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='

async function pinSecrets(page: Page) {
  return page.evaluate(async (p) => {
    const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 210_000, hash: 'SHA-256' }, base, 256)
    return { pin: '', pinHash: hex(bits), pinSalt: hex(salt.buffer), pinIterations: 210_000, pinIsDefault: false }
  }, PIN)
}

/** Boot once to obtain realistic settings, then wipe everything this build created. */
async function freshSettings(page: Page) {
  await page.addInitScript(() => {
    window.__SOFT_STEPS_E2E__ = { parentalChallenge: { kind: 'math', prompt: '3 + 4 = ?', answer: '7' } }
  })
  await page.goto('/')
  await expect(page.getByTestId('aac-core-grid')).toBeVisible()
  await page.waitForFunction(() => Boolean(JSON.parse(localStorage.getItem('soft-steps-settings') || '{}').pinHash))
  const secrets = await pinSecrets(page)
  const settings = await page.evaluate(() => JSON.parse(window.__SOFT_STEPS_E2E_STORE__!.getItem('soft-steps-settings')!))
  Object.assign(settings, secrets)
  settings.aacLibrary.prefs.setupComplete = true
  return settings
}

/** Write records the way a pre-encryption build left them, then launch. */
async function launchFromPlaintext(page: Page, records: Record<string, unknown>) {
  await page.goto('/favicon.svg')
  await page.evaluate(async (recs) => {
    localStorage.clear()
    sessionStorage.clear()
    await new Promise((done) => {
      const r = indexedDB.deleteDatabase('soft-steps-keys')
      r.onsuccess = r.onerror = r.onblocked = done
    })
    for (const [k, v] of Object.entries(recs)) localStorage.setItem(k, JSON.stringify(v))
  }, records)
  await page.goto('/')
  await expect(page.getByTestId('aac-core-grid')).toBeVisible()
}

function legacyRecords(settings: any) {
  const now = Date.now()
  const lib = settings.aacLibrary
  lib.sessionNotes = [{ id: 'n1', at: now, text: 'legacy private note', author: 'SLP' }]
  lib.speechMap = [{ id: 'sm1', hear: 'legacyhear', say: 'legacy say', emoji: '🗣️' }]
  lib.voiceBank = { help: CLIP }
  lib.recentPhrases = [{ id: 'r1', label: 'legacyrecent', speak: 'legacyrecent', words: ['legacyrecent'], savedAt: now }]
  lib.buttons = lib.buttons.map((b: any) => (b.id === 'want' ? { ...b, photoDataUrl: PHOTO } : b))
  lib.usageLog = [{ id: 'u1', at: now, kind: 'search-miss', actor: 'child', label: 'legacysearch' }]
  return {
    [SETTINGS]: settings,
    [HISTORY]: { 'kid-1': { profileId: 'kid-1', paused: false, entries: [{ id: 'm1', at: now, text: 'legacy spoken message' }] } },
    [CHECKINS]: [
      { at: new Date(now).toISOString(), feelingId: 'sad', feelingLabel: 'Sad', bodyId: 'tummy', bodyLabel: 'Tummy', bodyLevel: 3, needId: 'hug', needLabel: 'Hug', sentence: 'legacy check-in sentence' },
    ],
    [BIRTH]: { 'kid-1': { isoDate: '2018-06-15' } },
    [COORDS]: { home: { lat: 39.7684, lng: -86.1581 } },
    [PROGRESS]: {
      'kid-1': {
        profileId: 'kid-1', level: '5-6', masteredWords: {}, sessions: [],
        masteredPhrases: { p: { id: 'p', label: 'legacy mastered phrase', taps: 5, firstAt: now, lastAt: now } },
        streakDays: 0, bestStreakDays: 0, lastActiveDayKey: null, totalTaps: 0, totalSpeakPresses: 0, encouragementSeenAt: null,
      },
    },
  }
}

const raw = (page: Page, k: string) => page.evaluate((key) => localStorage.getItem(key), k)
const plain = (page: Page, k: string) =>
  page.evaluate(async (key) => {
    await window.__SOFT_STEPS_E2E_STORE__!.flush()
    return window.__SOFT_STEPS_E2E_STORE__!.getItem(key)
  }, k)

async function unlock(page: Page) {
  await page.goto('/parent')
  await page.locator('#pin').fill(PIN)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page).toHaveURL(/\/parent\/dashboard/)
  await expect(page.getByTestId('aac-backup-panel')).toBeVisible({ timeout: 30_000 })
}

async function spaGo(page: Page, path: string) {
  await page.evaluate((p) => {
    window.history.pushState({}, '', p)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
}

async function background(page: Page) {
  await page.evaluate(() => {
    for (const state of ['hidden', 'visible']) {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
      document.dispatchEvent(new Event('visibilitychange'))
    }
    delete (document as any).visibilityState
  })
}

async function mathGate(page: Page) {
  await expect(page.getByTestId('parental-gate')).toBeVisible()
  await page.getByTestId('parental-gate-key-7').click()
  await expect(page.getByTestId('parental-gate')).toHaveCount(0)
}

async function openEditMode(page: Page) {
  await page.getByRole('button', { name: 'More options' }).click()
  await page.getByTestId('aac-open-edit-mode').click()
  await mathGate(page)
  await expect(page.getByTestId('aac-edit-mode')).toBeVisible()
}

async function enterPin(page: Page) {
  await page.locator('#builder-pin').fill(PIN)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.locator('#builder-pin')).toHaveCount(0)
}

async function openEditor(page: Page) {
  await page.goto('/talk/edit')
  await mathGate(page)
  await enterPin(page)
  await expect(page.getByRole('heading', { name: 'AAC editor' })).toBeVisible()
}

async function confirmedDownload(page: Page, trigger: string | RegExp, kind: string) {
  await page.getByRole('button', { name: trigger }).click()
  const warning = page.getByTestId('plaintext-export-warning')
  await expect(warning).toHaveAttribute('data-export-kind', kind)
  const dl = page.waitForEvent('download')
  await page.getByTestId('plaintext-export-confirm').click()
  return readFileSync((await (await dl).path())!, 'latin1')
}

test.describe('Privacy hardening', () => {
  test.setTimeout(120_000)

  test('upgrades plaintext data to encrypted storage and keeps it usable', async ({ page }) => {
    await launchFromPlaintext(page, legacyRecords(await freshSettings(page)))

    for (const k of [HISTORY, CHECKINS, BIRTH, COORDS, PROGRESS]) expect(await raw(page, k)).toMatch(/^ssenc1:k1:/)
    const disk = (await raw(page, SETTINGS))!
    expect(disk).toContain('__softStepsSealed')
    for (const s of ['legacy private note', 'legacyrecent', 'legacyhear', 'legacysearch', 'iVBORw0KGgo', 'UklGRiQAAA']) {
      expect(disk).not.toContain(s)
      expect(await plain(page, SETTINGS)).toContain(s)
    }
    expect(await plain(page, BIRTH)).toContain('2018-06-15')
    expect(await plain(page, COORDS)).toContain('39.7684')
    expect(await plain(page, PROGRESS)).toContain('legacy mastered phrase')

    const keyInfo = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((ok) => {
        const r = indexedDB.open('soft-steps-keys')
        r.onsuccess = () => ok(r.result)
      })
      const key = await new Promise<CryptoKey>((ok) => {
        const r = db.transaction('keys').objectStore('keys').get('k1')
        r.onsuccess = () => ok(r.result)
      })
      db.close()
      const exported = await crypto.subtle.exportKey('raw', key).then(() => true, () => false)
      return { extractable: key.extractable, exported }
    })
    expect(keyInfo).toEqual({ extractable: false, exported: false })

    await page.reload()
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    expect(await plain(page, SETTINGS)).toContain(PHOTO)
    const discard = page.getByRole('button', { name: 'Discard' })
    if (await discard.isVisible()) await discard.click()

    // Message history needs the PIN even after the math check.
    await openEditMode(page)
    await page.getByRole('button', { name: 'Message history' }).click()
    await expect(page.getByTestId('pin-gate')).toBeVisible()
    await expect(page.getByText('legacy spoken message')).toHaveCount(0)
    await enterPin(page)
    await expect(page.getByText('legacy spoken message')).toBeVisible()
    await background(page)
    await expect(page.getByText('legacy spoken message')).toHaveCount(0)
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()

    await unlock(page)
    await expect(page.getByText('legacy check-in sentence')).toBeVisible()
    await expect(page.getByTestId('secure-storage-summary')).toContainText('non-extractable')
    await expect(page.getByTestId('device-lock-copy')).toContainText('passcode')
    await spaGo(page, '/privacy')
    await expect(page.getByTestId('privacy-hipaa')).toContainText('does not claim HIPAA compliance')
    await expect(page.getByTestId('privacy-plaintext-exports')).toContainText('recent and other spoken phrases')
    await expect(page.getByText(/no message history, recent or other spoken phrases/)).toBeVisible()

    await openEditor(page)
    await expect(page.locator('img.aac-edit-thumb[src^="data:image/png"]')).toHaveCount(1)
  })

  test('missing key keeps data, keeps Talk working, and allows explicit recovery', async ({ page }) => {
    await launchFromPlaintext(page, legacyRecords(await freshSettings(page)))
    await plain(page, HISTORY)
    await page.goto('/favicon.svg')
    const before = await raw(page, HISTORY)
    await page.evaluate(
      () => new Promise((done) => {
        const r = indexedDB.deleteDatabase('soft-steps-keys')
        r.onsuccess = r.onerror = done
      }),
    )
    await page.goto('/')
    await expect(page.getByTestId('secure-storage-notice')).toBeVisible()
    await expect(page.getByText('Recover board draft?')).toHaveCount(0)
    await page.locator('[data-aac-id="more"]').click()
    await page.getByTestId('aac-speak-btn').click()
    await page.getByTestId('aac-mood-medical-emergency').click()
    await expect(page.getByTestId('aac-emergency-card')).toBeVisible()
    await page.getByTestId('aac-mood-everyday').click()
    expect(await raw(page, HISTORY)).toBe(before)

    await unlock(page)
    await expect(page.getByTestId('aac-backup-unavailable')).toBeVisible()
    await expect(page.getByTestId('secure-storage-summary')).toContainText('could not find the key')
    expect(await raw(page, HISTORY)).toBe(before)
    await page.getByTestId('secure-storage-discard').click()
    await page.getByTestId('destructive-confirm-yes').click()
    await expect(page.locator('#pin')).toBeVisible()
    await unlock(page)
    await expect(page.getByTestId('secure-storage-summary')).toHaveAttribute('data-mode', 'encrypted')
    await expect(page.getByTestId('aac-backup-passphrase')).toBeVisible()
  })

  test('passphrase rules, export warnings, and background lock on the dashboard', async ({ page }) => {
    await launchFromPlaintext(page, legacyRecords(await freshSettings(page)))
    await unlock(page)

    await page.getByTestId('aac-backup-pin').fill(PIN)
    await page.getByTestId('aac-backup-passphrase').fill('567856785678')
    await expect(page.getByTestId('aac-backup-passphrase-hint')).toContainText('PIN')
    await page.getByTestId('aac-backup-passphrase').fill('shortpass')
    await page.getByTestId('aac-backup-passphrase-confirm').fill('shortpass')
    await page.getByTestId('aac-backup-export').click()
    await expect(page.locator('.save-toast')).toContainText('at least 12')

    await page.getByRole('button', { name: 'Export week (text)' }).click()
    await page.getByTestId('plaintext-export-cancel').click()
    await expect(page.getByTestId('plaintext-export-warning')).toHaveCount(0)
    const week = Buffer.from(await confirmedDownload(page, 'Export week (text)', 'week-summary'), 'latin1').toString()
    expect(week).toContain('Sad · Hug')
    expect(week).not.toContain('legacy check-in sentence')
    const pkg = await confirmedDownload(page, /Download board \+ progress/, 'device-package')
    expect(pkg).not.toContain('legacy private note')
    expect(pkg).not.toContain('legacyrecent')
    expect(pkg).not.toContain('legacy mastered phrase')

    // An app-opened file picker keeps the session.
    await page.getByRole('button', { name: /Import on this device/ }).click()
    const chooser = page.waitForEvent('filechooser')
    await page.getByTestId('destructive-confirm-yes').click()
    const fc = await chooser
    await background(page)
    await expect(page).toHaveURL(/\/parent\/dashboard/)
    await fc.setFiles([])

    await page.waitForTimeout(1700)
    await background(page)
    await expect(page).toHaveURL(/\/parent$/)
    await expect(page.getByText('legacy check-in sentence')).toHaveCount(0)
  })

  test('editor exports, print, and session notes', async ({ page }) => {
    await launchFromPlaintext(page, legacyRecords(await freshSettings(page)))
    await openEditor(page)
    const board = await confirmedDownload(page, 'Export AAC board', 'board-json')
    expect(board).toContain('soft-steps-aac-board')
    expect(board).not.toContain('legacyrecent')

    await page.evaluate(() => {
      window.print = () => {
        ;(window as any).__printed = document.getElementById('aac-print-root')?.textContent
      }
    })
    await page.getByRole('button', { name: 'Print PDF / backup' }).click()
    await expect(page.getByTestId('plaintext-export-warning')).toHaveAttribute('data-export-kind', 'print-board')
    await page.getByTestId('plaintext-export-confirm').click()
    expect(await page.evaluate(() => (window as any).__printed)).toContain('Talk board')
    await background(page)
    await expect(page.getByRole('heading', { name: 'AAC editor' })).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('#aac-print-root')).toBeVisible()
    await expect(page.locator('#root')).toBeHidden()
    await page.emulateMedia({ media: 'screen' })
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))

    await page.getByRole('button', { name: 'Session notes' }).click()
    await expect(page.getByText('legacy private note')).toBeVisible()
    await page.getByLabel('Session note', { exact: true }).fill('brand new note')
    await page.getByRole('button', { name: 'Add note' }).click()
    expect(await plain(page, SETTINGS)).toContain('brand new note')
    expect(await raw(page, SETTINGS)).not.toContain('brand new note')

    await background(page)
    await expect(page.getByTestId('parental-gate')).toBeVisible()
    await expect(page.getByText('brand new note')).toHaveCount(0)
  })

  test('Admin exports, QR, and PIN-gated import', async ({ page }) => {
    await launchFromPlaintext(page, legacyRecords(await freshSettings(page)))
    await openEditMode(page)
    await page.getByRole('button', { name: 'Full Admin' }).click()
    const pdf = await confirmedDownload(page, /30 day/, 'iep-pdf')
    expect(pdf).toContain('Searches with no match: 1')
    expect(pdf).not.toContain('legacysearch')

    await page.getByRole('tab', { name: 'Copy / Share' }).click()
    const json = await confirmedDownload(page, /Board-only JSON/, 'admin-json')
    expect(json).not.toContain('legacy private note')
    expect(json).not.toContain('legacyrecent')

    await page.getByRole('button', { name: /Import on this device/ }).click()
    await expect(page.getByTestId('pin-gate')).toBeVisible()
    await enterPin(page)
    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: /Choose file to import/ }).click()
    await (await chooser).setFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(json, 'latin1') })
    await expect(page.getByTestId('destructive-confirm')).toBeVisible()
    await page.getByTestId('destructive-confirm-yes').click()
    await expect(page.getByText(/Board restored \(/)).toBeVisible()
    await expect.poll(() => plain(page, SETTINGS)).not.toContain('legacy private note')
    expect(await plain(page, SETTINGS)).toContain('legacyrecent')

    await page.getByRole('button', { name: /Folder QR/ }).click()
    await page.getByTestId('qr-reveal').click()
    await expect(page.getByTestId('plaintext-export-warning')).toHaveAttribute('data-export-kind', 'folder-qr')
    await page.getByTestId('plaintext-export-confirm').click()
    await expect(page.locator('.aac-qr-frame img')).toBeVisible()

    // The encrypted alternative leads to the backup panel, through the PIN when needed.
    await background(page)
    await openEditMode(page)
    await page.getByRole('button', { name: 'Full Admin' }).click()
    await page.getByRole('button', { name: /30 day/ }).click()
    await page.getByTestId('plaintext-export-use-encrypted').click()
    await expect(page).toHaveURL(/\/parent#encrypted-backup/)
    await page.locator('#pin').fill(PIN)
    await page.getByRole('button', { name: 'Unlock' }).click()
    await expect(page.getByTestId('aac-backup-panel')).toBeInViewport()
  })

  test('vocabulary reset clears side data', async ({ page }) => {
    await launchFromPlaintext(page, legacyRecords(await freshSettings(page)))
    await unlock(page)
    await page.getByTestId('reset-vocabulary').click()
    await page.getByTestId('destructive-confirm-yes').click()
    expect(await plain(page, SETTINGS)).not.toContain('legacy private note')
    expect((await plain(page, COORDS)) ?? '').not.toContain('39.7684')
  })
})
