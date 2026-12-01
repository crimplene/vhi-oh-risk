import type { HazardAssessment } from '../types'

export interface RefinementSummaryStats {
  complete: number
  total: number
  percent: number
}

export function getRefinementSummaryStats(hazards: HazardAssessment[]): RefinementSummaryStats {
  const total = hazards.length
  const complete = hazards.filter((h) => Boolean(h.refinementComplete)).length
  const percent = total === 0 ? 0 : Math.round((complete / total) * 100)
  return { complete, total, percent }
}