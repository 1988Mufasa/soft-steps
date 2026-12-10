/**
 * Capture Soft Steps store screenshots from the running PWA (Talk board).
 * Landscape phone + tablet viewports. Does not change app behavior.
 *
 * Usage:
 *   npm run preview   # or: npm run dev -- --host 127.0.0.1 --port 5173
 *   npm run store:screenshots
 *
 * Env:
 *   STORE_SHOT_URL   default http://127.0.0.1:4173/
 *   STORE_SHOT_OUT   default store/screenshots
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const outDir = process.env.STORE_SHOT_OUT || join(root, 'store/screenshots')
const baseUrl = (process.env.STORE_SHOT_URL || 'http://127.0.0.1:4173/').replace(/\/?$/, '/')

const VIEWPORTS = [
  {
    id: 'phone-landscape',
    label: 'Phone landscape (iPhone 14 Pro Max class)',
    width: 2796,
    height: 1290,
    deviceScaleFactor: 1,
    file: 'talk-phone-landscape-2796x1290.png',
  },
  {
    id: 'tablet-landscape',
    label: 'Tablet landscape (iPad Pro 12.9 class)',
    width: 2732,
    height: 2048,
    deviceScaleFactor: 1,
    file: 'talk-tablet-landscape-2732x2048.png',
  },
  {
    id: 'phone-landscape-play',
    label: 'Phone landscape (Play-friendly 16:9)',
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    file: 'talk-phone-landscape-1920x1080.png',
  },
  {
    id: 'tablet-landscape-play',
    label: 'Tablet landscape (Play 10-inch class)',
    width: 2560,
    height: 1600,
    deviceScaleFactor: 1,
    file: 'talk-tablet-landscape-2560x1600.png',
  },
]

async function waitForServer(url, attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url, { redirect: 'manual' })
      if (res.ok || res.status === 304) return
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Server not reachable at ${url}. Start preview/dev first.`)
}

async function loadPlaywright() {
  try {
    const require = createRequire(join(root, 'package.json'))
    return require('playwright')
  } catch {
    console.log('Installing playwright (dev, one-time for screenshot capture)…')
    await new Promise((resolve, reject) => {
      const child = spawn('npm', ['install', '--no-save', 'playwright@1.55.0'], {
        cwd: root,
        stdio: 'inherit',
        env: process.env,
      })
      child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`npm install failed: ${code}`))))
    })
    const require = createRequire(join(root, 'package.json'))
    return require('playwright')
  }
}

async function main() {
  mkdirSync(outDir, { recursive: true })
  await waitForServer(baseUrl)

  const { chromium } = await loadPlaywright()
  const browser = await chromium.launch({
    headless: true,
    channel: process.env.STORE_SHOT_CHANNEL || undefined,
    args: ['--font-render-hinting=none'],
  })

  const results = []
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.deviceScaleFactor,
      isMobile: vp.id.includes('phone'),
      hasTouch: true,
      colorScheme: 'light',
      reducedMotion: 'reduce',
    })
    // Skip first-run onboarding / install banners where possible
    await context.addInitScript(() => {
      try {
        localStorage.setItem('soft-steps-onboard-v1', '1')
      } catch {
        /* ignore */
      }
    })
    const page = await context.newPage()
    await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 60000 })
    // Landscape Talk board is the store hero surface
    await page.waitForSelector('.app-shell, body', { timeout: 30000 })
    await page.waitForTimeout(1200)
    // Dismiss common overlays if present
    for (const sel of [
      'button:has-text("Got it")',
      'button:has-text("Continue")',
      'button:has-text("Skip")',
      'button:has-text("Start talking")',
      '[aria-label="Close"]',
    ]) {
      const btn = page.locator(sel).first()
      if (await btn.count()) {
        try {
          await btn.click({ timeout: 800 })
        } catch {
          /* ignore */
        }
      }
    }
    await page.waitForTimeout(400)
    const outPath = join(outDir, vp.file)
    await page.screenshot({ path: outPath, fullPage: false, type: 'png' })
    results.push({ ...vp, path: outPath })
    await context.close()
    console.log(`Wrote ${vp.file} (${vp.width}x${vp.height})`)
  }

  await browser.close()

  const manifest = {
    capturedAt: new Date().toISOString(),
    baseUrl,
    shots: results.map((r) => ({
      id: r.id,
      label: r.label,
      file: r.file,
      size: `${r.width}x${r.height}`,
    })),
  }
  writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  writeFileSync(
    join(outDir, 'README.md'),
    `# Soft Steps — store screenshots

Captured from the running PWA Talk board (landscape).

| File | Viewport |
|------|----------|
${results.map((r) => `| \`${r.file}\` | ${r.label} (${r.width}×${r.height}) |`).join('\n')}

Re-capture:

\`\`\`bash
npm run build && npm run preview &
npm run store:screenshots
\`\`\`

Or against Vite dev: \`STORE_SHOT_URL=http://127.0.0.1:5173/ npm run store:screenshots\`
`,
  )
  console.log(`Done. ${results.length} screenshots → ${outDir}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
