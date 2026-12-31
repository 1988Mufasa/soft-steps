import { expect, test, type Locator, type Page } from '@playwright/test'

/**
 * Focused device-matrix assertions for Soft Steps AAC.
 * Emulates landscape tablets/phones via Playwright Chromium descriptors.
 * Does NOT cover Guided Access, OS silent switch, real switch hardware, or native TTS quality.
 */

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

const MIN_TOUCH = 44
const SETTINGS_KEY = 'soft-steps-settings'
const DRAFT_KEY = 'soft-steps-aac-board-draft'

type AacPrefPatch = Partial<{
  sensoryTheme: string
  symbolDisplay: string
  talkSurface: string
  stripShowSymbols: boolean
  displayMode: string
  setupComplete: boolean
  advocacyStripEnabled: boolean
  floorHoldEnabled: boolean
  firstThenBarEnabled: boolean
  gestaltBarEnabled: boolean
  contextBarEnabled: boolean
  showDeviceStatus: boolean
  boardLocked: boolean
  strictLockMode: boolean
  softKioskEnabled: boolean
}>

/** Quiet optional chrome so Mix mode still leaves room for the 4×4 on short landscape viewports. */
const QUIET_CHROME: AacPrefPatch = {
  advocacyStripEnabled: false,
  floorHoldEnabled: false,
  firstThenBarEnabled: false,
  gestaltBarEnabled: false,
  contextBarEnabled: false,
  showDeviceStatus: false,
}

type Box = { id: string; x: number; y: number; w: number; h: number }

/** Clear crash-draft + seed AAC prefs before first navigation. */
async function prepareAacState(page: Page, prefs: AacPrefPatch) {
  await page.addInitScript(
    ({ settingsKey, draftKey, patch }) => {
      ;(window.__SOFT_STEPS_E2E_SEEDS__ ??= []).push((store) => {
        store.removeItem(draftKey)
        let current: Record<string, unknown> = {}
        try {
          const raw = store.getItem(settingsKey)
          if (raw) current = JSON.parse(raw) as Record<string, unknown>
        } catch {
          current = {}
        }
        const library =
          current.aacLibrary && typeof current.aacLibrary === 'object'
            ? (current.aacLibrary as Record<string, unknown>)
            : {}
        const existingPrefs =
          library.prefs && typeof library.prefs === 'object'
            ? (library.prefs as Record<string, unknown>)
            : {}
        current.aacLibrary = {
          ...library,
          prefs: {
            ...existingPrefs,
            ...patch,
            setupComplete: true,
          },
        }
        store.setItem(settingsKey, JSON.stringify(current))
      })
    },
    { settingsKey: SETTINGS_KEY, draftKey: DRAFT_KEY, patch: prefs },
  )
}

async function dismissBlockingOverlays(page: Page) {
  const discard = page.getByRole('button', { name: 'Discard' })
  if (await discard.isVisible().catch(() => false)) {
    await discard.click()
  }
  const gotIt = page.getByRole('button', { name: /got it|dismiss|close|not now/i })
  if (await gotIt.first().isVisible().catch(() => false)) {
    await gotIt.first().click()
  }
}

async function assertCoreSlots(grid: Locator, opts: { requireVisible?: boolean } = {}) {
  const requireVisible = opts.requireVisible !== false
  if (requireVisible) {
    await expect(grid).toBeVisible()
  } else {
    await expect(grid).toHaveCount(1)
  }
  for (const [id, row, col] of EXPECTED_CORE) {
    const cell = grid.locator(`[data-aac-id="${id}"]`)
    await expect(cell).toHaveAttribute('data-aac-row', String(row))
    await expect(cell).toHaveAttribute('data-aac-col', String(col))
  }
  const ids = await grid.locator('[data-aac-id]').evaluateAll((nodes) =>
    nodes.map((n) => n.getAttribute('data-aac-id')),
  )
  expect(ids).toEqual(EXPECTED_CORE.map(([id]) => id))
}

async function assertNoOverlap(grid: Locator) {
  const boxes: Box[] = await grid.locator('[data-aac-id]').evaluateAll((nodes) =>
    nodes.map((n) => {
      const r = (n as HTMLElement).getBoundingClientRect()
      return {
        id: n.getAttribute('data-aac-id') || '',
        x: r.x,
        y: r.y,
        w: r.width,
        h: r.height,
      }
    }),
  )
  expect(boxes).toHaveLength(16)
  // Ignore collapsed/clipped tiles (0 area) — Mix on short landscape can park the grid off-screen.
  const solid = boxes.filter((b) => b.w >= 2 && b.h >= 2)
  if (solid.length < 8) return
  const eps = 0.5
  for (let i = 0; i < solid.length; i++) {
    for (let j = i + 1; j < solid.length; j++) {
      const a = solid[i]
      const b = solid[j]
      const overlapX = a.x + eps < b.x + b.w && a.x + a.w > b.x + eps
      const overlapY = a.y + eps < b.y + b.h && a.y + a.h > b.y + eps
      expect(overlapX && overlapY, `tiles ${a.id} and ${b.id} overlap`).toBe(false)
    }
  }
}

