import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  addLocalDays,
  checkpointActiveTime,
  clearAllDailyUse,
  clearProfileDailyUse,
  daysWindow,
  emptyDailyUseState,
  flushActiveSegment,
  formatActiveDuration,
  getProfileDailyUse,
  loadDailyUseState,
  localDayKey,
  mergeDailyUseForBackup,
  recordAppHidden,
  recordAppSession,
  recordIdlePause,
  recordSpokenSentence,
  recordUserActivity,
  saveDailyUseState,
  SESSION_IDLE_MS,
} from './aacDailyUse'

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  localStorage.clear()
})

/** Keep fixtures inside the 30-day retention window (prune uses Date.now()). */
function recentNoon(daysAgo = 0): number {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - daysAgo)
  return d.getTime()
}

describe('aacDailyUse', () => {
  it('tags sessions and sentences by profile', () => {
    let state = emptyDailyUseState()
    const t0 = recentNoon(0)
    state = recordAppSession(state, { profileId: 'kid-1', ageSetting: '5-6', at: t0 })
    state = recordSpokenSentence(state, { profileId: 'kid-1', ageSetting: '5-6', at: t0 + 1000 })
    state = recordSpokenSentence(state, { profileId: 'adult-1', ageSetting: 'adult', at: t0 + 2000 })
    state = recordAppSession(state, { profileId: 'adult-1', ageSetting: 'adult', at: t0 + 3000 })

    const kid = getProfileDailyUse(state, 'kid-1', '5-6')
    const adult = getProfileDailyUse(state, 'adult-1', 'adult')
    expect(kid.days[0]?.sessions).toBe(1)
    expect(kid.days[0]?.sentences).toBe(1)
    expect(adult.days[0]?.sessions).toBe(1)
    expect(adult.days[0]?.sentences).toBe(1)
    expect(adult.ageSetting).toBe('adult')
  })

  it('does not double-count sessions inside the idle window', () => {
    let state = emptyDailyUseState()
    const t0 = recentNoon(0)
    state = recordAppSession(state, { profileId: 'p1', ageSetting: '7-8', at: t0 })
    state = recordAppHidden(state, { profileId: 'p1', ageSetting: '7-8', at: t0 + 60_000 })
    state = recordAppSession(state, {
      profileId: 'p1',
      ageSetting: '7-8',
      at: t0 + 60_000 + SESSION_IDLE_MS - 1000,
    })
    expect(getProfileDailyUse(state, 'p1').days[0]?.sessions).toBe(1)

    state = recordAppHidden(state, {
      profileId: 'p1',
      ageSetting: '7-8',
      at: t0 + 60_000 + SESSION_IDLE_MS,
    })
    state = recordAppSession(state, {
      profileId: 'p1',
      ageSetting: '7-8',
      at: t0 + 60_000 + SESSION_IDLE_MS * 2,
    })
    expect(getProfileDailyUse(state, 'p1').days[0]?.sessions).toBe(2)
  })

  it('accumulates active time and pauses on hide / idle', () => {
    let state = emptyDailyUseState()
    const t0 = recentNoon(0)
    state = recordAppSession(state, { profileId: 'p1', ageSetting: 'adult', at: t0 })
    state = recordAppHidden(state, { profileId: 'p1', ageSetting: 'adult', at: t0 + 5 * 60_000 })
    let p = getProfileDailyUse(state, 'p1')
    expect(p.days[0]?.activeMs).toBe(5 * 60_000)
    expect(p.activeSegmentStartedAt).toBeNull()

    state = recordAppSession(state, {
      profileId: 'p1',
      ageSetting: 'adult',
      at: t0 + 5 * 60_000 + SESSION_IDLE_MS + 1000,
    })
    state = recordIdlePause(state, {
      profileId: 'p1',
      ageSetting: 'adult',
      at: t0 + 5 * 60_000 + SESSION_IDLE_MS + 1000 + 2 * 60_000,
    })
    p = getProfileDailyUse(state, 'p1')
    expect(p.days[0]?.activeMs).toBe(7 * 60_000)
    expect(p.activeSegmentStartedAt).toBeNull()

    state = recordUserActivity(state, {
      profileId: 'p1',
      ageSetting: 'adult',
      at: t0 + 5 * 60_000 + SESSION_IDLE_MS + 1000 + 3 * 60_000,
      visible: true,
    })
    expect(getProfileDailyUse(state, 'p1').activeSegmentStartedAt).not.toBeNull()
  })

  it('splits active time across local midnight', () => {
    // Build timestamps for 23:50 yesterday → 00:10 today in local time
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)
    const beforeMidnight = startOfToday.getTime() - 10 * 60_000
    const after = startOfToday.getTime() + 10 * 60_000

    let profile = getProfileDailyUse(emptyDailyUseState(), 'p1', '5-6')
    profile = {
      ...profile,
      lastSessionAt: beforeMidnight,
      lastHiddenAt: null,
      activeSegmentStartedAt: beforeMidnight,
    }
    profile = flushActiveSegment(profile, after)
    const d1 = profile.days.find((d) => d.dayKey === localDayKey(beforeMidnight))
    const d2 = profile.days.find((d) => d.dayKey === localDayKey(after))
    expect(d1?.activeMs).toBe(10 * 60_000)
    expect(d2?.activeMs).toBe(10 * 60_000)
  })

  it('rolls day window and formats duration', () => {
    let state = emptyDailyUseState()
    const today = recentNoon(0)
    state = recordAppSession(state, { profileId: 'p1', ageSetting: '9-10', at: today })
    state = checkpointActiveTime(state, {
      profileId: 'p1',
      ageSetting: '9-10',
      at: today + 72 * 60_000,
    })
    const win = daysWindow(getProfileDailyUse(state, 'p1'), 7, today)
    expect(win).toHaveLength(7)
    expect(win[6]?.dayKey).toBe(localDayKey(today))
    expect(win[6]?.sessions).toBe(1)
    expect(formatActiveDuration(72 * 60_000)).toBe('1h 12m')
    expect(formatActiveDuration(5 * 60_000)).toBe('5m')
  })

  it('uses calendar days (not 24h math) so DST cannot skip or duplicate window days', () => {
    expect(addLocalDays('2026-03-08', 1)).toBe('2026-03-09')
    expect(addLocalDays('2026-11-01', -1)).toBe('2026-10-31')
    expect(addLocalDays('2026-01-01', -1)).toBe('2025-12-31')

    // US spring-forward morning: subtracting N×24h from wall clock can skip a dayKey.
    const springForwardMorning = new Date(2026, 2, 9, 0, 30, 0, 0).getTime()
    const win = daysWindow(getProfileDailyUse(emptyDailyUseState(), 'p1'), 3, springForwardMorning)
    const keys = win.map((d) => d.dayKey)
    expect(keys).toEqual(['2026-03-07', '2026-03-08', '2026-03-09'])
    expect(new Set(keys).size).toBe(3)
  })

  it('persists, clears per profile, and merges backup', () => {
    let state = emptyDailyUseState()
    const t0 = recentNoon(0)
    state = recordAppSession(state, { profileId: 'a', ageSetting: '3-4', at: t0 })
    state = recordSpokenSentence(state, { profileId: 'b', ageSetting: 'adult', at: t0 })
    saveDailyUseState(state)
    expect(loadDailyUseState().byProfile.a?.days[0]?.sessions).toBe(1)

    state = clearProfileDailyUse(loadDailyUseState(), 'a')
    expect(state.byProfile.a).toBeUndefined()
    expect(state.byProfile.b?.days[0]?.sentences).toBe(1)

    const merged = mergeDailyUseForBackup(state, {
      version: 1,
      byProfile: {
        a: {
          profileId: 'a',
          ageSetting: '3-4',
          days: [{ dayKey: localDayKey(t0), sessions: 5, sentences: 2, activeMs: 1000 }],
          lastSessionAt: null,
          lastHiddenAt: null,
          activeSegmentStartedAt: null,
        },
      },
    })
    expect(merged.byProfile.a?.days[0]?.sessions).toBe(5)
    expect(merged.byProfile.b?.days[0]?.sentences).toBe(1)

    saveDailyUseState(clearAllDailyUse())
    expect(Object.keys(loadDailyUseState().byProfile)).toHaveLength(0)
  })

  it('documents session idle constant', () => {
    expect(SESSION_IDLE_MS).toBe(15 * 60 * 1000)
  })
})
