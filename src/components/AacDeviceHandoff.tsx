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
          <strong>This device</strong> — Download board + progress (or scan a folder QR).
        </li>
        <li>
          <strong>Move the file</strong> — AirDrop, Messages, USB, or shared classroom folder. Do not
          upload to Soft Steps cloud (there isn’t one).
        </li>
        <li>
          <strong>Other device</strong> — Open Soft Steps → Grown-ups / Full Admin → Import package
          (or Scan QR). Talk opens with the same board; core 4×4 slots stay fixed.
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
        Large photo / voice boards: use JSON (QR strips photos). Encrypted full-app backup still
        lives under Grown-ups → Backup when you need settings + PIN-protected restore.
      </p>
    </div>
  )
}
