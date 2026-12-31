import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { PlaintextExportWarning } from '../components/PlaintextExportWarning'
import { onBackgroundLock } from '../security/backgroundSession'
import type { PlaintextExportKind } from '../security/plaintextExports'

type Pending = { kind: PlaintextExportKind; run: () => void }

/** Every unencrypted export goes through this warning first. */
export function usePlaintextExportWarning() {
  const [pending, setPending] = useState<Pending | null>(null)

  useEffect(() => onBackgroundLock(() => setPending(null)), [])

  const confirmPlaintextExport = useCallback((kind: PlaintextExportKind, run: () => void) => {
    setPending({ kind, run })
  }, [])

  const plaintextExportModal: ReactNode = pending ? (
    <PlaintextExportWarning
      kind={pending.kind}
      onCancel={() => setPending(null)}
      onConfirm={() => {
        setPending(null)
        // Run inside the click so print and share keep user activation.
        pending.run()
      }}
    />
  ) : null

  return { confirmPlaintextExport, plaintextExportModal }
}
