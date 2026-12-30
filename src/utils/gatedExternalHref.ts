/** Hosts Soft Steps may open after the grown-up math gate. */
export const GATED_EXTERNAL_HTTPS_HOSTS = [
  'mulberrysymbols.org',
  'www.mulberrysymbols.org',
  'github.com',
] as const

export function isAllowedGatedExternalHref(href: string): boolean {
  try {
    const url = new URL(href)
    if (url.protocol !== 'https:') return false
    if (url.username || url.password) return false
    return (GATED_EXTERNAL_HTTPS_HOSTS as readonly string[]).includes(url.hostname)
  } catch {
    return false
  }
}
