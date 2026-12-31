import { Capacitor } from '@capacitor/core'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GUIDED_SETUP_STEPS } from '../data/aacGuidedSetup'
import { generateIepProgressPdf, summarizeUsage, unmetSummaryLines, type AacUsageEvent } from '../data/aacUsage'
import { saveCheckIn } from '../data/checkIn'
import { createOnDeviceSpeechRecognition, supportsOnDeviceSpeechRecognition } from '../native/speechRecognition'
import { DEFAULT_SETTINGS, emptyProgress } from '../types'
import { buildWeekInsightsText } from '../utils/insights'
import {
  expectSystemDialog,
  handleAppBackground,
  handleAppForeground,
  installBackgroundSessionGuard,
  onBackgroundLock,
  resetBackgroundSessionForTests,
  SYSTEM_DIALOG_ARM_MS,
  SYSTEM_DIALOG_MAX_MS,
  withSystemDialog,
} from './backgroundSession'
import { backupPassphraseProblem, backupPassphraseStrengthHint } from './backupPassphrase'
import { assertDestructiveAllowed, DEVICE_LOCK_COPY } from './destructiveActions'
import {
  clearParentSession,
  isFullParentSessionValid,
  isParentSessionValid,
  openParentSession,
  openTalkCaregiverSession,
  subscribeParentSession,
} from './parentSession'

const repoFile = (p: string) => readFileSync(resolve(process.cwd(), p), 'utf8')

afterEach(() => {
  vi.restoreAllMocks()
  clearParentSession()
  localStorage.clear()
})

describe('backup passphrase rules', () => {
  it('requires 12 characters and refuses the PIN', () => {
    expect(backupPassphraseProblem('elevenchars')).toMatch(/12/)
    expect(backupPassphraseProblem('            ')).toMatch(/12/)
    expect(backupPassphraseProblem('1234')).toMatch(/1234/)
    expect(backupPassphraseProblem('1234-1234-1234')).toMatch(/1234/)
    expect(backupPassphraseProblem('5821', '5821')).toMatch(/PIN/)
    expect(backupPassphraseProblem('582158215821', '5821')).toMatch(/PIN/)
    expect(backupPassphraseProblem('twelve chars', '5821')).toBeNull()
    expect(backupPassphraseStrengthHint('')).toMatch(/12 characters/)
    expect(backupPassphraseStrengthHint('blue otter lamp river')).toMatch(/strong/)
  })
})

describe('background session clearing', () => {
  beforeEach(() => {
    resetBackgroundSessionForTests()
    installBackgroundSessionGuard()
    openParentSession()
  })

  it('clears the session and notifies listeners', async () => {
    const locked = vi.fn()
    const changed = vi.fn()
    const off = onBackgroundLock(locked)
    const off2 = subscribeParentSession(changed)
    handleAppBackground()
    handleAppForeground()
    await Promise.resolve()
    expect(isParentSessionValid()).toBe(false)
    expect(locked).toHaveBeenCalledTimes(1)
    expect(changed).toHaveBeenCalled()
    off()
    off2()
  })

  it('reacts to visibilitychange', () => {
    const vis = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    vis.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(isParentSessionValid()).toBe(false)
  })

  it('keeps the session through an app-opened dialog', async () => {
    await withSystemDialog(async () => {
      handleAppBackground()
      handleAppForeground()
    })
    expect(isFullParentSessionValid()).toBe(true)
    await expect(withSystemDialog(() => Promise.reject(new Error('cancel')))).rejects.toThrow()
    handleAppBackground(Date.now() + 60_000)
    expect(isParentSessionValid()).toBe(false)
  })

  it('keeps the session through a file picker and print', () => {
    const input = document.createElement('input')
    input.type = 'file'
    document.body.appendChild(input)
    input.click()
    handleAppBackground()
    handleAppForeground()
    input.dispatchEvent(new Event('change', { bubbles: true }))
    input.remove()
    expect(isFullParentSessionValid()).toBe(true)

    window.dispatchEvent(new Event('beforeprint'))
    handleAppBackground()
    handleAppForeground()
    window.dispatchEvent(new Event('afterprint'))
    expect(isFullParentSessionValid()).toBe(true)
  })

  it('expires stale or overlong exemptions', () => {
    expectSystemDialog()
    handleAppBackground(Date.now() + SYSTEM_DIALOG_ARM_MS + 1)
    handleAppForeground()
    expect(isParentSessionValid()).toBe(false)

    openParentSession()
    expectSystemDialog()
    const now = Date.now()
    handleAppBackground(now)
    handleAppForeground(now + SYSTEM_DIALOG_MAX_MS + 1)
    expect(isParentSessionValid()).toBe(false)
  })

  it('requires the PIN to clear history', () => {
    clearParentSession()
    openTalkCaregiverSession()
    expect(assertDestructiveAllowed('clear-history').ok).toBe(false)
  })
})

