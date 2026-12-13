import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

/** Titles for routes that still render a dedicated page. */
const TITLE_FOR_PATH: Record<string, string> = {
  '/': 'Talk board',
  '/talk/edit': 'AAC editor',
  '/parent': 'Grown-up unlock',
  '/parent/dashboard': 'Grown-up controls',
  '/privacy': 'Privacy',
}

/**
 * Legacy care / learning / hub paths redirect to Talk (AAC-only). Announce Talk so
 * VoiceOver is not stuck on removed route titles after a deep-link bounce.
 */
const REDIRECTED_TO_TALK = new Set([
  '/talk',
  '/meltdown',
  '/calm',
  '/check-in',
  '/feelings',
  '/schedule',
  '/stories',
  '/hub',
  '/abc',
  '/shapes',
  '/colors',
  '/numbers',
  '/signs',
  '/foods',
  '/online',
  '/videos',
  '/interest',
  '/friends',
])

function titleFor(pathname: string) {
  if (TITLE_FOR_PATH[pathname]) return TITLE_FOR_PATH[pathname]
  if (REDIRECTED_TO_TALK.has(pathname) || pathname.startsWith('/schedule/') || pathname.startsWith('/online/')) {
    return TITLE_FOR_PATH['/']!
  }
  return 'Soft Steps AAC'
}

/**
 * Skip link + VoiceOver route announcements for the AAC app shell.
 */
export function A11yShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const liveRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const label = titleFor(pathname)
    document.title = `${label} · Soft Steps`
    // Polite live region helps VoiceOver announce navigation without stealing focus
    if (liveRef.current) {
      liveRef.current.textContent = ''
      // Force a DOM change so AT re-reads
      window.requestAnimationFrame(() => {
        if (liveRef.current) liveRef.current.textContent = label
      })
    }
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <div
        ref={liveRef}
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      />
      <main id="main-content" className="app-main" tabIndex={-1}>
        {children}
      </main>
    </>
  )
}
