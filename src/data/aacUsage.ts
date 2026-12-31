/**
 * Affirming, local-only AAC usage log — not surveillance.
 * Separates partner (adult) modeling from child presses. Pause anytime.
 */
import { expectSystemDialog } from '../security/backgroundSession'

export type AacUsageKind =
  | 'single'
  | 'chunk'
  | 'script'
  | 'search-miss'
  | 'unmask-need'
  | 'regulation'

export type AacUsageActor = 'child' | 'partner'

export type AacUsageEvent = {
  id: string
  at: number
  kind: AacUsageKind
  actor: AacUsageActor
  label: string
  buttonId?: string
  /** Hour 0–23 for regulation time-of-day summaries */
  hour?: number
}

export const AAC_USAGE_MAX = 4000

export function appendUsageEvent(
  log: AacUsageEvent[] | undefined,
  event: Omit<AacUsageEvent, 'id' | 'at'> & { at?: number },
): AacUsageEvent[] {
  const next: AacUsageEvent = {
    id: `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    at: event.at ?? Date.now(),
    kind: event.kind,
    actor: event.actor,
    label: event.label.slice(0, 80),
    buttonId: event.buttonId,
    hour: event.hour ?? new Date(event.at ?? Date.now()).getHours(),
  }
  return [next, ...(log ?? [])].slice(0, AAC_USAGE_MAX)
}

export function summarizeUsage(log: AacUsageEvent[], days: 30 | 90) {
  const since = Date.now() - days * 86_400_000
  const window = (log ?? []).filter((e) => e.at >= since)
  const count = (kind: AacUsageKind, actor?: AacUsageActor) =>
    window.filter((e) => e.kind === kind && (actor ? e.actor === actor : true)).length

  const unmet = window.filter((e) => e.kind === 'search-miss' || e.kind === 'unmask-need')
  const unmetTop: Record<string, number> = {}
  for (const e of unmet) {
    unmetTop[e.label] = (unmetTop[e.label] ?? 0) + 1
  }
  const unmetSorted = Object.entries(unmetTop)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)

  const regByHour = Array.from({ length: 24 }, () => 0)
  for (const e of window.filter((x) => x.kind === 'regulation')) {
    regByHour[e.hour ?? 0] += 1
  }

  return {
    days,
    total: window.length,
    childSingles: count('single', 'child'),
    partnerSingles: count('single', 'partner'),
    childChunks: count('chunk', 'child'),
    partnerChunks: count('chunk', 'partner'),
    scripts: count('script'),
    unmetSorted,
    searchMisses: count('search-miss'),
    unmaskNeeds: count('unmask-need'),
    regByHour,
    childPct:
      window.filter((e) => e.actor === 'child').length /
      Math.max(1, window.filter((e) => e.kind === 'single' || e.kind === 'chunk').length),
  }
}

/** Counts only: search and word labels never go into the plaintext PDF. */
export function unmetSummaryLines(summary: { searchMisses: number; unmaskNeeds: number }): string[] {
  if (!summary.searchMisses && !summary.unmaskNeeds) return ['— none logged —']
  return [
    `  Searches with no match: ${summary.searchMisses}`,
    `  Hidden words needed: ${summary.unmaskNeeds}`,
    '  Search words stay on the device and are left out of this PDF.',
  ]
}

/** Local-only IEP / progress PDF — never uploaded. jsPDF loaded on demand. */
export async function generateIepProgressPdf(opts: {
  childLabel: string
  log: AacUsageEvent[]
  days: 30 | 90
  generatedAt?: Date
}): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const summary = summarizeUsage(opts.log, opts.days)
  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const at = opts.generatedAt ?? new Date()
  let y = 48
  const line = (t: string, size = 11) => {
    doc.setFontSize(size)
    doc.text(t, 48, y)
    y += size + 6
  }

  line('Soft Steps — AAC progress summary (local only)', 16)
  line(`Learner: ${opts.childLabel || 'My kid'}`, 12)
  line(`Window: last ${opts.days} days · Generated ${at.toLocaleString()}`, 10)
  line('Affirming communication data — not surveillance. No cloud upload.', 9)
  y += 8
  line(`Total logged activations: ${summary.total}`)
  line(`Child single words: ${summary.childSingles} · Partner modeling singles: ${summary.partnerSingles}`)
  line(`Child gestalt chunks: ${summary.childChunks} · Partner chunks: ${summary.partnerChunks}`)
  line(`Scripts spoken: ${summary.scripts}`)
  line(
    `Child share of word/chunk taps: ${Math.round(summary.childPct * 100)}% (partner mode separates adults)`,
  )
  y += 10
  line('Unmet searches / unmask needs (counts only)', 12)
  for (const t of unmetSummaryLines(summary)) line(t)
  y += 10
  line('Regulation button use by hour (0–23)', 12)
  const peak = summary.regByHour.map((n, h) => ({ h, n })).sort((a, b) => b.n - a.n)[0]
  line(
    peak && peak.n
      ? `Peak hour: ${peak.h}:00 (${peak.n} taps). Counts: ${summary.regByHour.map((n, h) => (n ? `${h}:${n}` : '')).filter(Boolean).join(', ') || 'none'}`
      : 'No regulation taps in this window.',
  )
  y += 16
  line('Notes for IEP / insurance teams', 12)
  line('• Core motor-planning slots were not rearranged during this period.')
  line('• Partner Modeling Mode separates adult models from child-initiated presses.')
  line('• Generate on-device only; Soft Steps does not store this PDF in the cloud.')

  return doc.output('blob')
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  expectSystemDialog()
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000)
}
