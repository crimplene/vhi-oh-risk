import { describe, expect, it } from 'vitest'
import type { DecisionOutput } from '../types'
import { buildStandardOutputObject } from './output'

function baseOutput(): DecisionOutput {
  return {
    outcome_type: 'SURVEILLANCE_REQUIRED',
    functional_assessment_level: 1,
    baseline: ['Baseline respiratory-review', 'Baseline respiratory-review', 'Baseline FBC'],
    periodic_surveillance: [
      { type: 'respiratory-review', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 },
      { type: 'respiratory-review', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 },
      { type: 'FBC', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 },
    ],
    early_review: { recommended: true, months: 6, reason: 'Reason' },
    triggered_actions: ['A', 'A', 'B'],
    specialist_review_required: false,
    rationale: ['r1', 'r1', 'r2'],
    hazard_decisions: [],
  }
}

describe('buildStandardOutputObject', () => {
  it('dedupes output and removes banned automatic tests', () => {
    const output = buildStandardOutputObject(baseOutput())

    expect(output.output_version).toBe('v1')
    expect(output.baseline).toEqual(['Baseline respiratory-review'])
    expect(output.periodic_surveillance.map((item) => item.type)).toEqual(['respiratory-review'])
    expect(output.triggered_actions).toEqual(['A', 'B'])
    expect(output.rationale).toEqual(['r1', 'r2'])
  })

  it('normalizes outcome to surveillance required when surveillance exists', () => {
    const input = baseOutput()
    input.outcome_type = 'NO_SURVEILLANCE'

    const output = buildStandardOutputObject(input)
    expect(output.outcome_type).toBe('SURVEILLANCE_REQUIRED')
  })
})
