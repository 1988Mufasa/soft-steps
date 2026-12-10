/**
 * Generate Soft Steps store icon + splash source assets and platform sizes.
 * Pure Node (no sharp/ImageMagick). Does not modify app runtime or the 4×4 core.
 *
 * Usage: node scripts/generate-store-assets.mjs
 * Output: store/icons/, store/splash/
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const store = join(root, 'store')

const BRAND = {
  blue: [54, 97, 176, 255],
  mid: [116, 184, 210, 255],
  light: [255, 255, 255, 255],
  cream: [247, 247, 242, 255],
  splashBg: [245, 246, 248, 255],
}

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i]
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1
    }
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type)
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function encodePng(width, height, pixels /* RGBA Buffer */) {
  const raw = Buffer.alloc((width * 4 + 1) * height)
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0
    pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function writePng(path, width, height, pixels) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, encodePng(width, height, pixels))
}

function fill(pixels, w, h, color) {
  for (let i = 0; i < w * h; i += 1) {
    const o = i * 4
    pixels[o] = color[0]
    pixels[o + 1] = color[1]
    pixels[o + 2] = color[2]
    pixels[o + 3] = color[3]
  }
}

function setPx(pixels, w, h, x, y, color) {
  if (x < 0 || y < 0 || x >= w || y >= h) return
  const i = (y * w + x) * 4
  pixels[i] = color[0]
  pixels[i + 1] = color[1]
  pixels[i + 2] = color[2]
  pixels[i + 3] = color[3]
}

function inCircle(x, y, cx, cy, r) {
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r
}

/** Soft Steps mark: rounded blue tile + two circles + soft smile. */
function drawIcon(size, { rounded = true, transparentOutside = true } = {}) {
  const pixels = Buffer.alloc(size * size * 4)
  const m = size * 0.12
  const radius = size * 0.18
  const smileY = size * 0.66
  const smileR = size * 0.28

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let inside = true
      if (rounded) {
        inside =
          (x >= m && x < size - m) ||
          (y >= m && y < size - m) ||
          inCircle(x, y, m, m, m) ||
          inCircle(x, y, size - 1 - m, m, m) ||
          inCircle(x, y, m, size - 1 - m, m) ||
          inCircle(x, y, size - 1 - m, size - 1 - m, m)
      }
      if (!inside) {
        if (transparentOutside) setPx(pixels, size, size, x, y, [0, 0, 0, 0])
        else setPx(pixels, size, size, x, y, BRAND.cream)
        continue
      }
      setPx(pixels, size, size, x, y, BRAND.blue)
      if (inCircle(x, y, size * 0.34, size * 0.42, radius)) setPx(pixels, size, size, x, y, BRAND.light)
      if (inCircle(x, y, size * 0.66, size * 0.42, radius)) setPx(pixels, size, size, x, y, BRAND.mid)
      if (
        y > smileY &&
        y < smileY + size * 0.08 &&
        Math.abs(Math.hypot(x - size / 2, y - smileY) - smileR) < size * 0.035 &&
        x > size * 0.28 &&
        x < size * 0.72
      ) {
        setPx(pixels, size, size, x, y, BRAND.light)
      }
    }
  }
  return pixels
}

/** Nearest-neighbor scale of square RGBA buffer. */
function scaleSquare(src, srcSize, dstSize) {
  const out = Buffer.alloc(dstSize * dstSize * 4)
  for (let y = 0; y < dstSize; y += 1) {
    const sy = Math.min(srcSize - 1, Math.floor((y * srcSize) / dstSize))
    for (let x = 0; x < dstSize; x += 1) {
      const sx = Math.min(srcSize - 1, Math.floor((x * srcSize) / dstSize))
      const si = (sy * srcSize + sx) * 4
      const di = (y * dstSize + x) * 4
      out[di] = src[si]
      out[di + 1] = src[si + 1]
      out[di + 2] = src[si + 2]
      out[di + 3] = src[si + 3]
    }
  }
  return out
}

