import { useEffect, useMemo, useRef, useState } from 'react'
import type { AacButton } from '../data/aacPresets'

export type AacScanMode = 'linear' | 'rowcol'

type Props = {
  buttons: AacButton[]
  /** Grid columns for row/column scanning (core 4×4 → 4) */
  columns?: number
  speedMs: number
  enabled: boolean
  mode?: AacScanMode
  onSelect: (btn: AacButton) => void
  highlightId: string | null
  setHighlightId: (id: string | null) => void
}

/**
 * 1-switch / auto-scan access.
 * - Linear: highlight walks every unmasked tile; Space / Enter / Select activates.
 * - Row/col: first pass highlights rows, Select locks a row, second pass columns.
 * Core slots stay fixed — scanning only changes highlight, never layout.
 */
export function AacScanController({
  buttons,
  columns = 4,
  speedMs,
  enabled,
  mode = 'linear',
  onSelect,
  highlightId,
  setHighlightId,
}: Props) {
  const list = useMemo(() => buttons.filter((b) => !b.masked), [buttons])
  const idsKey = list.map((b) => b.id).join('|')
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  /** rowcol: picking row first, then column within that row */
  const [phase, setPhase] = useState<'row' | 'col'>('row')
  const [lockedRow, setLockedRow] = useState(0)

  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect
  const setHighlightRef = useRef(setHighlightId)
  setHighlightRef.current = setHighlightId
  const listRef = useRef(list)
  listRef.current = list
  const idxRef = useRef(idx)
  idxRef.current = idx
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const lockedRowRef = useRef(lockedRow)
  lockedRowRef.current = lockedRow
  const modeRef = useRef(mode)
  modeRef.current = mode
  const colsRef = useRef(Math.max(1, columns))
  colsRef.current = Math.max(1, columns)

  const rowCount = Math.max(1, Math.ceil(list.length / Math.max(1, columns)))

  useEffect(() => {
    setIdx(0)
    setPhase('row')
    setLockedRow(0)
  }, [idsKey, mode])

  useEffect(() => {
    if (!enabled || !list.length) {
      setHighlightRef.current(null)
      return
    }
    if (mode === 'rowcol' && phase === 'row') {
      const start = (idx % rowCount) * columns
      setHighlightRef.current(list[start]?.id ?? null)
      return
    }
    if (mode === 'rowcol' && phase === 'col') {
      const start = lockedRow * columns
      const rowLen = Math.min(columns, Math.max(0, list.length - start))
      const col = rowLen ? idx % rowLen : 0
      setHighlightRef.current(list[start + col]?.id ?? null)
      return
    }
    setHighlightRef.current(list[idx % list.length]?.id ?? null)
  }, [enabled, idsKey, idx, list, mode, phase, lockedRow, columns, rowCount])

  useEffect(() => {
    if (!enabled || !list.length || paused) return
    const t = window.setInterval(() => {
      const m = modeRef.current
      const current = listRef.current
      if (m === 'rowcol' && phaseRef.current === 'row') {
        const rows = Math.max(1, Math.ceil(current.length / colsRef.current))
        setIdx((i) => (i + 1) % rows)
        return
      }
      if (m === 'rowcol' && phaseRef.current === 'col') {
        const start = lockedRowRef.current * colsRef.current
        const rowLen = Math.min(colsRef.current, Math.max(0, current.length - start))
        setIdx((i) => (i + 1) % Math.max(rowLen, 1))
        return
      }
      setIdx((i) => (i + 1) % Math.max(current.length, 1))
    }, speedMs)
    return () => window.clearInterval(t)
  }, [enabled, idsKey, speedMs, list.length, paused, mode, phase])

  const activateCurrent = () => {
    const current = listRef.current
    const cols = colsRef.current
    if (modeRef.current === 'rowcol' && phaseRef.current === 'row') {
      const rows = Math.max(1, Math.ceil(current.length / cols))
      const row = idxRef.current % rows
      setLockedRow(row)
      lockedRowRef.current = row
      setPhase('col')
      phaseRef.current = 'col'
      setIdx(0)
      return
    }
    if (modeRef.current === 'rowcol' && phaseRef.current === 'col') {
      const start = lockedRowRef.current * cols
      const rowLen = Math.min(cols, Math.max(0, current.length - start))
      const col = rowLen ? idxRef.current % rowLen : 0
      const btn = current[start + col]
      if (btn) onSelectRef.current(btn)
      setPhase('row')
      phaseRef.current = 'row'
      setIdx(0)
      return
    }
    const btn = current[idxRef.current % current.length]
    if (btn) onSelectRef.current(btn)
  }

  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setPhase('row')
        setIdx(0)
        return
      }
      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault()
        setPaused((p) => !p)
        return
      }
      if (e.key !== ' ' && e.key !== 'Enter') return
      e.preventDefault()
      activateCurrent()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])

  if (!enabled) return null

  const label =
    mode === 'rowcol'
      ? phase === 'row'
        ? `Row ${(idx % rowCount) + 1}/${rowCount}`
        : `Col · ${list.find((b) => b.id === highlightId)?.label ?? ''}`
      : highlightId
        ? list.find((b) => b.id === highlightId)?.label ?? ''
        : ''

  return (
    <div className="aac-scan-bar" role="group" aria-label="Switch scanning">
      <span className="fine-print">
        {paused ? 'Paused' : 'Scanning'}
        {label ? ` · ${label}` : ''}
        {mode === 'rowcol' ? ' · row→col' : ' · linear'}
      </span>
      <div className="aac-scan-actions">
        <button type="button" className="btn btn-ghost" onClick={() => setPaused((p) => !p)}>
          {paused ? 'Resume' : 'Pause'}
        </button>
        {mode === 'rowcol' && phase === 'col' ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setPhase('row')
              setIdx(0)
            }}
          >
            Back to rows
          </button>
        ) : null}
        <button type="button" className="btn btn-primary" onClick={activateCurrent}>
          Select
        </button>
      </div>
    </div>
  )
}
