import type { AgeBand } from '../types'
import { toLegacyAgeBand } from './ageBands'

export function numberPool(ageBand: AgeBand | '3-6' | '7-12') {
  const legacy = ageBand === '3-6' || ageBand === '7-12' ? ageBand : toLegacyAgeBand(ageBand)
  const max = legacy === '3-6' ? 5 : 20
  return Array.from({ length: max }, (_, i) => i + 1)
}
