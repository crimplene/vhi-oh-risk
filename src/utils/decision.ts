import type {
  CredibleExposure,
  DecisionOutput,
  ExposureEffectiveness,
  HazardAssessment,
  HazardDecisionTrace,
  OutcomeType,
  SurveillanceItem,
} from '../types'
import { isHavHazardName, isNoiseHazardName } from './refinement'

function normalized(value: string): string {
  return value.trim().toLowerCase()
}

function isHazard(hazard: HazardAssessment, ...candidates: string[]): boolean {
  const key = normalized(hazard.name)
  return candidates.some((candidate) => key.includes(normalized(candidate)))
}

function getEffectiveness(score: number): ExposureEffectiveness {
  if (score <= -3) return 'highly_effective'
  if (score <= 0) return 'generally_effective'
  if (score <= 3) return 'limited_variable'
  return 'minimal_ineffective'
}

function getBaseCredibleExposure(score: number): CredibleExposure {
  if (score <= -3) return 'FALSE'
  if (score >= 1) return 'TRUE'
  return 'UNCERTAIN'
}

function getEarlyDetection(hazard: HazardAssessment): boolean {
  if (isHazard(hazard, 'cmr substances', 'cytotoxic agents', 'respiratory irritants')) return false
  if (isHazard(hazard, 'noise', 'hand arm vibration', 'respiratory sensitizers', 'fibrogenic dust', 'biological agents')) return true
  if (isHazard(hazard, 'skin contact', 'wet work', 'dermal irritants/sensitisers')) return true
  return true
}

function applyOverrides(hazard: HazardAssessment, current: CredibleExposure, rationale: string[]): CredibleExposure {
  let result = current
  const refinement = hazard.refinement

  if (!refinement) {
    rationale.push('No refinement provided: exposure treated conservatively as uncertain.')
    return 'UNCERTAIN'
  }

  if (refinement.exposure_credibility === 'high') {
    result = 'TRUE'
    rationale.push('Exposure credibility set to high.')
  } else if (refinement.exposure_credibility === 'low') {
    result = 'FALSE'
    rationale.push('Exposure credibility set to low.')
  }

  if (isHazard(hazard, 'respiratory sensitizers') && result !== 'FALSE') {
    result = 'TRUE'
    rationale.push('Respiratory sensitiser override: plausible exposure treated as credible.')
  }

  if (isHazard(hazard, 'skin contact', 'wet work', 'dermal irritants/sensitisers') && ['Routine', 'Most Shifts', 'Regular'].includes(hazard.exposureFrequency)) {
    result = 'TRUE'
    rationale.push('Dermal override: routine dermal exposure treated as credible.')
  }

  if (hazard.category === 'Biological' && refinement.bio_containment_level === 'bsl3') {
    result = 'TRUE'
    rationale.push('Biological containment BSL3 override: credible exposure true.')
  }

  const unknownCount = [
    hazard.controlType === 'Unknown',
    hazard.exposureFrequency === 'Unknown',
    refinement.exposure_credibility === 'unknown',
    refinement.early_detection === 'unknown',
    refinement.non_routine_peak_exposure === 'unknown',
  ].filter(Boolean).length

  if (unknownCount >= 3) {
    result = 'UNCERTAIN'
    rationale.push('Multiple unknown inputs escalate to uncertain exposure.')
  }

  if (isNoiseHazardName(hazard.name) && refinement.noise_threshold_band === 'below') {
    result = 'FALSE'
    rationale.push('Noise threshold below trigger: credible exposure false.')
  }

  if (isHavHazardName(hazard.name) && refinement.hav_threshold_band === 'below') {
    result = 'FALSE'
    rationale.push('HAV threshold below trigger: credible exposure false.')
  }

  return result
}

