import type { ReactNode } from 'react'
import { useParentalGate } from '../hooks/useParentalGate'
import { isAllowedGatedExternalHref } from '../utils/gatedExternalHref'

type Props = {
  href: string
  children: ReactNode
  className?: string
  /** Open in new tab (default true for https) */
  newTab?: boolean
}

/**
 * External / leaving-app link protected by ParentalGateModal (Kids Category).
 * After the gate, only https URLs on the allowlist open.
 */
export function GatedExternalLink({ href, children, className, newTab = true }: Props) {
  const { requestGate, gateModal } = useParentalGate({
    title: 'Open link',
    blurb: 'Grown-ups confirm before Soft Steps opens a link outside the child’s play screen.',
  })
  const allowed = isAllowedGatedExternalHref(href)

  return (
    <>
      <button
        type="button"
        className={className ?? 'btn btn-ghost'}
        disabled={!allowed}
        onClick={() => {
          if (!allowed) return
          requestGate(() => {
            if (!isAllowedGatedExternalHref(href)) return
            if (newTab) {
              window.open(href, '_blank', 'noopener,noreferrer')
            } else {
              window.location.assign(href)
            }
          })
        }}
      >
        {children}
      </button>
      {gateModal}
    </>
  )
}
