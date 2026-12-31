import { expect, test, type Page } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CAREGIVER_PIN = '5678'
const GOOD_PASSPHRASE = 'correct-horse-backup'
const BAD_PASSPHRASE = 'wrong-passphrase-xx'

/** Seed a non-default PBKDF2 PIN so ParentGate skips the first-time change step. */
async function seedGrownUpPin(page: Page, pin = CAREGIVER_PIN) {
  await page.goto('/')
  await expect(page.getByTestId('aac-core-grid')).toBeVisible()
  // Default PIN hash is written asynchronously on first load; wait so it cannot overwrite the seed.
  await page.waitForFunction(() => {
    try {
      const raw = window.__SOFT_STEPS_E2E_STORE__!.getItem('soft-steps-settings')
      if (!raw) return false
      const settings = JSON.parse(raw) as { pinHash?: string; pinSalt?: string }
      return Boolean(settings.pinHash && settings.pinSalt)
    } catch {
      return false
    }
  })
  await page.evaluate(async (p) => {
    const toHex = (buf: ArrayBuffer) =>
      [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
    const saltBytes = crypto.getRandomValues(new Uint8Array(16))
    const salt = toHex(saltBytes.buffer)
    const enc = new TextEncoder()
    const baseKey = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, [
      'deriveBits',
    ])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: saltBytes, iterations: 210_000, hash: 'SHA-256' },
      baseKey,
      256,
    )
    const pinHash = toHex(bits)
    const raw = window.__SOFT_STEPS_E2E_STORE__!.getItem('soft-steps-settings')
    const settings = raw ? JSON.parse(raw) : {}
    settings.pin = ''
    settings.pinHash = pinHash
    settings.pinSalt = salt
    settings.pinIterations = 210_000
    settings.pinIsDefault = false
    settings.aacLibrary = settings.aacLibrary ?? {}
    settings.aacLibrary.prefs = {
      ...(settings.aacLibrary.prefs ?? {}),
      setupComplete: true,
    }
    window.__SOFT_STEPS_E2E_STORE__!.setItem('soft-steps-settings', JSON.stringify(settings))
    await window.__SOFT_STEPS_E2E_STORE__!.flush()
  }, pin)
}

async function unlockParentDashboard(page: Page, pin = CAREGIVER_PIN) {
  // Reload so AppContext reads the seeded hash after the async default-PIN migrate.
  await page.goto('/')
  await expect(page.getByTestId('aac-core-grid')).toBeVisible()
  await page.goto('/parent')
  await expect(page.getByRole('heading', { name: /Grown-up area/i })).toBeVisible()
  await page.locator('#pin').fill(pin)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page).toHaveURL(/\/parent\/dashboard/)
  await expect(page.getByTestId('aac-backup-panel')).toBeVisible({ timeout: 30_000 })
}

async function confirmDestructive(page: Page, confirmLabel: RegExp) {
  const modal = page.getByTestId('destructive-confirm')
  await expect(modal).toBeVisible()
  await modal.getByRole('button', { name: confirmLabel }).click()
  await expect(modal).toHaveCount(0)
}