function hazardOutcome(
  hazard: HazardAssessment,
  credibleExposure: CredibleExposure,
  earlyDetection: boolean,
  rationale: string[],
): OutcomeType {
  const refinement = hazard.refinement

  if (
    credibleExposure === 'UNCERTAIN' ||
    (credibleExposure === 'TRUE' && !earlyDetection) ||
    isHazard(hazard, 'cmr substances', 'cytotoxic agents') ||
    (hazard.category === 'Biological' && refinement?.bio_containment_level === 'bsl3')
  ) {
    rationale.push('Specialist review trigger met.')
    return 'SPECIALIST_REVIEW_REQUIRED'
  }

  if (credibleExposure === 'FALSE') {
    rationale.push('Credible exposure false: no surveillance required.')
    return 'NO_SURVEILLANCE'
  }

  if (credibleExposure === 'TRUE' && earlyDetection) {
    rationale.push('Credible exposure true with early detection path: surveillance required.')
    return 'SURVEILLANCE_REQUIRED'
  }

  rationale.push('No surveillance criteria met.')
  return 'NO_SURVEILLANCE'
}

function surveillanceForHazard(hazard: HazardAssessment): SurveillanceItem | undefined {
  if (isHazard(hazard, 'noise')) return { type: 'audiometry', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 }
  if (isHazard(hazard, 'hand arm vibration')) return { type: 'hav-assessment', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 }
  if (isHazard(hazard, 'respiratory sensitizers', 'fibrogenic dust', 'respiratory irritants', 'chemical exposure', 'dust')) return { type: 'respiratory-review', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 }
  if (isHazard(hazard, 'skin contact', 'wet work', 'dermal irritants/sensitisers')) return { type: 'skin-surveillance', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 }
  if (isHazard(hazard, 'biological agents')) return { type: 'biological-health-review', default_interval_months: 12, early_review_months: 6, reversion_interval_months: 12 }
  return undefined
}

export function buildDecisionOutput(hazards: HazardAssessment[], functionalLevel: 1 | 3): DecisionOutput {
  const traces: HazardDecisionTrace[] = hazards.map((hazard) => {
    const rationale: string[] = []
    const effectiveness = getEffectiveness(hazard.score)
    let credibleExposure = getBaseCredibleExposure(hazard.score)
    rationale.push(`Control effectiveness: ${effectiveness}.`)

    credibleExposure = applyOverrides(hazard, credibleExposure, rationale)
    const earlyDetection = getEarlyDetection(hazard)
    const outcome = hazardOutcome(hazard, credibleExposure, earlyDetection, rationale)

    return {
      hazard_name: hazard.name,
      category: hazard.category ?? 'General',
      effectiveness,
      credible_exposure: credibleExposure,
      early_detection: earlyDetection,
      outcome,
      rationale,
    }
  })

  const specialistRequired = traces.some((trace) => trace.outcome === 'SPECIALIST_REVIEW_REQUIRED')
  const surveillanceRequired = traces.some((trace) => trace.outcome === 'SURVEILLANCE_REQUIRED')

  const outcomeType: OutcomeType = specialistRequired
    ? 'SPECIALIST_REVIEW_REQUIRED'
    : surveillanceRequired
      ? 'SURVEILLANCE_REQUIRED'
      : 'NO_SURVEILLANCE'

  const surveillanceMap = new Map<string, SurveillanceItem>()
  hazards.forEach((hazard) => {
    const item = surveillanceForHazard(hazard)
    if (item) surveillanceMap.set(item.type, item)
  })

  const periodicSurveillance = [...surveillanceMap.values()]
  const baseline = periodicSurveillance.length
    ? periodicSurveillance.map((item) => `Baseline ${item.type}`)
    : ['Baseline occupational health questionnaire']

  const earlyReviewRecommended = specialistRequired || traces.some((trace) => trace.effectiveness === 'minimal_ineffective')

  return {
    outcome_type: outcomeType,
    functional_assessment_level: functionalLevel,
    baseline,
    periodic_surveillance: periodicSurveillance,
    early_review: earlyReviewRecommended
      ? { recommended: true, months: 6, reason: 'Elevated uncertainty or ineffective controls.' }
      : { recommended: false },
    triggered_actions: traces.map((trace) => `${trace.hazard_name}: ${trace.outcome}`),
    specialist_review_required: specialistRequired,
    rationale: traces.flatMap((trace) => trace.rationale.map((item) => `${trace.hazard_name}: ${item}`)),
    hazard_decisions: traces,
  }
}
