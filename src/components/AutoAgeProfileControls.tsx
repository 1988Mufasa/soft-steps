/**
 * Opt-in birthday auto-age controls for caregivers (PIN-gated Parent Dashboard / setup).
 * Never rendered on the Talk screen.
 */

import { useEffect, useState } from 'react'
import { autoAgeCopy } from '../data/autoAgeCopy'
import {
  isValidBirthIsoDate,
  loadProfileBirthDate,
  removeProfileBirthDate,
  saveProfileBirthDate,
} from '../data/profileBirthDate'
import type { AacBoardLang } from '../data/aacI18n'
import type { KidProfile } from '../types'
import { isAdultAgeSetting } from '../data/ageBands'
import { autoAgeMissingLocalBirthDate } from '../data/autoAge'

type Props = {
  profile: KidProfile
  boardLang?: AacBoardLang
  onChange: (next: KidProfile) => void
  /** Compact embedded style inside setup cards */
  embedded?: boolean
}

function todayIsoLocal(): string {
  const n = new Date()
  const mm = String(n.getMonth() + 1).padStart(2, '0')
  const dd = String(n.getDate()).padStart(2, '0')
  return `${n.getFullYear()}-${mm}-${dd}`
}

export function AutoAgeProfileControls({
  profile,
  boardLang = 'en',
  onChange,
  embedded,
}: Props) {
  const copy = autoAgeCopy(boardLang)
  const adult = isAdultAgeSetting(profile.ageBand)
  const stored = loadProfileBirthDate(profile.id)
  const [birthInput, setBirthInput] = useState(stored?.isoDate ?? '')
  const [birthError, setBirthError] = useState('')
  const [maxDate] = useState(todayIsoLocal)

  useEffect(() => {
    const next = loadProfileBirthDate(profile.id)
    setBirthInput(next?.isoDate ?? '')
    setBirthError('')
  }, [profile.id, profile.autoAgeEnabled])

  if (adult) return null

  const enabled = profile.autoAgeEnabled === true

  const setEnabled = (on: boolean) => {
    if (!on) {
      removeProfileBirthDate(profile.id)
      setBirthInput('')
      setBirthError('')
      onChange({ ...profile, autoAgeEnabled: false, ageAdvanceNotice: undefined })
      return
    }
    onChange({ ...profile, autoAgeEnabled: true })
  }

  const saveBirth = (raw: string) => {
    setBirthInput(raw)
    if (!raw) {
      removeProfileBirthDate(profile.id)
      setBirthError('')
      return
    }
    if (!isValidBirthIsoDate(raw)) {
      setBirthError(
        boardLang === 'es'
          ? 'Use una fecha válida (AAAA-MM-DD).'
          : 'Enter a valid date (YYYY-MM-DD).',
      )
      return
    }
    if (raw > todayIsoLocal()) {
      setBirthError(
        boardLang === 'es'
          ? 'El cumpleaños no puede ser en el futuro.'
          : 'Birthday cannot be in the future.',
      )
      return
    }
    saveProfileBirthDate(profile.id, raw)
    setBirthError('')
    if (!profile.autoAgeEnabled) {
      onChange({ ...profile, autoAgeEnabled: true })
    }
  }

  const dismissNotice = () => {
    onChange({
      ...profile,
      ageAdvanceNotice: undefined,
    })
  }

  return (
    <div
      className={`auto-age-controls ${embedded ? 'is-embedded' : ''}`}
      data-testid="auto-age-controls"
    >
      <h3 className="field-label">{copy.editHeading}</h3>
      <p className="fine-print">{copy.optInHelp}</p>
      <label className="toggle-row" style={{ gap: '0.5rem', alignItems: 'center' }}>
        <input
          type="checkbox"
          data-testid="auto-age-opt-in"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        <span>{copy.optInLabel}</span>
      </label>

      {enabled ? (
        <>
          <label className="field-label">
            {copy.birthDateLabel}
            <input
              type="date"
              className="text-input"
              data-testid="auto-age-birth-date"
              value={birthInput}
              max={maxDate}
              onChange={(e) => saveBirth(e.target.value)}
            />
          </label>
          <p className="fine-print">{copy.birthDateHelp}</p>
          {birthError ? (
            <p className="form-error" role="status">
              {birthError}
            </p>
          ) : null}
          {autoAgeMissingLocalBirthDate({
            autoAgeEnabled: enabled,
            birthIso: birthInput || stored?.isoDate,
            ageBand: profile.ageBand,
          }) ? (
            <p className="fine-print" role="status" data-testid="auto-age-missing-dob">
              {copy.missingBirthDate}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost"
            data-testid="auto-age-turn-off"
            onClick={() => setEnabled(false)}
          >
            {copy.turnOff}
          </button>
        </>
      ) : null}

      {profile.ageAdvanceNotice ? (
        <aside
          className="dash-card auto-age-notice"
          role="status"
          data-testid="auto-age-notice"
        >
          <strong>{copy.noticeTitle}</strong>
          <p>
            {copy.noticeBody(
              profile.ageAdvanceNotice.fromBand,
              profile.ageAdvanceNotice.toBand,
              profile.ageAdvanceNotice.years,
            )}
          </p>
          <button
            type="button"
            className="btn btn-secondary"
            data-testid="auto-age-notice-dismiss"
            onClick={dismissNotice}
          >
            {copy.noticeDismiss}
          </button>
        </aside>
      ) : null}

      <p className="fine-print">{copy.privacyNote}</p>
    </div>
  )
}
