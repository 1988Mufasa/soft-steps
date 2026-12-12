/**
 * Caregiver / SLP guided setup checklist — also linked from Grown-ups settings.
 */

import { useMemo, useState } from 'react'
import {
  dismissBackupPrompt,
  GUIDED_SETUP_STEPS,
  guidedSetupProgress,
  loadGuidedSetup,
  shouldShowBackupPrompt,
  toggleGuidedSetupStep,
  type GuidedSetupState,
  type GuidedSetupStepId,
} from '../data/aacGuidedSetup'

type Props = {
  profileId: string
  profileName?: string
  /** Compact banner mode for post-customization nudge */
  mode?: 'full' | 'backup-nudge'
  onOpenBackup?: () => void
  onOpenGuidedAccess?: () => void
  onOpenOsDocs?: () => void
  onClose?: () => void
}

export function GuidedSetupChecklist({
  profileId,
  profileName,
  mode = 'full',
  onOpenBackup,
  onOpenGuidedAccess,
  onOpenOsDocs,
  onClose,
}: Props) {
  const [state, setState] = useState<GuidedSetupState>(() => loadGuidedSetup(profileId))
  const progress = useMemo(() => guidedSetupProgress(state), [state])

  const refresh = (next: GuidedSetupState) => setState(next)

  const onToggle = (id: GuidedSetupStepId) => {
    refresh(toggleGuidedSetupStep(profileId, id))
  }

  if (mode === 'backup-nudge') {
    if (!shouldShowBackupPrompt(state)) return null
    return (
      <div
        className="dash-card aac-backup-nudge"
        role="status"
        data-testid="guided-setup-backup-nudge"
      >
        <h3>Backup recommended</h3>
        <p className="fine-print">
          You customized Talk for {profileName ?? 'this profile'}. Export an encrypted backup now so
          clinic ↔ home copies stay safe. Soft Steps never uploads the file.
        </p>
        <div className="confirm-row">
          {onOpenBackup ? (
            <button
              type="button"
              className="btn btn-secondary"
              data-testid="guided-setup-backup-cta"
              onClick={() => {
                // Open Backup only — do not mark the checklist step done until the
                // caregiver actually exports (they may cancel the share sheet).
                onOpenBackup()
              }}
            >
              Export backup…
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => refresh(dismissBackupPrompt(profileId))}
          >
            Later
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className="dash-card guided-setup-checklist"
      data-testid="guided-setup-checklist"
      role="region"
      aria-label="Guided setup checklist"
    >
      <header className="aac-speech-map-head">
        <h2>Guided setup checklist</h2>
        {onClose ? (
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        ) : null}
      </header>
      <p className="fine-print">
        For caregivers and SLPs setting up Soft Steps for{' '}
        <strong>{profileName ?? 'this communicator'}</strong>. Progress saves on this device per
        profile ({progress.done}/{progress.total} done). Soft Steps stays offline — OS locks are what
        keep kids from leaving Talk.
      </p>

      <ul className="guided-setup-list">
        {GUIDED_SETUP_STEPS.map((step) => {
          const checked = Boolean(state.completed[step.id])
          return (
            <li key={step.id} className={checked ? 'is-done' : ''}>
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={checked}
                  data-testid={`guided-setup-step-${step.id}`}
                  onChange={() => onToggle(step.id)}
                />
                <span>
                  <strong>{step.title}</strong>
                  <span className="fine-print">{step.blurb}</span>
                </span>
              </label>
              {step.action === 'backup' && onOpenBackup ? (
                <button type="button" className="btn btn-ghost" onClick={onOpenBackup}>
                  Open backup…
                </button>
              ) : null}
              {step.action === 'guided-access' && onOpenGuidedAccess ? (
                <button type="button" className="btn btn-ghost" onClick={onOpenGuidedAccess}>
                  Open Guided Access kit…
                </button>
              ) : null}
              {step.action === 'os-docs' && onOpenOsDocs ? (
                <button type="button" className="btn btn-ghost" onClick={onOpenOsDocs}>
                  OS protection guide…
                </button>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
