import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GatedExternalLink } from './GatedExternalLink'
import { isAllowedGatedExternalHref } from '../utils/gatedExternalHref'

describe('GatedExternalLink allowlist', () => {
  it('allows only https URLs on the Soft Steps host allowlist', () => {
    expect(isAllowedGatedExternalHref('https://mulberrysymbols.org')).toBe(true)
    expect(isAllowedGatedExternalHref('https://github.com/1988Mufasa/soft-steps/issues')).toBe(true)
    expect(isAllowedGatedExternalHref('http://mulberrysymbols.org')).toBe(false)
    expect(isAllowedGatedExternalHref('https://evil.example')).toBe(false)
    expect(isAllowedGatedExternalHref('javascript:alert(1)')).toBe(false)
  })

  it('disables the button when href is not allowlisted', () => {
    render(
      <GatedExternalLink href="https://evil.example">Leave</GatedExternalLink>,
    )
    expect(screen.getByRole('button', { name: 'Leave' })).toBeDisabled()
  })
})
