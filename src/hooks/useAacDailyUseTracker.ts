/**
 * Silent device-local usage tracking — no UI.
 * Records sessions, active foreground time, and spoken sentences
 * tagged by the active profile. The caregiver Usage log view is separate
 * and only mounts behind the grown-up math gate.
 */

import { useCallback, useEffect, useRef } from 'react'
import {
  checkpointActiveTime,
  loadDailyUseState,
  recordAppHidden,
  recordAppSession,
  recordIdlePause,
  recordSpokenSentence,
  recordUserActivity,
  saveDailyUseState,
  SESSION_IDLE_MS,
  type AacDailyUseState,
} from '../data/aacDailyUse'
import { reconcileUsageIntegrity } from '../data/aacUsageIntegrity'
import type { AgeSetting } from '../data/ageBands'
import { normalizeAgeSetting } from '../data/ageBands'

type Opts = {
  profileId: string
  ageSetting: AgeSetting
  /** When false, still tracks but does not start a session (e.g. gated screens). Default true. */
  enabled?: boolean
}

function persist(next: AacDailyUseState) {
  saveDailyUseState(next)
  reconcileUsageIntegrity(next)
  return next
}

/**
 * Mount once near the app shell / Talk. Never renders usage data.
 */
export function useAacDailyUseTracker({ profileId, ageSetting, enabled = true }: Opts) {
  const age = normalizeAgeSetting(ageSetting)
  const lastInputAt = useRef(0)
  const profileRef = useRef({ profileId, age })
  useEffect(() => {
    profileRef.current = { profileId, age }
  }, [profileId, age])

  const bumpActivity = useCallback(() => {
    lastInputAt.current = Date.now()
    const { profileId: id, age: a } = profileRef.current
    const visible = typeof document !== 'undefined' && document.visibilityState === 'visible'
    const next = recordUserActivity(loadDailyUseState(), {
      profileId: id,
      ageSetting: a,
      visible,
    })
    persist(next)
  }, [])

  const noteSpokenSentence = useCallback(() => {
    const { profileId: id, age: a } = profileRef.current
    persist(recordSpokenSentence(loadDailyUseState(), { profileId: id, ageSetting: a }))
  }, [])

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return

    const startOrResume = () => {
      const { profileId: id, age: a } = profileRef.current
      lastInputAt.current = Date.now()
      persist(recordAppSession(loadDailyUseState(), { profileId: id, ageSetting: a }))
    }

    const onHidden = () => {
      const { profileId: id, age: a } = profileRef.current
      persist(recordAppHidden(loadDailyUseState(), { profileId: id, ageSetting: a }))
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') onHidden()
      else startOrResume()
    }

    // Cold start / mount counts as a session when visible
    if (document.visibilityState === 'visible') startOrResume()

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onHidden)
    window.addEventListener('focus', startOrResume)
    window.addEventListener('blur', onHidden)

    const onInput = () => {
      lastInputAt.current = Date.now()
      bumpActivity()
    }
    window.addEventListener('pointerdown', onInput, { passive: true })
    window.addEventListener('keydown', onInput)

    const idleTick = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      const idleFor = Date.now() - lastInputAt.current
      if (idleFor >= SESSION_IDLE_MS) {
        const { profileId: id, age: a } = profileRef.current
        persist(recordIdlePause(loadDailyUseState(), { profileId: id, ageSetting: a }))
      } else {
        const { profileId: id, age: a } = profileRef.current
        persist(checkpointActiveTime(loadDailyUseState(), { profileId: id, ageSetting: a }))
      }
    }, 60_000)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onHidden)
      window.removeEventListener('focus', startOrResume)
      window.removeEventListener('blur', onHidden)
      window.removeEventListener('pointerdown', onInput)
      window.removeEventListener('keydown', onInput)
      window.clearInterval(idleTick)
      onHidden()
    }
  }, [enabled, bumpActivity, profileId, age])

  return { noteSpokenSentence }
}