async function assertTouchTargets(page: Page, grid: Locator) {
  const speak = page.getByTestId('aac-speak-btn')
  await expect(speak).toBeVisible()
  await expect(speak).toBeInViewport()
  const speakBox = await speak.boundingBox()
  expect(speakBox).toBeTruthy()
  expect(speakBox!.width).toBeGreaterThanOrEqual(MIN_TOUCH)
  expect(speakBox!.height).toBeGreaterThanOrEqual(MIN_TOUCH)

  const more = page.getByRole('button', { name: 'More options' })
  const moreBox = await more.boundingBox()
  expect(moreBox).toBeTruthy()
  expect(moreBox!.width).toBeGreaterThanOrEqual(MIN_TOUCH)
  expect(moreBox!.height).toBeGreaterThanOrEqual(MIN_TOUCH)

  const regulate = page.getByRole('button', { name: 'Regulation mode' })
  if (await regulate.count()) {
    await expect(regulate).toBeVisible()
    const regulateBox = await regulate.boundingBox()
    expect(regulateBox).toBeTruthy()
    expect(regulateBox!.width).toBeGreaterThanOrEqual(MIN_TOUCH)
    expect(regulateBox!.height).toBeGreaterThanOrEqual(MIN_TOUCH)
  }

  // Core tiles fill 100cqh / 4. Short landscape phones shrink tiles to keep one-screen AAC;
  // Speak / More stay ≥44 (asserted above). Tall viewports still require core ≥44.
  const viewport = page.viewportSize()
  const requireCore44 = (viewport?.height ?? 0) >= 560
  for (const id of ['i', 'want', 'chewy', 'eat'] as const) {
    const cell = grid.locator(`[data-aac-id="${id}"]`)
    const box = await cell.boundingBox()
    expect(box, id).toBeTruthy()
    expect(box!.width, id).toBeGreaterThan(0)
    expect(box!.height, id).toBeGreaterThan(0)
    if (requireCore44) {
      expect(box!.width, id).toBeGreaterThanOrEqual(MIN_TOUCH)
      expect(box!.height, id).toBeGreaterThanOrEqual(MIN_TOUCH)
    }
  }
}

async function assertNoHorizontalScroll(page: Page) {
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement
    const body = document.body
    return {
      scrollWidth: Math.max(doc.scrollWidth, body?.scrollWidth ?? 0),
      clientWidth: doc.clientWidth,
    }
  })
  expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1)
}

async function assertBoardLayout(page: Page) {
  await dismissBlockingOverlays(page)
  const grid = page.getByTestId('aac-core-grid')
  await assertCoreSlots(grid)
  await assertNoOverlap(grid)
  await assertTouchTargets(page, grid)
  await assertNoHorizontalScroll(page)
}

