/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'

const isTest = process.env.VITEST === 'true'

/** Production CSP — offline AAC shell. No ws/wss (those are Vite HMR only). */
const CSP_CONNECT_PROD = "connect-src 'self'"
/** Dev-only: Vite HMR websocket. Never shipped in dist/index.html. */
const CSP_CONNECT_DEV = "connect-src 'self' ws: wss:"

/**
 * Meta CSP cannot enforce frame-ancestors (browsers ignore it there).
 * Vite preview/dev send it as an HTTP header. Hosted PWA hosts must do the same.
 * Capacitor WebView is not iframed; client frame-busting remains in headers.ts.
 */
const CSP_HTTP_PROD =
  "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-src 'none'; form-action 'self'"

function securityHeaders(): Plugin {
  const apply = (_req: unknown, res: { setHeader: (k: string, v: string) => void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'SAMEORIGIN')
    res.setHeader('Content-Security-Policy', CSP_HTTP_PROD)
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader(
      'Permissions-Policy',
      'camera=(self), microphone=(self), geolocation=(self), payment=(), on-device-speech-recognition=(self)',
    )
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
    next()
  }
  return {
    name: 'soft-steps-security-headers',
    configureServer(server) {
      server.middlewares.use(apply)
    },
    configurePreviewServer(server) {
      server.middlewares.use(apply)
    },
  }
}

/**
 * Keep production CSP tight (connect-src 'self' only). During `vite`/`vite --host`
 * inject ws/wss so HMR works; build/preview leave index.html unchanged.
 */
function cspDevWebSocket(): Plugin {
  return {
    name: 'soft-steps-csp-dev-websocket',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.server) return html
        return html.replace(CSP_CONNECT_PROD, CSP_CONNECT_DEV)
      },
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    securityHeaders(),
    cspDevWebSocket(),
    // Skip PWA plugin under Vitest — registration is covered by Playwright smoke.
    ...(isTest
      ? []
      : [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['favicon.svg', 'icons/*.png', 'icons/*.svg', 'vsd/*.svg'],
            manifest: {
              name: 'Soft Steps',
              short_name: 'Soft Steps',
              description:
                'Autism AAC communication device for ages 3–18 and adults — Talk board, Mulberry symbols, First–Then, and calm supports. Offline-first after install; Talk board works without network.',
              theme_color: '#3661B0',
              background_color: '#F5F6F8',
              display: 'standalone',
              display_override: ['standalone', 'fullscreen', 'minimal-ui'],
              orientation: 'landscape',
              start_url: '/',
              scope: '/',
              id: '/',
              lang: 'en',
              categories: ['education', 'kids', 'lifestyle'],
              icons: [
                {
                  src: '/icons/icon-192.png',
                  sizes: '192x192',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: '/icons/icon-512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: '/icons/icon-512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'maskable',
                },
              ],
            },
            workbox: {
              // Precache app shell + fonts. Mulberry SVGs (~3.4k) are runtime-cached on use
              // so the service worker install stays lean; Capacitor ships the full set offline.
              globPatterns: [
                '**/*.{js,css,html,ico,png,svg,woff2,woff,webmanifest}',
                'symbols/*.{json,txt,csv}',
              ],
              globIgnores: ['**/symbols/mulberry/**', '**/store/**'],
              navigateFallback: '/index.html',
              navigateFallbackDenylist: [/^\/api\//],
              runtimeCaching: [
                {
                  urlPattern: /\/symbols\/mulberry\/.*\.svg$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'mulberry-symbols',
                    // Core + fringe AAC symbols — keep a large offline set on tablet installs.
                    expiration: { maxEntries: 2000, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  },
                },
                {
                  urlPattern: /\/icons\/.*\.(?:png|svg)$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'app-icons',
                    expiration: { maxEntries: 32, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  },
                },
                {
                  urlPattern: /\/vsd\/.*\.svg$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'vsd-assets',
                    expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  },
                },
                {
                  // Banked voice clips are usually data: URLs in localStorage; cache any
                  // file-served audio for Snap & Add / restore payloads that use blob URLs later.
                  urlPattern: /\.(?:webm|mp3|ogg|wav|m4a)(?:$|\?)/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'voice-assets',
                    expiration: { maxEntries: 128, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  },
                },
                {
                  urlPattern: /\.(?:woff2?|ttf|otf)(?:$|\?)/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'app-fonts',
                    expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 365 },
                  },
                },
                {
                  urlPattern: ({ request }) => request.mode === 'navigate',
                  handler: 'NetworkFirst',
                  options: {
                    cacheName: 'pages-cache',
                    networkTimeoutSeconds: 3,
                    expiration: { maxEntries: 48, maxAgeSeconds: 60 * 60 * 24 * 30 },
                  },
                },
              ],
            },
            devOptions: {
              enabled: false,
            },
          }),
        ]),
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Keep Talk shell lean — heavy grown-up tools load on demand.
          groups: [
            { name: 'jspdf', test: /node_modules\/jspdf/ },
            { name: 'qrcode', test: /node_modules\/qrcode/ },
            { name: 'html2canvas', test: /node_modules\/html2canvas/ },
            { name: 'parent-dashboard', test: /src\/pages\/ParentDashboard/ },
            { name: 'aac-editor', test: /src\/pages\/care\/AacEditor/ },
            { name: 'aac-admin', test: /src\/components\/AacAdminPortal/ },
            { name: 'snap-add', test: /src\/components\/AacSnapAddWizard/ },
            { name: 'voice-bank', test: /src\/components\/AacVoiceBankModal/ },
            { name: 'symbol-search', test: /src\/components\/AacSymbolSearchPanel/ },
            { name: 'edit-mode', test: /src\/components\/AacEditModeDrawer/ },
            { name: 'tuning-access', test: /src\/components\/AacTuningAccessDrawer/ },
            { name: 'guided-access', test: /src\/components\/GuidedAccessGuide/ },
            { name: 'guided-setup', test: /src\/components\/GuidedSetupChecklist/ },
            { name: 'parental-gate', test: /src\/components\/ParentalGateModal/ },
            { name: 'backup-panel', test: /src\/components\/AacBackupPanel|src\/utils\/backupIo/ },
            { name: 'regulation', test: /src\/components\/AacRegulationBoard/ },
            { name: 'scripts-panel', test: /src\/components\/AacScriptsPanel/ },
          ],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: [
        'src/utils/backup.ts',
        'src/utils/backupIo.ts',
        'src/security/destructiveActions.ts',
        'src/security/pinCrypto.ts',
        'src/security/pinGuard.ts',
        'src/utils/parentalGateChallenge.ts',
        'src/data/aacPresets.ts',
        'src/data/aacLevels.ts',
        'src/data/aacMaskPresets.ts',
        'src/App.tsx',
        'src/components/ParentalGateModal.tsx',
      ],
    },
  },
})
