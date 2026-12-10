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
})
