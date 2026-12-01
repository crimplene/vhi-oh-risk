import { describe, expect, it } from 'vitest'
import { getRefinementSummaryStats } from './summary'
import type { HazardAssessment } from '../types'

function hazard(refinementComplete: boolean): HazardAssessment {
  return {
    id: 'h-1',
    name: 'H',
    generatedAutomatically: true,
    controlType: 'Engineering Controls',
  exposureFrequency: 'Routine',
    score: 1,
    refinementComplete,
  } as HazardAssessment
}

describe('getRefinementSummaryStats', () => {
  it('returns zero stats for empty hazards', () => {
    expect(getRefinementSummaryStats([])).toEqual({ complete: 0, total: 0, percent: 0 })
  })

  it('calculates completion count and percent', () => {
    const hazards = [hazard(true), hazard(false), hazard(true)]
    expect(getRefinementSummaryStats(hazards)).toEqual({ complete: 2, total: 3, percent: 67 })
  })
})