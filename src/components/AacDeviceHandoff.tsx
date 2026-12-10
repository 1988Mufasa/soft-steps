/**
 * Clear grown-up “copy to another device” flow — offline only, no cloud accounts.
 * Phone / tablet / home / school handoff via JSON backup or folder QR.
 */

type Props = {
  onExportPackage: () => void
  onImportPackage: () => void
  onOpenQr?: () => void
  compact?: boolean
}

export function AacDeviceHandoff({
  onExportPackage,
  onImportPackage,
  onOpenQr,
  compact = false,
}: Props) {
  return (
    <div className={`aac-device-handoff${compact ? ' is-compact' : ''}`}>
      <h3 className="aac-access-subhead">Copy to another device</h3>
      <p className="fine-print">
        Soft Steps stays offline — no login. Share a JSON file (AirDrop, USB, school drive) or a
        folder QR. Import on the other phone / tablet / home / school device. PWA works offline after
        install.
      </p>
      <ol className="aac-handoff-steps">
        <li>
          <strong>This device</strong> — Tap <em>Download board + progress</em> (or use Folder QR).
        </li>
        <li>
          <strong>Move the file</strong> — AirDrop, Messages, USB, or a shared classroom folder. Soft
          Steps has no cloud upload.
        </li>
        <li>
          <strong>Other device</strong> — Open Soft Steps → ⋯ → Grown-ups or Full Admin →{' '}
          <em>Copy / Share</em> → <em>Import on this device…</em> (or Folder QR). Core 4×4 slots stay
          fixed.
        </li>
      </ol>
      <div className="confirm-row">
        <button type="button" className="btn btn-primary" onClick={onExportPackage}>
          1. Download board + progress
        </button>
        <button type="button" className="btn btn-secondary" onClick={onImportPackage}>
          2. Import on this device…
        </button>
        {onOpenQr ? (
          <button type="button" className="btn btn-ghost" onClick={onOpenQr}>
            Folder QR instead…
          </button>
        ) : null}
      </div>
      <p className="fine-print">
        Large photo / voice boards: use the JSON file (QR strips photos). For a full settings backup
        with PIN encryption, use Grown-ups → Backup &amp; restore.
      </p>
    </div>
  )
}
