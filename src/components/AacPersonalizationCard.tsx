/**
 * Gentle "Add Mom/Dad/Caregiver photo" card for the People folder.
 * Photos stay on-device and ride in local backup. Dismissible once.
 */

type Props = {
  onAddPhoto: () => void
  onDismiss: () => void
}

export function AacPersonalizationCard({ onAddPhoto, onDismiss }: Props) {
  return (
    <aside
      className="aac-personalization-card"
      role="region"
      aria-label="Add family photos"
      data-testid="aac-personalization-card"
    >
      <p className="aac-personalization-title">Make it theirs</p>
      <p className="fine-print">
        Add a Mom, Dad, or caregiver photo to People. Pictures stay on this device and copy only
        when a grown-up exports a local backup — never uploaded.
      </p>
      <div className="confirm-row">
        <button type="button" className="btn btn-ghost" onClick={onDismiss}>
          Not now
        </button>
        <button type="button" className="btn btn-primary" onClick={onAddPhoto}>
          Add photo
        </button>
      </div>
    </aside>
  )
}
