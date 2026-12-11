import { afterEach, describe, expect, it } from 'vitest'
import {
  dismissBackupPrompt,
  GUIDED_SETUP_STEPS,
  guidedSetupProgress,
  loadGuidedSetup,
  markGuidedSetupCustomized,
  shouldShowBackupPrompt,
  toggleGuidedSetupStep,
} from './aacGuidedSetup'

afterEach(() => {
  localStorage.clear()
})

describe('guided setup checklist', () => {
  it('persists steps per profile independently', () => {
    toggleGuidedSetupStep('kid-1', 'customize-board', true)
    toggleGuidedSetupStep('kid-2', 'export-backup', true)
    expect(loadGuidedSetup('kid-1').completed['customize-board']).toBe(true)
    expect(loadGuidedSetup('kid-1').completed['export-backup']).toBeUndefined()
    expect(loadGuidedSetup('kid-2').completed['export-backup']).toBe(true)
  })

  it('shows backup prompt after first customization until dismissed or export checked', () => {
    expect(shouldShowBackupPrompt(loadGuidedSetup('kid-1'))).toBe(false)
    const customized = markGuidedSetupCustomized('kid-1')
    expect(customized.customizedOnce).toBe(true)
    expect(customized.completed['customize-board']).toBe(true)
    expect(shouldShowBackupPrompt(customized)).toBe(true)

    dismissBackupPrompt('kid-1')
    expect(shouldShowBackupPrompt(loadGuidedSetup('kid-1'))).toBe(false)

    markGuidedSetupCustomized('kid-2')
    toggleGuidedSetupStep('kid-2', 'export-backup', true)
    expect(shouldShowBackupPrompt(loadGuidedSetup('kid-2'))).toBe(false)
  })

  it('tracks progress across all checklist steps', () => {
    expect(GUIDED_SETUP_STEPS.length).toBeGreaterThanOrEqual(6)
    let state = loadGuidedSetup('kid-1')
    expect(guidedSetupProgress(state)).toEqual({ done: 0, total: GUIDED_SETUP_STEPS.length })
    for (const step of GUIDED_SETUP_STEPS) {
      state = toggleGuidedSetupStep('kid-1', step.id, true)
    }
    expect(guidedSetupProgress(state).done).toBe(GUIDED_SETUP_STEPS.length)
  })
})
