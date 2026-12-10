/**
 * Edit Mode drawer — advanced tools off the everyday speaking screen.
 * Caller opens this only after the caregiver math gate / parent session.
 * Core 4×4 slots never rearrange from anything here.
 */

import {
  AAC_SENSORY_THEMES,
  AAC_SYMBOL_DISPLAYS,
  type AacPrefs,
  type AacSensoryTheme,
  type AacSymbolDisplay,
} from '../data/aacPresets'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
  onClose: () => void
  onOpenSnapAdd: () => void
  onOpenQuickEdit: () => void
  onOpenAdmin: () => void
  onOpenTuning: () => void
  onOpenGuidedAccess: () => void
  onOpenEditor: () => void
  onOpenHistory: () => void
  onOpenAccessPanel: () => void
  onTogglePartner: () => void
  onToggleModel: () => void
  onToggleMaskMode: () => void
}

export function AacEditModeDrawer({
  prefs,
  onChange,
  onClose,
  onOpenSnapAdd,
  onOpenQuickEdit,
  onOpenAdmin,
  onOpenTuning,
  onOpenGuidedAccess,
  onOpenEditor,
  onOpenHistory,
  onOpenAccessPanel,
  onTogglePartner,
  onToggleModel,
  onToggleMaskMode,
}: Props) {
  return (
    <div
      className="aac-edit-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Edit mode"
      data-testid="aac-edit-mode"
    >
      <header className="aac-speech-map-head">
        <h2>Edit Mode</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Advanced tools stay here so Talk stays calm. Changes never rearrange the fixed 4×4 core.
      </p>

      <h3 className="aac-access-subhead">Visual theme</h3>
      <div className="aac-chip-row" role="group" aria-label="Board theme">
        {AAC_SENSORY_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`chip ${prefs.sensoryTheme === t.id ? 'is-active' : ''}`}
            title={t.blurb}
            onClick={() =>
              onChange({
                sensoryTheme: t.id,
                highContrast: t.id === 'high-contrast' ? true : prefs.highContrast,
              })
            }
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="fine-print">
        High contrast and large-text / large-target toggles in Tuning & Access still stack on any
        theme.
      </p>

      <h3 className="aac-access-subhead">Symbol display</h3>
      <div className="aac-chip-row" role="group" aria-label="Symbol display">
        {AAC_SYMBOL_DISPLAYS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`chip ${prefs.symbolDisplay === s.id ? 'is-active' : ''}`}
            title={s.blurb}
            data-testid={`symbol-display-${s.id}`}
            onClick={() =>
              onChange({
                symbolDisplay: s.id as AacSymbolDisplay,
                stripShowSymbols: s.id !== 'text',
                displayMode:
                  s.id === 'cartoon'
                    ? 'mulberry'
                    : s.id === 'photos'
                      ? 'photo'
                      : prefs.displayMode,
              })
            }
          >
            {s.label}
          </button>
        ))}
      </div>
      <p className="fine-print">
        Cartoon uses Mulberry Symbols (© Steve Lee, CC BY-SA 4.0) offline. Photos use only pictures
        you add (Snap &amp; Add / People) — Soft Steps does not ship a stock photo pack; missing
        photos fall back to text.
      </p>

      <h3 className="aac-access-subhead">Board tools</h3>
      <div className="aac-edit-actions">
        <button type="button" className="btn btn-secondary" onClick={onOpenSnapAdd}>
          Snap &amp; Add word
        </button>
        <button type="button" className="btn btn-secondary" onClick={onOpenQuickEdit}>
          Quick-Edit (masks / coaching)
        </button>
        <button type="button" className="btn btn-secondary" onClick={onOpenEditor}>
          Full AAC editor
        </button>
        <button type="button" className="btn btn-secondary" onClick={onOpenAdmin}>
          Full Admin
        </button>
        <button type="button" className="btn btn-secondary" onClick={onToggleMaskMode}>
          {prefs.maskPaintMode ? 'Exit Mask Mode' : 'Mask Mode'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onToggleModel}>
          {prefs.modelMode ? 'Exit Model mode' : 'Model mode'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onTogglePartner}>
          {prefs.partnerModelEnabled ? 'Exit Partner Mode' : 'Partner Mode'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onOpenHistory}>
          Message history
        </button>
      </div>

      <h3 className="aac-access-subhead">Access &amp; lock kit</h3>
      <div className="aac-edit-actions">
        <button type="button" className="btn btn-secondary" onClick={onOpenTuning}>
          Tuning &amp; Access
        </button>
        <button type="button" className="btn btn-secondary" onClick={onOpenAccessPanel}>
          Full Access panel
        </button>
        <button type="button" className="btn btn-secondary" onClick={onOpenGuidedAccess}>
          Guided Access / screen lock kit
        </button>
      </div>

      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.classroomVolumeBoost}
          onChange={(e) => onChange({ classroomVolumeBoost: e.target.checked })}
        />
        Classroom volume boost
      </label>
      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.largeButtons}
          onChange={(e) => onChange({ largeButtons: e.target.checked })}
        />
        Larger hit targets
      </label>
      <label className="field-label">
        Theme id (a11y stack)
        <select
          value={prefs.sensoryTheme}
          onChange={(e) => onChange({ sensoryTheme: e.target.value as AacSensoryTheme })}
        >
          {AAC_SENSORY_THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
