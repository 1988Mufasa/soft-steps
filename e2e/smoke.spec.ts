import { expect, test, type Page } from '@playwright/test'

const EXPECTED_CORE = [
  ['i', 0, 0],
  ['want', 0, 1],
  ['alldone', 0, 2],
  ['lists-folder', 0, 3],
  ['help', 1, 0],
  ['open', 1, 1],
  ['more', 1, 2],
  ['personal-folder', 1, 3],
  ['potty', 2, 0],
  ['go', 2, 1],
  ['eat', 2, 2],
  ['no', 2, 3],
  ['stop', 3, 0],
  ['play', 3, 1],
  ['actions-folder', 3, 2],
  ['chewy', 3, 3],
] as const

async function seedE2EChallenge(page: Page, answer = '7') {
  await page.addInitScript((ans) => {
    window.__SOFT_STEPS_E2E__ = {
      parentalChallenge: { kind: 'math', prompt: `3 + 4 = ?`, answer: ans },
    }
  }, answer)
}

async function openGrownUpsGate(page: Page) {
  await page.getByRole('button', { name: 'More options' }).click()
  await page.getByRole('menuitem', { name: /Grown-ups/i }).click()
  await expect(page.getByTestId('parental-gate')).toBeVisible()
}

async function enterGateDigits(page: Page, digits: string) {
  for (const d of digits) {
    await page.getByTestId(`parental-gate-key-${d}`).click()
  }
}

async function waitForDefaultPinHash(page: Page) {
  await expect(page.getByTestId('aac-core-grid')).toBeVisible()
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
}

async function seedGrownUpPin(page: Page, pin: string) {
  await page.goto('/')
  await waitForDefaultPinHash(page)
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

async function unlockGrownUps(page: Page, pin: string) {
  await page.goto('/parent')
  await page.locator('#pin').fill(pin)
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page).toHaveURL(/\/parent\/dashboard/)
}