test.describe('Encrypted backup round-trip', () => {
  test.setTimeout(180_000)

  test('export → wrong passphrase / tamper rejected → restore succeeds', async ({ page }) => {
    await seedGrownUpPin(page)
    await unlockParentDashboard(page)

    const panel = page.getByTestId('aac-backup-panel')
    await panel.getByTestId('aac-backup-pin').fill(CAREGIVER_PIN)
    await panel.getByTestId('aac-backup-passphrase').fill(GOOD_PASSPHRASE)
    await panel.getByTestId('aac-backup-passphrase-confirm').fill(GOOD_PASSPHRASE)

    const downloadPromise = page.waitForEvent('download', { timeout: 120_000 })
    await panel.getByTestId('aac-backup-export').click()
    const download = await downloadPromise
    const suggested = download.suggestedFilename()
    expect(suggested).toMatch(/\.softsteps-backup$/)

    const exportPath = join(tmpdir(), suggested)
    await download.saveAs(exportPath)
    const exportedRaw = readFileSync(exportPath, 'utf8')
    const envelope = JSON.parse(exportedRaw) as {
      encrypted: boolean
      format?: string
      version: number
      ciphertext: string
    }
    expect(envelope.encrypted).toBe(true)
    expect(envelope.format).toBe('softsteps-backup')
    expect(envelope.version).toBe(3)
    await expect(page.locator('.save-toast')).toContainText(/Encrypted backup downloaded/i, {
      timeout: 30_000,
    })

    // Mark a local setting so restore replace is observable after reload.
    await page.evaluate(async () => {
      const raw = window.__SOFT_STEPS_E2E_STORE__!.getItem('soft-steps-settings')
      if (!raw) return
      const settings = JSON.parse(raw)
      settings.ageBand = '3-4'
      window.__SOFT_STEPS_E2E_STORE__!.setItem('soft-steps-settings', JSON.stringify(settings))
    await window.__SOFT_STEPS_E2E_STORE__!.flush()
    })

    // Wrong passphrase
    await panel.getByTestId('aac-backup-pin').fill(CAREGIVER_PIN)
    await panel.getByTestId('aac-backup-passphrase').fill(BAD_PASSPHRASE)
    await panel.getByTestId('aac-backup-import').click()
    await confirmDestructive(page, /Pick backup file/i)
    await panel.getByTestId('aac-backup-file-input').setInputFiles(exportPath)
    await expect(page.locator('.save-toast')).toContainText(/wrong passphrase|tampered/i, {
      timeout: 120_000,
    })
    await expect(page.getByTestId('aac-backup-preview')).toHaveCount(0)

    // Tampered ciphertext (valid envelope shape, AES-GCM must fail)
    const tampered = structuredClone(envelope)
    const bytes = Uint8Array.from(atob(tampered.ciphertext), (c) => c.charCodeAt(0))
    bytes[0] = (bytes[0]! + 1) % 256
    let binary = ''
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]!)
    tampered.ciphertext = btoa(binary)
    const tamperedPath = join(tmpdir(), `tampered-${suggested}`)
    writeFileSync(tamperedPath, JSON.stringify(tampered, null, 2))

    await panel.getByTestId('aac-backup-pin').fill(CAREGIVER_PIN)
    await panel.getByTestId('aac-backup-passphrase').fill(GOOD_PASSPHRASE)
    await panel.getByTestId('aac-backup-import').click()
    await confirmDestructive(page, /Pick backup file/i)
    await panel.getByTestId('aac-backup-file-input').setInputFiles(tamperedPath)
    await expect(page.locator('.save-toast')).toContainText(/wrong passphrase|tampered/i, {
      timeout: 120_000,
    })
    await expect(page.getByTestId('aac-backup-preview')).toHaveCount(0)

    // Good file → preview → replace restore
    await panel.getByTestId('aac-backup-pin').fill(CAREGIVER_PIN)
    await panel.getByTestId('aac-backup-passphrase').fill(GOOD_PASSPHRASE)
    await panel.getByTestId('aac-backup-import').click()
    await confirmDestructive(page, /Pick backup file/i)
    await panel.getByTestId('aac-backup-file-input').setInputFiles(exportPath)
    const preview = page.getByTestId('aac-backup-preview')
    await expect(preview).toBeVisible({ timeout: 120_000 })
    await preview.getByLabel(/Replace/i).check()
    await preview.getByTestId('aac-backup-confirm-restore').check()

    await preview.getByTestId('aac-backup-do-restore').click()
    await confirmDestructive(page, /Restore now/i)
    await expect(page.locator('.save-toast')).toContainText(/Backup restored/i, {
      timeout: 60_000,
    })
    await page.waitForURL(/\/parent\/dashboard|\//, { timeout: 30_000 })
    // After reload the session may be cleared — re-check settings on Talk/home storage.
    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    const snapshot = await page.evaluate(() => ({
      keyId: JSON.parse(localStorage.getItem('soft-steps-pre-restore-snapshot') || '{}').keyId,
      legacyKey: localStorage.getItem('soft-steps-snapshot-device-key'),
    }))
    expect(snapshot).toEqual({ keyId: 'k1', legacyKey: null })
    const ageBand = await page.evaluate(() => {
      const raw = window.__SOFT_STEPS_E2E_STORE__!.getItem('soft-steps-settings')
      return raw ? (JSON.parse(raw) as { ageBand?: string }).ageBand : null
    })
    // Exported payload came from DEFAULT-ish settings before we forced 3-4 — restore replace
    // should not leave the tampered 3-4 marker if the backup held a different band.
    expect(ageBand).not.toBe('3-4')
  })
})