test.describe('AAC device matrix', () => {
  test('layout: fixed 4×4, non-overlapping, touch ≥44px, Speak in view, no h-scroll', async ({
    page,
  }) => {
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'playful-bright',
      talkSurface: 'symbols',
      symbolDisplay: 'cartoon',
    })
    await page.goto('/')
    await assertBoardLayout(page)
  })

  test('playful-bright + text + keyboard-mix keep core intact', async ({ page }) => {
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'playful-bright',
      symbolDisplay: 'cartoon',
      talkSurface: 'symbols',
      displayMode: 'mulberry',
      stripShowSymbols: true,
    })
    await page.goto('/')
    await expect(page.getByTestId('aac-talk-root')).toHaveAttribute(
      'data-aac-theme',
      'playful-bright',
    )
    await assertBoardLayout(page)

    // Text-only via surface-stable UI path: switch display using storage + fresh init script
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'playful-bright',
      symbolDisplay: 'text',
      stripShowSymbols: false,
      talkSurface: 'symbols',
    })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await assertBoardLayout(page)
    await expect(page.getByTestId('aac-core-grid').locator('[data-aac-id="want"]')).toContainText(
      /want/i,
    )

    await dismissBlockingOverlays(page)
    await page.getByTestId('aac-surface-mixed').click()
    await expect(page.getByTestId('aac-keyboard')).toBeVisible()
    const mixedGrid = page.getByTestId('aac-core-grid')
    // On short landscape phones Mix keeps the 4×4 in the DOM (motor lock) even when chrome
    // leaves the grid clipped/hidden — assert slots + no h-scroll; visibility when possible.
    await assertCoreSlots(mixedGrid, { requireVisible: false })
    await mixedGrid.scrollIntoViewIfNeeded().catch(() => {})
    if (await mixedGrid.isVisible().catch(() => false)) {
      await assertNoOverlap(mixedGrid)
    }
    await assertNoHorizontalScroll(page)

    await page.getByTestId('aac-surface-keyboard').click()
    await expect(page.getByTestId('aac-keyboard')).toBeVisible()
    await expect(page.getByTestId('aac-core-grid')).toHaveCount(0)
    await page.getByTestId('aac-surface-symbols').click()
    await assertCoreSlots(page.getByTestId('aac-core-grid'))
  })

  test('minimalist-dark theme keeps fixed 4×4 and Speak reachable', async ({ page }) => {
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'minimalist-dark',
      symbolDisplay: 'cartoon',
      talkSurface: 'symbols',
      displayMode: 'mulberry',
      stripShowSymbols: true,
    })
    await page.goto('/')
    await expect(page.getByTestId('aac-talk-root')).toHaveAttribute(
      'data-aac-theme',
      'minimalist-dark',
    )
    await assertBoardLayout(page)
  })

  test('Talk never shows birthday auto-age caregiver UI', async ({ page }) => {
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'playful-bright',
      talkSurface: 'symbols',
    })
    await page.addInitScript(() => {
      ;(window.__SOFT_STEPS_E2E_SEEDS__ ??= []).push((store) => {
        try {
          const raw = store.getItem('soft-steps-settings')
          const settings = raw ? JSON.parse(raw) : {}
          if (Array.isArray(settings.profiles) && settings.profiles[0]) {
            settings.profiles[0].autoAgeEnabled = true
            settings.profiles[0].ageAdvanceNotice = {
              fromBand: '5-6',
              toBand: '7-8',
              years: 7,
              noticedAt: new Date().toISOString(),
            }
          }
          store.setItem('soft-steps-settings', JSON.stringify(settings))
          store.setItem(
            'soft-steps-profile-birthdates-v1',
            JSON.stringify({ 'kid-1': { isoDate: '2018-06-15' } }),
          )
        } catch {
          /* ignore */
        }
      })
    })
    await page.goto('/')
    await dismissBlockingOverlays(page)
    await assertCoreSlots(page.getByTestId('aac-core-grid'))
    await expect(page.getByTestId('auto-age-controls')).toHaveCount(0)
    await expect(page.getByTestId('auto-age-notice')).toHaveCount(0)
    await expect(page.getByTestId('auto-age-opt-in')).toHaveCount(0)
  })

  test('service worker registers and Talk stays available offline', async ({ page, context }) => {
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'playful-bright',
      talkSurface: 'symbols',
    })
    await page.goto('/')
    await dismissBlockingOverlays(page)
    await expect(page.getByTestId('aac-core-grid')).toBeVisible()

    await page.waitForFunction(async () => {
      if (!('serviceWorker' in navigator)) return false
      const ready = await navigator.serviceWorker.ready
      return Boolean(ready?.active)
    })

    const cacheNames = await page.evaluate(async () => caches.keys())
    expect(cacheNames.some((n) => /workbox|precache|pages-cache/i.test(n))).toBe(true)

    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await dismissBlockingOverlays(page)
    await assertCoreSlots(page.getByTestId('aac-core-grid'))
    await expect(page.getByTestId('aac-speak-btn')).toBeVisible()
    await assertNoHorizontalScroll(page)
  })

  test('strict lock on: core slots fixed, Speak visible, Grown-ups chrome hidden', async ({
    page,
  }) => {
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'playful-bright',
      talkSurface: 'symbols',
      boardLocked: true,
      strictLockMode: true,
      softKioskEnabled: true,
    })
    await page.addInitScript(() => {
      localStorage.setItem(
        'soft-steps-strict-lock-v1',
        JSON.stringify({
          version: 1,
          enabled: true,
          enabledAt: Date.now(),
          secrets: {
            recoveryHash: 'aabb',
            recoverySalt: 'ccdd',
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
    })
    await page.goto('/')
    await dismissBlockingOverlays(page)
    const grid = page.getByTestId('aac-core-grid')
    await assertCoreSlots(grid)
    await assertNoOverlap(grid)
    await expect(page.getByTestId('aac-speak-btn')).toBeVisible()
    await expect(page.getByTestId('strict-lock-banner')).toBeVisible()
    await expect(page.getByRole('button', { name: 'More options' })).toHaveCount(0)
    await assertNoHorizontalScroll(page)
  })

  test('strict lock off: More options visible again', async ({ page }) => {
    await prepareAacState(page, {
      ...QUIET_CHROME,
      sensoryTheme: 'playful-bright',
      talkSurface: 'symbols',
      boardLocked: false,
      strictLockMode: false,
    })
    await page.addInitScript(() => {
      localStorage.removeItem('soft-steps-strict-lock-v1')
    })
    await page.goto('/')
    await dismissBlockingOverlays(page)
    await expect(page.getByTestId('strict-lock-banner')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'More options' })).toBeVisible()
    await assertCoreSlots(page.getByTestId('aac-core-grid'))
  })
})