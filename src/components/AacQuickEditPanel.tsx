import type { AacPrefs } from '../data/aacPresets'
import {
  MOTOR_PLANNING_LOCK_BLURB,
  maskPresetsForDirection,
  type AacMaskPresetId,
} from '../data/aacMaskPresets'
import { AAC_COACHING_PROMPTS } from '../data/aacCoaching'
import {
  AAC_SENSORY_THEMES,
  AAC_STIM_DAMPENING,
  AAC_TALK_PATH_MODES,
} from '../data/aacPresets'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
  onApplyMaskPreset: (id: AacMaskPresetId) => void
  onOpenSnapAdd: () => void
  onOpenAdmin: () => void
  onStartCoaching: (promptId: string) => void
  /** One-tap Partner Mode (parental gate handled by caller) */
  onTogglePartnerMode: () => void
  onClose: () => void
}

/**
 * Quick-Edit overlay — fast session tweaks on Talk without leaving the board.
 * Model language + Snap & Add first; deep customize lives in Full Admin.
 */
export function AacQuickEditPanel({
  prefs,
  onChange,
  onApplyMaskPreset,
  onOpenSnapAdd,
  onOpenAdmin,
  onStartCoaching,
  onTogglePartnerMode,
  onClose,
}: Props) {
  return (
    <div className="aac-quick-edit" role="dialog" aria-label="Quick Edit">
      <header className="aac-speech-map-head">
        <h2>Quick-Edit</h2>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </header>
      <p className="fine-print">
        Fast SLP / parent tools. Core 4×4 never moves. Full Admin for reports &amp; device handoff.
      </p>

      <h3 className="aac-access-subhead">Model language</h3>
      <div className="confirm-row">
        <button
          type="button"
          className={`btn ${prefs.partnerModelEnabled ? 'btn-primary' : 'btn-secondary'}`}
          onClick={onTogglePartnerMode}
        >
          {prefs.partnerModelEnabled ? 'Exit Partner Mode' : 'Partner Mode'}
        </button>
        <button
          type="button"
          className={`btn ${prefs.modelMode ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => onChange({ modelMode: !prefs.modelMode })}
        >
          {prefs.modelMode ? 'Exit Model' : 'Model mode'}
        </button>
      </div>
      <div className="aac-chip-row" style={{ marginTop: '0.4rem' }}>
        {AAC_COACHING_PROMPTS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="chip"
            title={p.blurb}
            onClick={() => onStartCoaching(p.id)}
          >
            {p.emoji} {p.title}
          </button>
        ))}
      </div>

      <h3 className="aac-access-subhead">Add a personal word</h3>
      <button type="button" className="btn btn-primary" onClick={onOpenSnapAdd}>
        Snap &amp; Add / photo word
      </button>
      <p className="fine-print">Type or photo → save. Fringe only — core slots stay put.</p>

      <h3 className="aac-access-subhead">Talk path</h3>
      <div className="aac-chip-row" role="radiogroup" aria-label="Builders or gestalt">
        {AAC_TALK_PATH_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={prefs.talkPathMode === m.id}
            className={`chip ${prefs.talkPathMode === m.id ? 'is-active' : ''}`}
            title={m.blurb}
            onClick={() =>
              onChange({
                talkPathMode: m.id,
                gestaltBarEnabled: m.id === 'gestalt' || m.id === 'both',
              })
            }
          >
            {m.label}
          </button>
        ))}
      </div>

      <h3 className="aac-access-subhead">Display</h3>
      <div className="aac-chip-row" role="radiogroup" aria-label="Sensory theme">
        {AAC_SENSORY_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={prefs.sensoryTheme === t.id}
            className={`chip ${prefs.sensoryTheme === t.id ? 'is-active' : ''}`}
            title={t.blurb}
            onClick={() => onChange({ sensoryTheme: t.id })}
          >
            {t.label}
          </button>
        ))}
      </div>
      <label className="check-line">
        <input
          type="checkbox"
          checked={prefs.advocacyStripEnabled}
          onChange={(e) => onChange({ advocacyStripEnabled: e.target.checked })}
        />
        Self-advocacy strip on Talk
      </label>

      <h3 className="aac-access-subhead">Anti-distraction</h3>
      <div className="aac-chip-row">
        {AAC_STIM_DAMPENING.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`chip ${prefs.stimDampening === s.id ? 'is-active' : ''}`}
            title={s.blurb}
            onClick={() =>
              onChange({
                stimDampening: s.id,
                babbleMode: s.id !== 'off' ? true : prefs.babbleMode,
              })
            }
          >
            {s.label}
          </button>
        ))}
      </div>

      <h3 className="aac-access-subhead">Motor-planning lock + masks</h3>
      <p className="fine-print" role="note" data-testid="motor-planning-lock">
        {MOTOR_PLANNING_LOCK_BLURB}
      </p>

      <p className="field-label">Grow vocabulary (child progress)</p>
      <div className="aac-chip-row" role="group" aria-label="Grow mask presets">
        {maskPresetsForDirection('grow').map((p) => (
          <button
            key={p.id}
            type="button"
            className="chip"
            title={p.blurb}
            onClick={() => onApplyMaskPreset(p.id)}
          >
            {p.emoji} {p.label}
          </button>
        ))}
      </div>

      <p className="field-label">Simplify board (fatigue / ALS / dementia)</p>
      <div className="aac-chip-row" role="group" aria-label="Simplify mask presets">
        {maskPresetsForDirection('simplify').map((p) => (
          <button
            key={p.id}
            type="button"
            className="chip"
            title={p.blurb}
            data-testid={`mask-simplify-${p.id}`}
            onClick={() => onApplyMaskPreset(p.id)}
          >
            {p.emoji} {p.label}
          </button>
        ))}
      </div>

      <label className="field-label">
        Hidden tiles look like
        <select
          value={prefs.maskedSlotStyle}
          onChange={(e) =>
            onChange({ maskedSlotStyle: e.target.value as AacPrefs['maskedSlotStyle'] })
          }
        >
          <option value="ghost">Ghost (dim outline — muscle memory)</option>
          <option value="blank">Blank (empty reserved cell)</option>
        </select>
      </label>

      <details className="aac-quick-more">
        <summary>More session chrome</summary>
        <label className="check-line">
          <input
            type="checkbox"
            checked={prefs.contextBarEnabled}
            onChange={(e) => onChange({ contextBarEnabled: e.target.checked })}
          />
          Context bar
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={prefs.firstThenBarEnabled}
            onChange={(e) => onChange({ firstThenBarEnabled: e.target.checked })}
          />
          First–Then bar
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={prefs.gestaltBarEnabled}
            onChange={(e) => onChange({ gestaltBarEnabled: e.target.checked })}
          />
          Tone / chunks (GLP)
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={prefs.showDeviceStatus}
            onChange={(e) => onChange({ showDeviceStatus: e.target.checked })}
          />
          Device status chip
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={prefs.maskPaintMode}
            onChange={(e) => onChange({ maskPaintMode: e.target.checked })}
          />
          Mask Mode (eye / drag to hide)
        </label>
        <label className="check-line">
          <input
            type="checkbox"
            checked={prefs.pauseDataLogging}
            onChange={(e) => onChange({ pauseDataLogging: e.target.checked })}
          />
          Pause data logging
        </label>
      </details>

      <div className="confirm-row" style={{ marginTop: '0.75rem' }}>
        <button type="button" className="btn btn-primary" onClick={onOpenAdmin}>
          Full Admin…
        </button>
      </div>
    </div>
  )
}
