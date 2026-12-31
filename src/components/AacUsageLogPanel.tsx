/**
 * Usage log for parents and therapists — grown-up gated only.
 * Helps caregivers verify the device is actually being used (e.g. at school).
 * Never mount on Talk, sentence bar, onboarding, or any ungated route.
 * Device-local counts/durations only — no utterance text.
 */

import { useMemo, useState } from 'react'
import {
  clearAllDailyUse,
  clearProfileDailyUse,
  daysWindow,
  formatActiveDuration,
  getProfileDailyUse,
  loadDailyUseState,
  saveDailyUseState,
  SESSION_IDLE_MS,
  type AacDailyUseDay,
} from '../data/aacDailyUse'
import {
  loadUsageIntegrity,
  recordUsageClearFlag,
} from '../data/aacUsageIntegrity'
import { copyForProfile, profileKindFromAge } from '../data/aacProfileChrome'
import { ageSettingLabel, type AgeSetting } from '../data/ageBands'
import { isFullParentSessionValid } from '../security/parentSession'
import { isStrictLockEnabled } from '../security/strictLockMode'
import { useApp } from '../store/AppContext'
import { forgetRollbackCopy } from '../utils/localDataCleanup'

type Props = {
  /** Must only be rendered inside ParentDashboard (already PIN gated). */
  gated: true
}

function shortDayLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
}

function BarRow({
  day,
  maxSessions,
  maxSentences,
  maxActive,
  copy,
}: {
  day: AacDailyUseDay
  maxSessions: number
  maxSentences: number
  maxActive: number
  copy: ReturnType<typeof copyForProfile>
}) {
  const sPct = maxSessions ? Math.round((day.sessions / maxSessions) * 100) : 0
  const tPct = maxSentences ? Math.round((day.sentences / maxSentences) * 100) : 0
  const aPct = maxActive ? Math.round((day.activeMs / maxActive) * 100) : 0
  return (
    <li className="aac-usage-day" data-day={day.dayKey}>
      <div className="aac-usage-day-label">
        <strong>{shortDayLabel(day.dayKey)}</strong>
        <span className="fine-print">
          {day.sessions} {copy.opensLabel.toLowerCase()} · {day.sentences}{' '}
          {copy.sentencesLabel.toLowerCase()} · {formatActiveDuration(day.activeMs)}
        </span>
      </div>
      <div className="aac-usage-bars" aria-hidden="true">
        <span className="aac-usage-bar is-sessions" style={{ width: `${Math.max(sPct, day.sessions ? 4 : 0)}%` }} />
        <span className="aac-usage-bar is-sentences" style={{ width: `${Math.max(tPct, day.sentences ? 4 : 0)}%` }} />
        <span className="aac-usage-bar is-active" style={{ width: `${Math.max(aPct, day.activeMs ? 4 : 0)}%` }} />
      </div>
    </li>
  )
}

/**
 * Caregiver-only panel. `gated: true` is required so this cannot be
 * accidentally imported onto Talk without a type error at the call site.
 */
