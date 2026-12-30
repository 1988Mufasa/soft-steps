import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test'

const PORT = 4173
const BASE_URL = `http://127.0.0.1:${PORT}`

/**
 * Device matrix for Soft Steps AAC (landscape-first).
 * Smoke stays on desktop; matrix specs run across emulated viewports.
 * Force Chromium for every project so CI only installs one browser engine.
 */
function chromiumDevice(device: (typeof devices)[string]) {
  return {
    ...device,
    browserName: 'chromium' as const,
    defaultBrowserType: 'chromium' as const,
  }
}

const deviceMatrixProjects = [
  {
    name: 'ipad-pro-landscape',
    use: chromiumDevice(devices['iPad Pro 11 landscape']),
  },
  {
    name: 'ipad-mini-landscape',
    use: chromiumDevice(devices['iPad Mini landscape']),
  },
  {
    name: 'iphone-landscape',
    use: chromiumDevice(devices['iPhone 14 landscape']),
  },
  {
    // No Pixel Tablet descriptor in Playwright — Galaxy Tab S9 landscape is the Android tablet stand-in.
    name: 'pixel-tablet-landscape',
    use: chromiumDevice(devices['Galaxy Tab S9 landscape']),
  },
  {
    name: 'pixel-phone-landscape',
    use: chromiumDevice(devices['Pixel 7 landscape']),
  },
  {
    name: 'small-android-landscape',
    use: chromiumDevice(devices['Galaxy S8 landscape']),
  },
] as const

const config: PlaywrightTestConfig = {
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Two workers in CI: matrix projects share one preview server; keep wall time under the job budget.
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  webServer: {
    // Preview serves dist. E2E math seeds need VITE_SOFT_STEPS_CI=1 at build time;
    // store / beta builds leave the flag unset so production ignores the hooks.
    command: `VITE_SOFT_STEPS_CI=1 npm run build && npm run preview -- --host 127.0.0.1 --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    {
      name: 'desktop-chrome',
      testMatch: /.*\.spec\.ts/,
      use: chromiumDevice(devices['Desktop Chrome']),
    },
    ...deviceMatrixProjects.map((p) => ({
      name: p.name,
      testMatch: /device-matrix\.spec\.ts/,
      use: p.use,
    })),
  ],
}

export default defineConfig(config)