function drawSplash(width, height, iconSize) {
  const pixels = Buffer.alloc(width * height * 4)
  fill(pixels, width, height, BRAND.splashBg)
  const icon = drawIcon(iconSize, { rounded: true, transparentOutside: true })
  const ox = Math.floor((width - iconSize) / 2)
  const oy = Math.floor((height - iconSize) / 2)
  for (let y = 0; y < iconSize; y += 1) {
    for (let x = 0; x < iconSize; x += 1) {
      const si = (y * iconSize + x) * 4
      if (icon[si + 3] === 0) continue
      setPx(pixels, width, height, ox + x, oy + y, [
        icon[si],
        icon[si + 1],
        icon[si + 2],
        icon[si + 3],
      ])
    }
  }
  return pixels
}

function writeSvgMark(path) {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" role="img" aria-label="Soft Steps">
  <rect width="1024" height="1024" rx="122" fill="#3661B0"/>
  <circle cx="348" cy="430" r="184" fill="#FFFFFF"/>
  <circle cx="676" cy="430" r="184" fill="#74B8D2"/>
  <path d="M286 675 Q512 860 738 675" fill="none" stroke="#FFFFFF" stroke-width="56" stroke-linecap="round"/>
</svg>
`
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, svg)
}

function writeManifest(path, entries) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(entries, null, 2)}\n`)
}

const master = drawIcon(1024, { rounded: true, transparentOutside: true })
const masterSquare = drawIcon(1024, { rounded: false, transparentOutside: false })

// --- Icon sources ---
writePng(join(store, 'icons/source/icon-1024.png'), 1024, 1024, master)
writePng(join(store, 'icons/source/icon-1024-opaque.png'), 1024, 1024, masterSquare)
writeSvgMark(join(store, 'icons/source/icon.svg'))

// Copy repo resources master if present (keeps store pack self-contained)
const resIcon = join(root, 'resources/icon.png')
if (existsSync(resIcon)) {
  copyFileSync(resIcon, join(store, 'icons/source/resources-icon-1024.png'))
}

// App Store marketing + PWA
const iosIconSizes = [
  { name: 'AppIcon-1024.png', size: 1024 },
  { name: 'AppIcon-180.png', size: 180 }, // iPhone 60@3x
  { name: 'AppIcon-167.png', size: 167 }, // iPad 83.5@2x
  { name: 'AppIcon-152.png', size: 152 }, // iPad 76@2x
  { name: 'AppIcon-120.png', size: 120 }, // iPhone 60@2x
  { name: 'AppIcon-87.png', size: 87 }, // settings 29@3x
  { name: 'AppIcon-80.png', size: 80 }, // spotlight 40@2x
  { name: 'AppIcon-76.png', size: 76 }, // iPad 76@1x
  { name: 'AppIcon-60.png', size: 60 }, // iPhone 60@1x
  { name: 'AppIcon-58.png', size: 58 }, // settings 29@2x
  { name: 'AppIcon-40.png', size: 40 }, // spotlight 40@1x
  { name: 'AppIcon-29.png', size: 29 },
  { name: 'AppIcon-20.png', size: 20 },
]

const iosManifest = []
for (const { name, size } of iosIconSizes) {
  const px = size === 1024 ? master : scaleSquare(master, 1024, size)
  writePng(join(store, 'icons/ios', name), size, size, px)
  iosManifest.push({ file: name, size: `${size}x${size}`, platform: 'ios' })
}
writeManifest(join(store, 'icons/ios/manifest.json'), iosManifest)

const androidIconSizes = [
  { name: 'ic_launcher-mdpi.png', size: 48 },
  { name: 'ic_launcher-hdpi.png', size: 72 },
  { name: 'ic_launcher-xhdpi.png', size: 96 },
  { name: 'ic_launcher-xxhdpi.png', size: 144 },
  { name: 'ic_launcher-xxxhdpi.png', size: 192 },
  { name: 'play-high-res-512.png', size: 512 },
  { name: 'adaptive-foreground-432.png', size: 432 }, // 108dp * 4
]

