/**
 * Best-effort OS pinning hooks — no new permissions, no network.
 *
 * Android: Activity.startLockTask / stopLockTask when App Pinning is on.
 * iOS: UIAccessibility.requestGuidedAccessSession only when the platform
 * permits (typically MDM Single App Mode). Otherwise the UI links docs.
 */

import { Capacitor, registerPlugin } from '@capacitor/core'

export type ScreenPinningCapability = {
  platform: string
  native: boolean
  /** Can attempt startLockTask / requestGuidedAccessSession */
  canRequest: boolean
  /** Human guidance when canRequest is false */
  guidance: string
}

type ScreenPinningPlugin = {
  startLockTask(): Promise<{ ok: boolean; message?: string }>
  stopLockTask(): Promise<{ ok: boolean; message?: string }>
  requestGuidedAccessSession(options: {
    enabled: boolean
  }): Promise<{ ok: boolean; supported: boolean; message?: string }>
}

const ScreenPinning = registerPlugin<ScreenPinningPlugin>('ScreenPinning', {
  web: {
    async startLockTask() {
      return { ok: false, message: 'Web cannot pin the screen.' }
    },
    async stopLockTask() {
      return { ok: false, message: 'Web cannot unpin the screen.' }
    },
    async requestGuidedAccessSession() {
      return {
        ok: false,
        supported: false,
        message: 'Use Settings → Accessibility → Guided Access on iPad/iPhone.',
      }
    },
  },
})

export function getScreenPinningCapability(): ScreenPinningCapability {
  const platform = Capacitor.getPlatform()
  const native = Capacitor.isNativePlatform()
  if (!native) {
    return {
      platform,
      native: false,
      canRequest: false,
      guidance:
        'Install the Soft Steps app, then use iOS Guided Access or Android screen pinning. See docs/OS_PROTECTION.md.',
    }
  }
  if (platform === 'android') {
    return {
      platform,
      native: true,
      canRequest: true,
      guidance:
        'Best-effort: Soft Steps will try App Pinning (startLockTask). Turn on Settings → Security → App pinning first. This is not MDM kiosk mode.',
    }
  }
  if (platform === 'ios') {
    return {
      platform,
      native: true,
      canRequest: true,
      guidance:
        'Best-effort: Soft Steps can request a Guided Access session only when the device/app allows it (often MDM Single App Mode). Otherwise enable Guided Access manually — see the in-app lock kit.',
    }
  }
  return {
    platform,
    native: true,
    canRequest: false,
    guidance: 'Use the OS lock features described in docs/OS_PROTECTION.md.',
  }
}

/** Try Android lock task or iOS Guided Access session request. */
export async function requestOsPinning(enable: boolean): Promise<{
  ok: boolean
  platform: string
  message: string
}> {
  const cap = getScreenPinningCapability()
  if (!cap.canRequest) {
    return { ok: false, platform: cap.platform, message: cap.guidance }
  }
  try {
    if (cap.platform === 'android') {
      const res = enable ? await ScreenPinning.startLockTask() : await ScreenPinning.stopLockTask()
      return {
        ok: Boolean(res.ok),
        platform: cap.platform,
        message:
          res.message ||
          (res.ok
            ? enable
              ? 'Android lock task requested.'
              : 'Android lock task stopped.'
            : 'Android pinning failed — enable App pinning in Settings, then try Recents → Pin.'),
      }
    }
    if (cap.platform === 'ios') {
      const res = await ScreenPinning.requestGuidedAccessSession({ enabled: enable })
      return {
        ok: Boolean(res.ok),
        platform: cap.platform,
        message:
          res.message ||
          (res.ok
            ? enable
              ? 'Guided Access session requested.'
              : 'Guided Access session end requested.'
            : 'Guided Access session request was denied. Enable Guided Access manually (triple-click) or use MDM Single App Mode.'),
      }
    }
  } catch (err) {
    return {
      ok: false,
      platform: cap.platform,
      message: err instanceof Error ? err.message : 'OS pinning hook unavailable in this build.',
    }
  }
  return { ok: false, platform: cap.platform, message: cap.guidance }
}
