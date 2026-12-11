import { afterEach, describe, expect, it } from 'vitest'
import {
  clearParentSession,
  openParentSession,
  openTalkCaregiverSession,
} from './parentSession'
import {
  assertDestructiveAllowed,
  caregiverSessionAllows,
  DESTRUCTIVE_ACTIONS,
  SOFT_GATE_HONEST_COPY,
  TALK_BLOCKED_WITHOUT_GATE,
} from './destructiveActions'

afterEach(() => {
  clearParentSession()
  sessionStorage.clear()
})

describe('destructiveActions gate', () => {
  it('blocks every Talk-sensitive action without a caregiver session', () => {
    for (const id of TALK_BLOCKED_WITHOUT_GATE) {
      const result = assertDestructiveAllowed(id)
      expect(result.ok).toBe(false)
    }
  })

  it('allows talk-level actions after math unlock, but not full-only ones', () => {
    openTalkCaregiverSession()
    expect(assertDestructiveAllowed('edit-mode').ok).toBe(true)
    expect(assertDestructiveAllowed('delete-button').ok).toBe(true)
    expect(assertDestructiveAllowed('restore-backup').ok).toBe(false)
    expect(assertDestructiveAllowed('reset-vocabulary').ok).toBe(false)
    expect(assertDestructiveAllowed('remove-profile').ok).toBe(false)
    expect(caregiverSessionAllows('talk')).toBe(true)
    expect(caregiverSessionAllows('full')).toBe(false)
  })

  it('allows full destructive actions only after PIN session', () => {
    openParentSession()
    expect(assertDestructiveAllowed('restore-backup').ok).toBe(true)
    expect(assertDestructiveAllowed('import-board').ok).toBe(true)
    expect(assertDestructiveAllowed('erase-data').ok).toBe(true)
    expect(assertDestructiveAllowed('reset-vocabulary').ok).toBe(true)
    expect(assertDestructiveAllowed('edit-mode').ok).toBe(true)
  })

  it('keeps soft-gate honest copy and action catalog complete', () => {
    expect(SOFT_GATE_HONEST_COPY.toLowerCase()).toMatch(/deterrent|guided access/)
    expect(SOFT_GATE_HONEST_COPY.toLowerCase()).toMatch(/factory reset/)
    expect(Object.keys(DESTRUCTIVE_ACTIONS).length).toBeGreaterThanOrEqual(8)
  })
})