const androidManifest = []
for (const { name, size } of androidIconSizes) {
  // Play / adaptive: prefer opaque square for safe margins on launcher
  const src = name.startsWith('play') || name.startsWith('adaptive') ? masterSquare : master
  const px = size === 1024 ? src : scaleSquare(src, 1024, size)
  writePng(join(store, 'icons/android', name), size, size, px)
  androidManifest.push({ file: name, size: `${size}x${size}`, platform: 'android' })
}
writeManifest(join(store, 'icons/android/manifest.json'), androidManifest)

// --- Splash sources + sizes ---
const splashMaster = drawSplash(2732, 2732, 900)
writePng(join(store, 'splash/source/splash-2732.png'), 2732, 2732, splashMaster)
writePng(join(store, 'splash/source/splash-1280.png'), 1280, 1280, drawSplash(1280, 1280, 520))

const splashTargets = [
  // iOS universal splash canvases (Capacitor / storyboard style)
  { dir: 'ios', name: 'splash-2732x2732.png', w: 2732, h: 2732, icon: 900 },
  { dir: 'ios', name: 'splash-2732x2048-landscape.png', w: 2732, h: 2048, icon: 720 },
  { dir: 'ios', name: 'splash-2048x2732-portrait.png', w: 2048, h: 2732, icon: 720 },
  { dir: 'ios', name: 'splash-2436x1125-iphone-landscape.png', w: 2436, h: 1125, icon: 480 },
  // Android density land/port approximations used by Capacitor assets
  { dir: 'android', name: 'splash-land-xxxhdpi-1920x1280.png', w: 1920, h: 1280, icon: 560 },
  { dir: 'android', name: 'splash-land-xxhdpi-1600x960.png', w: 1600, h: 960, icon: 480 },
  { dir: 'android', name: 'splash-land-xhdpi-1280x720.png', w: 1280, h: 720, icon: 400 },
  { dir: 'android', name: 'splash-port-xxxhdpi-1280x1920.png', w: 1280, h: 1920, icon: 560 },
  { dir: 'android', name: 'splash-port-xxhdpi-960x1600.png', w: 960, h: 1600, icon: 480 },
  { dir: 'android', name: 'splash-port-xhdpi-720x1280.png', w: 720, h: 1280, icon: 400 },
]

const splashManifest = []
for (const t of splashTargets) {
  const px = drawSplash(t.w, t.h, t.icon)
  writePng(join(store, 'splash', t.dir, t.name), t.w, t.h, px)
  splashManifest.push({ file: `${t.dir}/${t.name}`, size: `${t.w}x${t.h}` })
}
writeManifest(join(store, 'splash/manifest.json'), splashManifest)

writeFileSync(
  join(store, 'icons/README.md'),
  `# Soft Steps — icon assets

Brand colors: awareness blue \`#3661B0\`, accent \`#74B8D2\`, cream \`#F7F7F2\`.

| Path | Use |
|------|-----|
| \`source/icon.svg\` | Vector source |
| \`source/icon-1024.png\` | Master (rounded, transparent corners) |
| \`source/icon-1024-opaque.png\` | Opaque square for Play / adaptive |
| \`ios/\` | App Store 1024 + common legacy sizes |
| \`android/\` | Launcher densities + Play 512 + adaptive foreground |

Regenerate: \`npm run store:assets\`
`,
)

writeFileSync(
  join(store, 'splash/README.md'),
  `# Soft Steps — splash assets

Background \`#F5F6F8\` (matches Capacitor SplashScreen). Icon centered.

| Path | Use |
|------|-----|
| \`source/splash-2732.png\` | Master square |
| \`ios/\` | Universal + landscape/portrait canvases |
| \`android/\` | Land/port density canvases |

Copy into Capacitor \`resources/\` then \`npx @capacitor/assets generate\` on a Mac if you want to refresh native projects. Store pack here is self-contained for submission prep.

Regenerate: \`npm run store:assets\`
`,
)

console.log('Wrote store icon + splash assets under store/icons and store/splash')
