/**
 * Allowlist for AAC media that can land in <img src>, Audio, or CSS url().
 * Imported boards must not carry off-origin URLs or CSS delimiters.
 */

export const AAC_MULBERRY_FILE_RE = /^[A-Za-z0-9._,-]+\.svg$/

const IMAGE_DATA_RE =
  /^data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml)(?:;charset=[A-Za-z0-9._-]+)?;base64,[A-Za-z0-9+/]+=*$/i

const AUDIO_DATA_RE =
  /^data:audio\/(?:wav|wave|x-wav|webm|mpeg|mp3|ogg|mp4|aac|x-m4a|m4a)(?:;[A-Za-z0-9._=-]+)*;base64,[A-Za-z0-9+/]+=*$/i

const SAME_ORIGIN_ASSET_RE = /^\/(?:vsd|symbols|icons)\/[A-Za-z0-9._,/-]+$/

function hasCssBreakers(value: string): boolean {
  return /[\s"'()\\]/.test(value) || value.includes('..')
}

export function isAllowedMulberryFile(value: unknown): value is string {
  return typeof value === 'string' && AAC_MULBERRY_FILE_RE.test(value) && !value.includes('..')
}

export function isAllowedSameOriginAsset(value: unknown): value is string {
  if (typeof value !== 'string') return false
  if (hasCssBreakers(value)) return false
  if (!SAME_ORIGIN_ASSET_RE.test(value)) return false
  return true
}

export function isAllowedImageMediaUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false
  if (value.startsWith('data:')) return IMAGE_DATA_RE.test(value)
  return isAllowedSameOriginAsset(value)
}

export function isAllowedAudioMediaUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false
  if (value.startsWith('data:')) return AUDIO_DATA_RE.test(value)
  return isAllowedSameOriginAsset(value)
}

/** Quoted CSS url() after allowlist; undefined when the source is unsafe. */
export function cssBackgroundImageUrl(src: unknown): string | undefined {
  if (!isAllowedImageMediaUrl(src)) return undefined
  return `url("${src}")`
}

export function sanitizeImageMediaUrl(value: unknown): string | undefined {
  return isAllowedImageMediaUrl(value) ? value : undefined
}

export function sanitizeAudioMediaUrl(value: unknown): string | undefined {
  return isAllowedAudioMediaUrl(value) ? value : undefined
}

export function sanitizeMulberryFile(value: unknown): string | undefined {
  return isAllowedMulberryFile(value) ? value : undefined
}
