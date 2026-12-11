import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
 * - Row/col: first pass highlights absolute visual rows (btn.row), Select locks a
 *   row, second pass columns (btn.col). Masked tiles are skipped without
 *   renumbering Fitzgerald rows — motor planning stays stable.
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
  const setHighlightRef = useRef(setHighlightId)
  const listRef = useRef(list)
  const idxRef = useRef(idx)
  const phaseRef = useRef(phase)
  const lockedRowRef = useRef(lockedRow)
  const modeRef = useRef(mode)
  const colsRef = useRef(Math.max(1, columns))
  const activeRowsRef = useRef<number[]>([])

  /** Absolute visual row indexes that still have at least one unmasked tile. */
  const activeRows = useMemo(() => {
    const rows = new Set<number>()
    for (const b of list) {
      if (typeof b.row === 'number') rows.add(b.row)
      else {
        // Fallback for fringe without row — keep linear index mapping.
        const i = list.indexOf(b)
        rows.add(Math.floor(i / Math.max(1, columns)))
      }
    }
    return [...rows].sort((a, b) => a - b)
  }, [list, columns])

  // Keep latest callbacks / scan state off the render path (lint: refs during render).
  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])
  useEffect(() => {
    setHighlightRef.current = setHighlightId
  }, [setHighlightId])
  useEffect(() => {
    listRef.current = list
  }, [list])
  useEffect(() => {
    idxRef.current = idx
  }, [idx])
  useEffect(() => {
    phaseRef.current = phase
  }, [phase])
  useEffect(() => {
    lockedRowRef.current = lockedRow
  }, [lockedRow])
  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(() => {
    colsRef.current = Math.max(1, columns)
  }, [columns])
  useEffect(() => {
    activeRowsRef.current = activeRows
  }, [activeRows])

  const rowCount = Math.max(1, activeRows.length)

  const tilesInAbsoluteRow = useCallback((row: number, current = listRef.current) => {
    return current
      .filter((b) => {
        if (typeof b.row === 'number') return b.row === row
        const i = current.indexOf(b)
        return Math.floor(i / Math.max(1, colsRef.current)) === row
      })
      .sort((a, b) => (a.col ?? 0) - (b.col ?? 0))
  }, [])

  useEffect(() => {
    setIdx(0)
    setPhase('row')
    setLockedRow(activeRows[0] ?? 0)
  }, [idsKey, mode, activeRows])

  useEffect(() => {
    if (!enabled || !list.length) {
      setHighlightRef.current(null)
      return
    }
    if (mode === 'rowcol' && phase === 'row') {
      const row = activeRows[idx % activeRows.length] ?? 0
      const first = tilesInAbsoluteRow(row, list)[0]
      setHighlightRef.current(first?.id ?? null)
      return
    }
    if (mode === 'rowcol' && phase === 'col') {
      const rowTiles = tilesInAbsoluteRow(lockedRow, list)
      const col = rowTiles.length ? idx % rowTiles.length : 0
      setHighlightRef.current(rowTiles[col]?.id ?? null)
      return
    }
    setHighlightRef.current(list[idx % list.length]?.id ?? null)
  }, [enabled, idsKey, idx, list, mode, phase, lockedRow, columns, activeRows, tilesInAbsoluteRow])

  useEffect(() => {
    if (!enabled || !list.length || paused) return
    const t = window.setInterval(() => {
      const m = modeRef.current
      const current = listRef.current
      if (m === 'rowcol' && phaseRef.current === 'row') {
        const rows = activeRowsRef.current.length || 1
        setIdx((i) => (i + 1) % rows)
        return
      }
      if (m === 'rowcol' && phaseRef.current === 'col') {
        const rowTiles = current
          .filter((b) =>
            typeof b.row === 'number'
              ? b.row === lockedRowRef.current
              : Math.floor(current.indexOf(b) / colsRef.current) === lockedRowRef.current,
          )
          .sort((a, b) => (a.col ?? 0) - (b.col ?? 0))
        setIdx((i) => (i + 1) % Math.max(rowTiles.length, 1))
        return
      }
      setIdx((i) => (i + 1) % Math.max(current.length, 1))
    }, speedMs)
    return () => window.clearInterval(t)
  }, [enabled, idsKey, speedMs, list.length, paused, mode, phase])

  const activateCurrent = useCallback(() => {
    const current = listRef.current
    const rows = activeRowsRef.current
    if (modeRef.current === 'rowcol' && phaseRef.current === 'row') {
      const row = rows[idxRef.current % rows.length] ?? 0
      setLockedRow(row)
      lockedRowRef.current = row
      setPhase('col')
      phaseRef.current = 'col'
      setIdx(0)
      return
    }
    if (modeRef.current === 'rowcol' && phaseRef.current === 'col') {
      const rowTiles = tilesInAbsoluteRow(lockedRowRef.current, current)
      const col = rowTiles.length ? idxRef.current % rowTiles.length : 0
      const btn = rowTiles[col]
      if (btn) onSelectRef.current(btn)
      setPhase('row')
      phaseRef.current = 'row'
      setIdx(0)
      return
    }
    const btn = current[idxRef.current % current.length]
    if (btn) onSelectRef.current(btn)
  }, [tilesInAbsoluteRow])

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
  }, [enabled, activateCurrent])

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