describe('redacted exports', () => {
  it('leaves check-in sentences out of the week summary', () => {
    saveCheckIn({
      at: new Date().toISOString(),
      feelingId: 'sad',
      feelingLabel: 'Sad',
      bodyId: 'tummy',
      bodyLabel: 'Tummy',
      bodyLevel: 3,
      needId: 'hug',
      needLabel: 'Hug',
      sentence: 'very private sentence',
    })
    const text = buildWeekInsightsText(DEFAULT_SETTINGS, emptyProgress(), 'Sam')
    expect(text).toContain('Sad · Hug')
    expect(text).not.toContain('very private sentence')
  })

  it('leaves unmet-search labels out of the IEP PDF', async () => {
    const log: AacUsageEvent[] = [
      { id: '1', at: Date.now(), kind: 'search-miss', actor: 'child', label: 'secretsearch' },
      { id: '2', at: Date.now(), kind: 'unmask-need', actor: 'child', label: 'hiddenword' },
    ]
    const lines = unmetSummaryLines(summarizeUsage(log, 30)).join('\n')
    expect(lines).toContain('Searches with no match: 1')
    expect(unmetSummaryLines({ searchMisses: 0, unmaskNeeds: 0 })).toEqual(['— none logged —'])
    const blob = await generateIepProgressPdf({ childLabel: 'Sam', log, days: 30 })
    const pdf = await new Promise<string>((done) => {
      const r = new FileReader()
      r.onload = () => done(String(r.result))
      r.readAsText(blob)
    })
    expect(pdf).toContain('Searches with no match')
    expect(pdf).not.toContain('secretsearch')
    expect(pdf).not.toContain('hiddenword')
  })
})

describe('native wiring and copy', () => {
  it('never starts speech recognition in the iOS app', () => {
    const w = window as unknown as { SpeechRecognition?: unknown }
    w.SpeechRecognition = class {
      processLocally = false
    }
    try {
      expect(supportsOnDeviceSpeechRecognition()).toBe(true)
      vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('ios')
      expect(supportsOnDeviceSpeechRecognition()).toBe(false)
      expect(createOnDeviceSpeechRecognition()).toBeNull()
    } finally {
      delete w.SpeechRecognition
    }
  })

  it('registers native plugins and the privacy manifest', () => {
    const proj = repoFile('ios/App/App.xcodeproj/project.pbxproj')
    for (const entry of ['SecureStorePlugin.swift in Sources', 'MainViewController.swift in Sources', 'PrivacyInfo.xcprivacy in Resources']) {
      expect(proj.split(entry).length - 1).toBe(2)
    }
    expect(repoFile('ios/App/App/SceneDelegate.swift')).toContain('MainViewController()')
    expect(repoFile('ios/App/App/MainViewController.swift')).toContain('SecureStorePlugin()')
    expect(repoFile('android/app/src/main/java/com/softsteps/aac/MainActivity.java')).toContain('registerPlugin(SecureStorePlugin.class)')
    const manifest = new DOMParser().parseFromString(repoFile('ios/App/App/PrivacyInfo.xcprivacy'), 'text/xml')
    expect(manifest.querySelector('parsererror')).toBeNull()
  })

  it('recommends a device passcode', () => {
    expect(GUIDED_SETUP_STEPS[0]!.id).toBe('device-passcode')
    expect(DEVICE_LOCK_COPY).toMatch(/passcode.*Guided Access.*pinning/)
  })

  it('keeps store copy aligned', () => {
    for (const f of ['store/privacy/privacy-policy.md', 'store/listing/apple-app-store.md', 'store/listing/google-play.md', 'docs/beta/WHAT_TO_TEST.md']) {
      const text = repoFile(f)
      expect(text).toContain('3–18')
      expect(text).not.toContain('3–13')
      expect(text).toMatch(/HIPAA covered service/)
      expect(text).toMatch(/BAA/)
    }
    expect(repoFile('docs/beta/WHAT_TO_TEST.md').length).toBeLessThan(4000)
  })
})
