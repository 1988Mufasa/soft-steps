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

  it('honors sessionStorage soft-steps-ci for simulator CI boot even without public query', () => {
    expect(
      resolveCiScreenshotTarget({
        allowPublicQuery: false,
        queryValue: 'settings',
        sessionValue: 'settings',
      }),
    ).toBe('settings')
  })
})
