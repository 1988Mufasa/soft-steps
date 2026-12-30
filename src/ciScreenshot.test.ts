import { describe, expect, it } from 'vitest'
import { resolveCiScreenshotTarget } from './ciScreenshot'

describe('ci screenshot hooks', () => {
  it('ignores public ?ci=settings when public query is disallowed (production)', () => {
    expect(
      resolveCiScreenshotTarget({
        allowPublicQuery: false,
        queryValue: 'settings',
        sessionValue: null,
      }),
    ).toBeNull()
  })

  it('honors ?ci= when public query is allowed (DEV / CI flag)', () => {
    expect(
      resolveCiScreenshotTarget({
        allowPublicQuery: true,
        queryValue: 'gate',
        sessionValue: null,
      }),
    ).toBe('gate')
  })

  it('ignores sessionStorage soft-steps-ci when CI hooks are disallowed (production)', () => {
    expect(
      resolveCiScreenshotTarget({
        allowPublicQuery: false,
        queryValue: null,
        sessionValue: 'settings',
      }),
    ).toBeNull()
  })

  it('honors sessionStorage soft-steps-ci when CI hooks are allowed', () => {
    expect(
      resolveCiScreenshotTarget({
        allowPublicQuery: true,
        queryValue: null,
        sessionValue: 'settings',
      }),
    ).toBe('settings')
  })
})
