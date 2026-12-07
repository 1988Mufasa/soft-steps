import type { AacPrefs } from '../data/aacPresets'
import { AAC_MASK_PRESETS, type AacMaskPresetId } from '../data/aacMaskPresets'
import { AAC_COACHING_PROMPTS } from '../data/aacCoaching'

type Props = {
  prefs: AacPrefs
  onChange: (patch: Partial<AacPrefs>) => void
  onApplyMaskPreset: (id: AacMaskPresetId) => void
  onOpenSnapAdd: () => void
  onOpenAdmin: () => void
  onStartCoaching: (promptId: string) => void
  onClose: () => void
}

/**
 * Quick-Edit overlay — fast session tweaks on Talk without leaving the board.
 * Deep customize lives in Full Admin.
 */
export function AacQuickEditPanel({
  prefs,
  onChange,
  onApplyMaskPreset,
  onOpenSnapAdd,
  onOpenAdmin,
  onStartCoaching,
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
        Session tweaks for SLPs / teachers. Core slots never move. Use Full Admin for reports &amp;
        backups.
      </p>

      <h3 className="aac-access-subhead">Mask presets</h3>
      <div className="aac-chip-row">
        {AAC_MASK_PRESETS.map((p) => (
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

      <h3 className="aac-access-subhead">Talk chrome (hidden by default)</h3>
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
      <p className="fine-print">
        Message history (⋯ → Message history) has its own pause/clear. Backups &amp; voice banking
        live in Full Admin → Team sync.
      </p>

      <h3 className="aac-access-subhead">Weekly coaching (10 min highlight)</h3>
      <div className="aac-chip-row">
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

      <div className="confirm-row" style={{ marginTop: '0.75rem' }}>
        <button type="button" className="btn btn-secondary" onClick={onOpenSnapAdd}>
          Snap &amp; Add word
        </button>
        <button type="button" className="btn btn-primary" onClick={onOpenAdmin}>
          Full Admin…
        </button>
      </div>
    </div>
  )
}
