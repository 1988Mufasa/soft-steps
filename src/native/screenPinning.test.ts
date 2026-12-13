import { describe, expect, it, vi } from 'vitest'

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: () => 'android',
    isNativePlatform: () => true,
  },
  registerPlugin: () => ({
    startLockTask: async () => ({ ok: false, message: 'pinning denied' }),
    stopLockTask: async () => ({ ok: false }),
    requestGuidedAccessSession: async () => ({ ok: false, supported: false }),
  }),
}))

describe('screenPinning failure guidance', () => {
  it('reports failure but keeps messaging that in-app lock stays on', async () => {
    const { requestOsPinning, getScreenPinningCapability } = await import('./screenPinning')
    const cap = getScreenPinningCapability()
    expect(cap.canRequest).toBe(true)
    const res = await requestOsPinning(true)
    expect(res.ok).toBe(false)
    expect(res.message.toLowerCase()).toMatch(/strict lock stays on|in-app/)
    expect(res.message.toLowerCase()).toMatch(/app pinning|pin/)
  })
})
