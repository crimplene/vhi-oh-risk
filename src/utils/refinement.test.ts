import { describe, expect, it } from 'vitest'
import type { HazardAssessment } from '../types'
import { isRefinementComplete } from './refinement'

function baseHazard(name: string): HazardAssessment {
  return {
    id: `h-${name}`,
    name,
    controlType: 'Unknown',
    exposureFrequency: 'Unknown',
    score: 0,
    generatedAutomatically: true,
    category: 'Physical',
    refinement: {
      exposure_credibility: 'medium',
      early_detection: 'available',
      non_routine_peak_exposure: 'no',
    },
  }
}

describe('isRefinementComplete physical threshold logic', () => {
  it('does not require noise/HAV thresholds for heat exposure hazards', () => {
    const hazard = baseHazard('Heat')
    expect(isRefinementComplete(hazard)).toBe(true)
  })

  it('requires noise threshold band for noise hazards', () => {
    const hazard = baseHazard('Noise')
    expect(isRefinementComplete(hazard)).toBe(false)

    hazard.refinement = {
      exposure_credibility: 'medium',
      early_detection: 'available',
      non_routine_peak_exposure: 'no',
      noise_threshold_band: 'near',
    }

    expect(isRefinementComplete(hazard)).toBe(true)
  })

  it('requires HAV threshold band for HAV hazards', () => {
    const hazard = baseHazard('Hand Arm Vibration')
    expect(isRefinementComplete(hazard)).toBe(false)

    hazard.refinement = {
      exposure_credibility: 'medium',
      early_detection: 'available',
      non_routine_peak_exposure: 'no',
      hav_threshold_band: 'above',
    }

    expect(isRefinementComplete(hazard)).toBe(true)
  })
})