export function AacUsageLogPanel({ gated }: Props) {
  void gated
  const { settings } = useApp()
  const [tick, setTick] = useState(0)
  const [windowDays, setWindowDays] = useState<7 | 14 | 30>(14)
  const [confirmClear, setConfirmClear] = useState(false)

  const profileId = settings.activeProfileId
  const ageSetting = settings.ageBand as AgeSetting
  const kind = profileKindFromAge(ageSetting)
  const copy = copyForProfile(kind)
  const pinSessionOk = isFullParentSessionValid()
  const strictLockOn = isStrictLockEnabled()

  const profile = useMemo(() => {
    void tick
    return getProfileDailyUse(loadDailyUseState(), profileId, ageSetting)
  }, [tick, profileId, ageSetting])

  const integrity = useMemo(() => {
    void tick
    return loadUsageIntegrity()
  }, [tick])

  const days = useMemo(() => daysWindow(profile, windowDays), [profile, windowDays])
  const today = days[days.length - 1]
  const maxSessions = Math.max(1, ...days.map((d) => d.sessions))
  const maxSentences = Math.max(1, ...days.map((d) => d.sentences))
  const maxActive = Math.max(1, ...days.map((d) => d.activeMs))

  const idleMinutes = Math.round(SESSION_IDLE_MS / 60_000)

  // Runtime guard — type-level `gated: true` is not enough if mounted wrongly.
  if (!pinSessionOk) {
    return null
  }

  const refresh = () => setTick((n) => n + 1)

  const clearActive = () => {
    if (strictLockOn) return
    const next = clearProfileDailyUse(loadDailyUseState(), profileId)
    saveDailyUseState(next)
    recordUsageClearFlag()
    forgetRollbackCopy()
    setConfirmClear(false)
    refresh()
  }

  const clearAll = () => {
    if (strictLockOn) return
    saveDailyUseState(clearAllDailyUse())
    recordUsageClearFlag()
    forgetRollbackCopy()
    setConfirmClear(false)
    refresh()
  }

  return (
    <article
      className={`dash-card aac-usage-log profile-${kind}`}
      data-testid="aac-usage-log"
      aria-label="Usage log for parents and therapists"
    >
      <h2>Usage log for parents and therapists</h2>
      <p className="fine-print">
        On-device totals so you can confirm Soft Steps is actually being used with this{' '}
        {copy.profileNoun}
        {settings.profiles.length > 1 ? ` (${profile.profileId})` : ''} — for example at school or
        with another caregiver. Soft Steps does <strong>not</strong> upload this data and does not
        store what was said.
      </p>
      <p className="fine-print">
        Profile: <strong>{ageSettingLabel(ageSetting)}</strong>
        {kind === 'adult' ? ' (adult board)' : ' (child board)'}. Session rule: a new session starts
        when the app returns to the foreground after {idleMinutes}+ minutes idle or backgrounded;
        active time pauses on background, screen off, or the same idle gap.
      </p>

      <div className="aac-usage-today" data-testid="aac-usage-today">
        <div>
          <strong>{today?.sessions ?? 0}</strong>
          <span>{copy.opensLabel} today</span>
        </div>
        <div>
          <strong>{today?.sentences ?? 0}</strong>
          <span>{copy.sentencesLabel} today</span>
        </div>
        <div>
          <strong>{formatActiveDuration(today?.activeMs ?? 0)}</strong>
          <span>Active time today</span>
        </div>
      </div>

      <p className="fine-print">Show last</p>
      <div className="toggle-row wrap">
        {([7, 14, 30] as const).map((n) => (
          <button
            key={n}
            type="button"
            className={`chip ${windowDays === n ? 'is-active' : ''}`}
            onClick={() => setWindowDays(n)}
          >
            {n} days
          </button>
        ))}
      </div>

      <ul className="aac-usage-list" data-testid="aac-usage-list">
        {[...days].reverse().map((day) => (
          <BarRow
            key={day.dayKey}
            day={day}
            maxSessions={maxSessions}
            maxSentences={maxSentences}
            maxActive={maxActive}
            copy={copy}
          />
        ))}
      </ul>

      {integrity.flags.length > 0 ? (
        <div className="aac-usage-integrity" data-testid="aac-usage-integrity">
          <p className="field-label">Integrity notes (local, not cryptographic)</p>
          <p className="fine-print">
            Soft Steps flags clears, day gaps, clock skew, and lock-mode events with a simple
            checksum chain. This is a caregiver signal — not proof against DevTools tampering.
          </p>
          <ul className="fine-print">
            {integrity.flags.slice(-8).reverse().map((f, i) => (
              <li key={`${f.kind}-${f.at}-${i}`}>
                <strong>{f.kind}</strong>
                {f.detail ? ` — ${f.detail}` : ''}
              </li>
            ))}
          </ul>
          <p className="fine-print">
            Lock events (counts only): enabled {integrity.lockEvents.enabled} · exited{' '}
            {integrity.lockEvents.exited} · failed exits {integrity.lockEvents.failedExits} ·
            break-glass {integrity.lockEvents.breakGlass}
          </p>
        </div>
      ) : null}

      <div className="confirm-row wrap">
        {strictLockOn ? (
          <p className="fine-print" data-testid="aac-usage-clear-paused">
            Clearing the usage log is paused while strict lock mode is on.
          </p>
        ) : !confirmClear ? (
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(true)}>
            Clear usage log…
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-primary" onClick={clearActive}>
              Clear this profile
            </button>
            <button type="button" className="btn btn-ghost" onClick={clearAll}>
              Clear all profiles
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(false)}>
              Cancel
            </button>
          </>
        )}
      </div>
      <p className="fine-print">
        Included in encrypted full-app backup when you export from Grown-ups. Counts and durations
        only — no message text.
      </p>
    </article>
  )
}
