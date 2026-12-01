import { beforeEach, describe, expect, it } from 'vitest'
import { demoProfiles } from '../data/mockData'
import type { DecisionOutput, RoleProfile } from '../types'
import { useWorkbenchStore } from './useWorkbenchStore'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function specialistDecisionOutput(): DecisionOutput {
  return {
    outcome_type: 'SPECIALIST_REVIEW_REQUIRED',
    functional_assessment_level: 1,
    baseline: ['Baseline occupational health questionnaire'],
    periodic_surveillance: [],
    early_review: { recommended: true, months: 6, reason: 'Uncertain exposure' },
    triggered_actions: ['CMR Substances: SPECIALIST_REVIEW_REQUIRED'],
    specialist_review_required: true,
    rationale: ['CMR Substances: Specialist review trigger met.'],
    hazard_decisions: [],
  }
}

describe('useWorkbenchStore Step 5 governance', () => {
  beforeEach(() => {
    if (typeof globalThis.localStorage?.clear === 'function') {
      globalThis.localStorage.clear()
    }
    useWorkbenchStore.setState({
      profiles: clone(demoProfiles),
      lastReviewError: undefined,
    })
  })

  it('blocks direct approval when specialist review is required', () => {
    const profile: RoleProfile = {
      ...clone(demoProfiles[0]),
      id: 'specialist-required-1',
      reviewStatus: 'Pending review',
      status: 'Submitted',
      decisionOutput: specialistDecisionOutput(),
      specialistReviewRequired: true,
      auditTrail: [],
    }

    useWorkbenchStore.setState((state) => ({
      profiles: [profile, ...state.profiles],
    }))

    const result = useWorkbenchStore.getState().updateReview(profile.id, 'Approved', 'Approve now')
    const updated = useWorkbenchStore.getState().profiles.find((item) => item.id === profile.id)

    expect(result.ok).toBe(false)
    expect(result.message).toMatch(/requires specialist review before approval/i)
    expect(updated?.reviewStatus).toBe('Pending review')
  })

  it('allows specialist review to be resolved to approved and records an audit event', () => {
    const result = useWorkbenchStore.getState().updateReview('demo-outdoor', 'Approved', 'Specialist input complete')
    const updated = useWorkbenchStore.getState().profiles.find((item) => item.id === 'demo-outdoor')

    expect(result.ok).toBe(true)
    expect(updated?.reviewStatus).toBe('Approved')
    expect(updated?.status).toBe('Approved')
    expect(updated?.auditTrail?.at(-1)?.eventType).toBe('REVIEW_STATUS_CHANGED')
    expect(updated?.auditTrail?.at(-1)?.fromReviewStatus).toBe('Specialist review')
    expect(updated?.auditTrail?.at(-1)?.toReviewStatus).toBe('Approved')
  })
})
