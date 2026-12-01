import { describe, expect, it } from 'vitest'
import type { HazardAssessment } from '../types'
import { buildDecisionOutput } from './decision'

function mkHazard(overrides: Partial<HazardAssessment>): HazardAssessment {
  return {
    id: 'h-1',
    name: 'Noise',
    controlType: 'Engineering Controls',
    exposureFrequency: 'Routine',
    score: 2,
    generatedAutomatically: true,
    category: 'Physical',
    refinement: {
      exposure_credibility: 'medium',
      early_detection: 'available',
      non_routine_peak_exposure: 'no',
      noise_threshold_band: 'above',
    },
    refinementComplete: true,
    ...overrides,
  }
}

describe('buildDecisionOutput', () => {
  it('returns surveillance required for credible noise exposure with early detection', () => {
    const output = buildDecisionOutput([mkHazard({})], 1)
    expect(output.outcome_type).toBe('SURVEILLANCE_REQUIRED')
    expect(output.specialist_review_required).toBe(false)
    expect(output.periodic_surveillance.some((item) => item.type === 'audiometry')).toBe(true)
  })

  it('returns no surveillance when controls are highly effective and credibility low', () => {
    const output = buildDecisionOutput([
      mkHazard({
        name: 'Heat',
        score: -3,
        refinement: {
          exposure_credibility: 'low',
          early_detection: 'limited',
          non_routine_peak_exposure: 'no',
        },
      }),
    ], 1)

    expect(output.outcome_type).toBe('NO_SURVEILLANCE')
  })

  it('escalates CMR hazards to specialist review', () => {
    const output = buildDecisionOutput([
      mkHazard({
        name: 'CMR Substances',
        category: 'Chemical',
        score: 1,
        refinement: {
          exposure_credibility: 'high',
          early_detection: 'none',
          non_routine_peak_exposure: 'yes',
          dust_type: 'mixed',
        },
      }),
    ], 3)

    expect(output.outcome_type).toBe('SPECIALIST_REVIEW_REQUIRED')
    expect(output.specialist_review_required).toBe(true)
  })
})
