import type { DecisionOutput, OutcomeType, StandardOutputObject, SurveillanceItem } from '../types'

const bannedAutoItems = ['fbc', 'u&e', 'lft']

function includesBannedTerm(value: string): boolean {
  const key = value.trim().toLowerCase()
  return bannedAutoItems.some((term) => key.includes(term))
}

function dedupeStrings(values: string[]): string[] {
  return [...new Set(values.map((item) => item.trim()).filter(Boolean))]
}

function sanitizeSurveillance(items: SurveillanceItem[]): SurveillanceItem[] {
  const kept = items.filter((item) => !includesBannedTerm(item.type))
  const byType = new Map<string, SurveillanceItem>()
  kept.forEach((item) => {
    if (!byType.has(item.type)) byType.set(item.type, item)
  })
  return [...byType.values()]
}

function normalizeOutcome(output: DecisionOutput): OutcomeType {
  if (output.specialist_review_required) return 'SPECIALIST_REVIEW_REQUIRED'
  if (output.periodic_surveillance.length > 0) return 'SURVEILLANCE_REQUIRED'
  return output.outcome_type === 'SPECIALIST_REVIEW_REQUIRED' ? 'NO_SURVEILLANCE' : output.outcome_type
}

export function buildStandardOutputObject(output: DecisionOutput): StandardOutputObject {
  const periodic = sanitizeSurveillance(output.periodic_surveillance)
  const baseline = dedupeStrings(output.baseline).filter((item) => !includesBannedTerm(item))
  const rationale = dedupeStrings(output.rationale)
  const triggeredActions = dedupeStrings(output.triggered_actions)

  const normalized: DecisionOutput = {
    ...output,
    periodic_surveillance: periodic,
    baseline,
    rationale,
    triggered_actions: triggeredActions,
    outcome_type: normalizeOutcome({ ...output, periodic_surveillance: periodic }),
  }

  return {
    ...normalized,
    generated_at: new Date().toISOString(),
    output_version: 'v1',
  }
}