test.describe('Soft Steps smoke', () => {
  test('fixed 4×4 core slots keep order and positions', async ({ page }) => {
    await page.goto('/')
    const grid = page.getByTestId('aac-core-grid')
    await expect(grid).toBeVisible()

    for (const [id, row, col] of EXPECTED_CORE) {
      const cell = grid.locator(`[data-aac-id="${id}"]`)
      await expect(cell).toHaveAttribute('data-aac-row', String(row))
      await expect(cell).toHaveAttribute('data-aac-col', String(col))
    }

    // DOM order of cells with row/col attrs follows motor-planning order.
    const ids = await grid.locator('[data-aac-id]').evaluateAll((nodes) =>
      nodes.map((n) => n.getAttribute('data-aac-id')),
    )
    expect(ids).toEqual(EXPECTED_CORE.map(([id]) => id))
  })

  test('math ParentalGate verifies correct answer', async ({ page }) => {
    await seedE2EChallenge(page, '7')
    await page.goto('/')
    await openGrownUpsGate(page)
    await expect(page.getByTestId('parental-gate-prompt')).toHaveText('3 + 4 = ?')
    await enterGateDigits(page, '7')
    await expect(page.getByTestId('parental-gate')).toHaveCount(0)
    await expect(page).toHaveURL(/\/parent/)
  })

  test('Edit Mode and destructive tools stay gated from Talk', async ({ page }) => {
    await seedE2EChallenge(page, '7')
    // Skip first-run setup so a math unlock opens Edit Mode instead of AacSetup.
    await page.addInitScript(() => {
      ;(window.__SOFT_STEPS_E2E_SEEDS__ ??= []).push((store) => {
        try {
          const raw = store.getItem('soft-steps-settings')
          const settings = raw ? JSON.parse(raw) : {}
          settings.aacLibrary = settings.aacLibrary ?? {}
          settings.aacLibrary.prefs = {
            ...(settings.aacLibrary.prefs ?? {}),
            setupComplete: true,
          }
          store.setItem('soft-steps-settings', JSON.stringify(settings))
        } catch {
          /* ignore */
        }
      })
    })
    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    await expect(page.getByTestId('aac-edit-mode')).toHaveCount(0)
    await expect(page.getByTestId('aac-edit-mode-scrim')).toHaveCount(0)
    await expect(page.getByTestId('destructive-confirm')).toHaveCount(0)
    await expect(page.getByTestId('reset-vocabulary')).toHaveCount(0)

    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByTestId('aac-open-edit-mode').click()
    await expect(page.getByTestId('parental-gate')).toBeVisible()
    await expect(page.getByTestId('aac-edit-mode-scrim')).toHaveCount(0)

    // Wrong answer keeps Edit Mode closed.
    await enterGateDigits(page, '9')
    await expect(page.getByTestId('parental-gate')).toBeVisible()
    await expect(page.getByTestId('aac-edit-mode-scrim')).toHaveCount(0)
    await expect(page.getByTestId('parental-gate-display')).toHaveText('· · ·')

    // Fresh gate after cancel + reopen so the seeded challenge is clean.
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.getByTestId('parental-gate')).toHaveCount(0)
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByTestId('aac-open-edit-mode').click()
    await expect(page.getByTestId('parental-gate')).toBeVisible()
    await enterGateDigits(page, '7')
    await expect(page.getByTestId('parental-gate')).toHaveCount(0)
    await expect(page.getByTestId('aac-edit-mode-scrim')).toBeVisible()
    await expect(page.getByTestId('aac-edit-mode')).toBeVisible()
  })

  test('legacy learning routes redirect to Talk', async ({ page }) => {
    for (const path of ['/abc', '/hub', '/colors', '/online', '/meltdown', '/talk']) {
      await page.goto(path)
      await expect(page).toHaveURL('/')
      await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    }
  })

  test('usage log is not on Talk and has no ungated deep link', async ({ page }) => {
    for (const path of ['/', '/usage', '/usage-log', '/debug/usage', '/parent/usage', '/#usage']) {
      await page.goto(path)
      await expect(page.getByTestId('aac-usage-log')).toHaveCount(0)
      // User-facing Talk must not show usage totals
      if (path === '/' || path.startsWith('/usage') || path.startsWith('/debug') || path.includes('#')) {
        await expect(page.getByTestId('aac-core-grid')).toBeVisible()
      }
    }
  })

  test('service worker registers and Talk stays available offline', async ({ page, context }) => {
    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()

    await page.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false
      const ready = await navigator.serviceWorker.ready
      return Boolean(ready?.active)
    })

    // Confirm precache / workbox cache exists after install.
    const cacheNames = await page.evaluate(async () => caches.keys())
    expect(cacheNames.some((n) => /workbox|precache|pages-cache/i.test(n))).toBe(true)

    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    await expect(page.locator('[data-aac-id="want"]')).toBeVisible()
  })

  test('core tiles expose aria names and toolbar meets tap targets', async ({ page }) => {
    await page.goto('/')
    const want = page.locator('[data-aac-id="want"]')
    await expect(want).toBeVisible()
    await expect(want).toHaveAttribute('aria-label', /want/i)

    const more = page.getByRole('button', { name: 'More options' })
    await expect(more).toBeVisible()
    const box = await more.boundingBox()
    expect(box).toBeTruthy()
    expect(box!.width).toBeGreaterThanOrEqual(44)
    expect(box!.height).toBeGreaterThanOrEqual(44)

    const regulate = page.getByRole('button', { name: 'Regulation mode' })
    await expect(regulate).toBeVisible()
    const regulateBox = await regulate.boundingBox()
    expect(regulateBox).toBeTruthy()
    expect(regulateBox!.width).toBeGreaterThanOrEqual(44)
    expect(regulateBox!.height).toBeGreaterThanOrEqual(44)

    // Keyboard focus is visible on a core tile.
    await want.focus()
    await expect(want).toBeFocused()
  })

  test('grown-up routes and privacy stay reachable offline after SW install', async ({
    page,
    context,
  }) => {
    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    await page.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false
      return Boolean((await navigator.serviceWorker.ready)?.active)
    })

    // Unauthenticated /privacy must not open for kids on Talk.
    await page.goto('/privacy')
    await expect(page).toHaveURL(/\/parent/)
    await expect(page.getByRole('heading', { name: /grown-ups|pin/i }).or(page.locator('#pin'))).toBeVisible()

    const pin = '5678'
    await seedGrownUpPin(page, pin)
    await unlockGrownUps(page, pin)

    // A full page load ends the grown-up session, so unlock again after each one.
    const openPrivacy = async () => {
      await page.goto('/privacy')
      await expect(page).toHaveURL(/\/parent/)
      await unlockGrownUps(page, pin)
      await page.evaluate(() => {
        window.history.pushState({}, '', '/privacy')
        window.dispatchEvent(new PopStateEvent('popstate'))
      })
    }

    // Warm SPA chunks while online so offline navigations hit the caches.
    await openPrivacy()
    await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible()
    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()

    await context.setOffline(true)
    await openPrivacy()
    await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible()
    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
  })

  test('viewport allows caregiver zoom (no user-scalable=no)', async ({ page }) => {
    await page.goto('/')
    const viewport = await page.locator('meta[name="viewport"]').getAttribute('content')
    expect(viewport || '').not.toMatch(/user-scalable\s*=\s*no/i)
    expect(viewport || '').not.toMatch(/maximum-scale\s*=\s*1(\.0)?/i)
  })

  test('dual-mode surface switch opens keyboard without moving core slots', async ({ page }) => {
    await page.goto('/')
    const grid = page.getByTestId('aac-core-grid')
    await expect(grid).toBeVisible()
    await expect(page.getByTestId('aac-surface-switch')).toBeVisible()

    await page.getByTestId('aac-surface-keyboard').click()
    await expect(page.getByTestId('aac-keyboard')).toBeVisible()
    await expect(grid).toHaveCount(0)

    await page.getByTestId('aac-surface-symbols').click()
    await expect(grid).toBeVisible()
    for (const [id, row, col] of EXPECTED_CORE) {
      const cell = grid.locator(`[data-aac-id="${id}"]`)
      await expect(cell).toHaveAttribute('data-aac-row', String(row))
      await expect(cell).toHaveAttribute('data-aac-col', String(col))
    }
  })

  test('Permissions-Policy allows self geolocation and GPS stays off until gated', async ({
    page,
  }) => {
    const policyHeaders: string[] = []
    page.on('response', (res) => {
      if (res.url().includes('127.0.0.1') && res.request().resourceType() === 'document') {
        const v = res.headers()['permissions-policy']
        if (v) policyHeaders.push(v)
      }
    })

    await page.addInitScript(() => {
      ;(window.__SOFT_STEPS_E2E_SEEDS__ ??= []).push((store) => {
        try {
          const raw = store.getItem('soft-steps-settings')
          const settings = raw ? JSON.parse(raw) : {}
          settings.aacLibrary = settings.aacLibrary ?? {}
          settings.aacLibrary.prefs = {
            ...(settings.aacLibrary.prefs ?? {}),
            setupComplete: true,
            contextBarEnabled: true,
            gpsContextEnabled: false,
          }
          store.setItem('soft-steps-settings', JSON.stringify(settings))
        } catch {
          /* ignore */
        }
      })
    })

    let geoCalls = 0
    await page.addInitScript(() => {
      const geo = navigator.geolocation
      if (!geo) return
      const orig = geo.getCurrentPosition.bind(geo)
      geo.getCurrentPosition = ((...args: Parameters<Geolocation['getCurrentPosition']>) => {
        ;(window as unknown as { __softStepsGeoCalls?: number }).__softStepsGeoCalls =
          ((window as unknown as { __softStepsGeoCalls?: number }).__softStepsGeoCalls ?? 0) + 1
        return orig(...args)
      }) as Geolocation['getCurrentPosition']
    })

    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    await expect(page.getByRole('button', { name: /Show Context/i })).toBeVisible()

    geoCalls = await page.evaluate(
      () => (window as unknown as { __softStepsGeoCalls?: number }).__softStepsGeoCalls ?? 0,
    )
    expect(geoCalls).toBe(0)

    await page.getByRole('button', { name: /Show Context/i }).click()
    await expect(page.getByTestId('aac-context-gps-status')).toContainText(/off \(default\)/i)
    // Enable button requires grown-up session — without unlock it should not appear.
    await expect(page.getByTestId('aac-context-enable-gps')).toHaveCount(0)

    const joined = policyHeaders.join(' ')
    expect(joined).toMatch(/geolocation=\(self\)/)
    expect(joined).not.toMatch(/geolocation=\(\)/)
  })

  test('mood switch opens medical card and restores everyday core slots', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('aac-mood-switch')).toBeVisible()
    const talk = page.locator('.aac-comm.aac-main').first()
    await expect(talk).toBeVisible()
    // Default theme class before Medical (high-contrast).
    const beforeTheme = await talk.getAttribute('class')
    await page.getByTestId('aac-mood-medical-emergency').click()
    await expect(page.getByTestId('aac-emergency-card')).toBeVisible()
    const emergencyCard = page.getByTestId('aac-emergency-card')
    const firstPhrase = emergencyCard.locator('.aac-emergency-tile').first()
    const back = emergencyCard.getByTestId('aac-emergency-back')
    await expect(firstPhrase).toBeVisible()
    await expect(back).toBeVisible()
    const phraseBox = await firstPhrase.boundingBox()
    const backBox = await back.boundingBox()
    expect(phraseBox && backBox && phraseBox.y < backBox.y).toBe(true)
    await expect(back).toHaveClass(/btn-ghost/)
    await page.getByTestId('aac-mood-everyday').click()
    const grid = page.getByTestId('aac-core-grid')
    await expect(grid).toBeVisible()
    for (const [id, row, col] of EXPECTED_CORE) {
      const cell = grid.locator(`[data-aac-id="${id}"]`)
      await expect(cell).toHaveAttribute('data-aac-row', String(row))
      await expect(cell).toHaveAttribute('data-aac-col', String(col))
    }
    const after = page.locator('.aac-comm.aac-main').first()
    await expect(after).toBeVisible()
    const afterTheme = await after.getAttribute('class')
    // Everyday must restore the pre-mood theme (not leave high-contrast stuck on).
    expect(afterTheme).toBe(beforeTheme)
    expect(afterTheme || '').not.toMatch(/theme-high-contrast/)
  })

  test('production CSP connect-src is self-only (no ws/wss)', async ({ page }) => {
    await page.goto('/')
    const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')
    expect(csp).toBeTruthy()
    expect(csp!).toMatch(/connect-src 'self'/)
    expect(csp!).not.toMatch(/\bws:/)
    expect(csp!).not.toMatch(/\bwss:/)
  })

  test('Speak stays enabled while same-tile cooldown is active', async ({ page }) => {
    await page.addInitScript(() => {
      ;(window.__SOFT_STEPS_E2E_SEEDS__ ??= []).push((store) => {
        try {
          const raw = store.getItem('soft-steps-settings')
          const settings = raw ? JSON.parse(raw) : {}
          settings.aacLibrary = settings.aacLibrary ?? {}
          settings.aacLibrary.prefs = {
            ...(settings.aacLibrary.prefs ?? {}),
            setupComplete: true,
            messageBar: true,
            repeatCooldownMs: 3000,
            stimDampening: 'off',
          }
          store.setItem('soft-steps-settings', JSON.stringify(settings))
        } catch {
          /* ignore */
        }
      })
    })

    await page.goto('/')
    const grid = page.getByTestId('aac-core-grid')
    await expect(grid).toBeVisible()
    const want = grid.locator('[data-aac-id="want"]')
    await want.click()
    await expect(page.getByTestId('aac-speak-btn')).toBeEnabled()
    // Re-tap same tile → cooldown class; Speak must remain clickable.
    await want.click()
    await expect(want).toHaveClass(/is-cooldown-calm/)
    const speak = page.getByTestId('aac-speak-btn')
    await expect(speak).toBeEnabled()
    await speak.click()
    await expect(speak).toBeVisible()
  })

  test('strict lock hides Grown-ups, blocks routes, keeps Speak/emergency and core slots', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      ;(window.__SOFT_STEPS_E2E_SEEDS__ ??= []).push((store) => {
        try {
          const raw = store.getItem('soft-steps-settings')
          const settings = raw ? JSON.parse(raw) : {}
          settings.aacLibrary = settings.aacLibrary ?? {}
          settings.aacLibrary.prefs = {
            ...(settings.aacLibrary.prefs ?? {}),
            setupComplete: true,
            boardLocked: true,
            strictLockMode: true,
            softKioskEnabled: true,
          }
          store.setItem('soft-steps-settings', JSON.stringify(settings))
          store.setItem(
            'soft-steps-strict-lock-v1',
            JSON.stringify({
              version: 1,
              enabled: true,
              enabledAt: Date.now(),
              secrets: {
                recoveryHash: 'deadbeef',
                recoverySalt: 'cafebabe',
                recoveryIterations: 210000,
              },
              exitFails: 0,
              lockedUntil: 0,
              lockoutsToday: 0,
              dayKey: '2099-1-1',
              failedExitAttemptsTotal: 0,
              breakGlassExitsTotal: 0,
              enabledCount: 1,
              exitedCount: 0,
            }),
          )
        } catch {
          /* ignore */
        }
      })
    })

    await page.goto('/')
    await expect(page.getByTestId('strict-lock-banner')).toBeVisible()
    await expect(page.getByRole('button', { name: 'More options' })).toHaveCount(0)
    await expect(page.getByTestId('aac-lock-btn')).toHaveAttribute(
      'aria-label',
      /Press and hold/i,
    )

    const grid = page.getByTestId('aac-core-grid')
    await expect(grid).toBeVisible()
    for (const [id, row, col] of EXPECTED_CORE) {
      const cell = grid.locator(`[data-aac-id="${id}"]`)
      await expect(cell).toHaveAttribute('data-aac-row', String(row))
      await expect(cell).toHaveAttribute('data-aac-col', String(col))
    }

    await expect(page.getByTestId('aac-speak-btn')).toBeVisible()
    await page.getByTestId('aac-mood-medical-emergency').click()
    await expect(page.getByTestId('aac-emergency-card')).toBeVisible()
    await page.getByTestId('aac-mood-everyday').click()
    await expect(grid).toBeVisible()

    // Short tap does not open math unlock / exit sheet
    await page.getByTestId('aac-lock-btn').click()
    await expect(page.getByTestId('parental-gate')).toHaveCount(0)
    await expect(page.getByTestId('strict-lock-exit')).toHaveCount(0)

    for (const path of ['/parent', '/parent/dashboard', '/privacy', '/talk/edit']) {
      await page.goto(path)
      await expect(page).toHaveURL('/')
      await expect(page.getByTestId('aac-core-grid')).toBeVisible()
      await expect(page.getByTestId('strict-lock-banner')).toBeVisible()
    }
  })

  test('birthday auto-age controls are caregiver-only (not on Talk)', async ({ page }) => {
    const pin = '5678'
    await page.goto('/')
    await waitForDefaultPinHash(page)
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

    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    await expect(page.getByTestId('auto-age-controls')).toHaveCount(0)
    await expect(page.getByTestId('auto-age-notice')).toHaveCount(0)

    await page.goto('/parent')
    await page.locator('#pin').fill(pin)
    await page.getByRole('button', { name: 'Unlock' }).click()
    await expect(page).toHaveURL(/\/parent\/dashboard/)
    await expect(page.getByTestId('auto-age-controls')).toBeVisible()
    await expect(page.getByTestId('auto-age-opt-in')).not.toBeChecked()
    await page.getByTestId('auto-age-opt-in').check()
    await expect(page.getByTestId('auto-age-birth-date')).toBeVisible()
    await page.getByTestId('auto-age-birth-date').fill('2018-06-15')
    const stored = await page.evaluate(() => {
      const raw = window.__SOFT_STEPS_E2E_STORE__!.getItem('soft-steps-profile-birthdates-v1')
      const settings = JSON.parse(window.__SOFT_STEPS_E2E_STORE__!.getItem('soft-steps-settings') || '{}')
      return {
        birthStore: raw,
        settingsRaw: JSON.stringify(settings),
        autoAge: settings.profiles?.[0]?.autoAgeEnabled,
      }
    })
    expect(stored.autoAge).toBe(true)
    expect(stored.birthStore).toContain('2018-06-15')
    expect(stored.settingsRaw).not.toContain('2018-06-15')

    await page.goto('/')
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()
    await expect(page.getByTestId('auto-age-controls')).toHaveCount(0)
    await expect(page.getByTestId('auto-age-notice')).toHaveCount(0)
  })

  test('strict lock off keeps Grown-ups reachable', async ({ page }) => {
    await page.addInitScript(() => {
      ;(window.__SOFT_STEPS_E2E_SEEDS__ ??= []).push((store) => {
        try {
          const raw = store.getItem('soft-steps-settings')
          const settings = raw ? JSON.parse(raw) : {}
          settings.aacLibrary = settings.aacLibrary ?? {}
          settings.aacLibrary.prefs = {
            ...(settings.aacLibrary.prefs ?? {}),
            setupComplete: true,
            boardLocked: false,
            strictLockMode: false,
          }
          store.setItem('soft-steps-settings', JSON.stringify(settings))
          store.removeItem('soft-steps-strict-lock-v1')
        } catch {
          /* ignore */
        }
      })
    })
    await page.goto('/')
    await expect(page.getByTestId('strict-lock-banner')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'More options' })).toBeVisible()
    await page.goto('/privacy')
    await expect(page).toHaveURL(/\/parent/)
  })
})
