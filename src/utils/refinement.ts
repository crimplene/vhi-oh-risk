import type {
  HazardAssessment,
  HazardCategory,
  HazardRefinement,
  InputLayerContract,
} from '../types'

export interface HazardDecisionInput {
  hazard_name: string
  category: HazardCategory
  base: {
    controlType: HazardAssessment['controlType']
    exposureFrequency: HazardAssessment['exposureFrequency']
  }
  refinement: HazardRefinement
  refinement_complete: boolean
}

export interface DecisionPreparationPayload {
  profile_id: string
  input: InputLayerContract
  hazards: HazardDecisionInput[]
  generated_at: string
}

export const defaultHazardRefinement: HazardRefinement = {
  exposure_credibility: 'unknown',
  early_detection: 'unknown',
  non_routine_peak_exposure: 'unknown',
}

export function buildDefaultRefinementForHazard(category: HazardCategory): HazardRefinement {
  const base: HazardRefinement = { ...defaultHazardRefinement }

  if (category === 'Chemical') base.dust_type = 'unknown'
  if (category === 'Biological') base.bio_containment_level = 'unknown'
  if (category === 'Physical') {
    base.noise_threshold_band = 'unknown'
    base.hav_threshold_band = 'unknown'
  }

  return base
}

function resolveHazardCategory(hazard: HazardAssessment): HazardCategory {
  return hazard.category ?? 'General'
}

export function isRefinementComplete(hazard: HazardAssessment): boolean {
  const r = hazard.refinement
  if (!r) return false

  const commonDone =
    r.exposure_credibility !== 'unknown' &&
    r.early_detection !== 'unknown' &&
    r.non_routine_peak_exposure !== 'unknown'

  if (!commonDone) return false

  const category = resolveHazardCategory(hazard)

  if (category === 'Chemical') return (r.dust_type ?? 'unknown') !== 'unknown'
  if (category === 'Biological') return (r.bio_containment_level ?? 'unknown') !== 'unknown'
  if (category === 'Physical') {
    return (r.noise_threshold_band ?? 'unknown') !== 'unknown' || (r.hav_threshold_band ?? 'unknown') !== 'unknown'
  }

  return true
}

export function normalizeHazardsForDecision(hazards: HazardAssessment[]): HazardDecisionInput[] {
  return hazards.map((hazard) => {
    const category = resolveHazardCategory(hazard)
    return {
      hazard_name: hazard.name,
      category,
      base: {
        controlType: hazard.controlType,
        exposureFrequency: hazard.exposureFrequency,
      },
      refinement: hazard.refinement ?? buildDefaultRefinementForHazard(category),
      refinement_complete: Boolean(hazard.refinementComplete),
    }
  })
}

export function buildDecisionPreparationPayload(
  profileId: string,
  input: InputLayerContract,
  hazards: HazardAssessment[],
): DecisionPreparationPayload {
  return {
    profile_id: profileId,
    input,
    hazards: normalizeHazardsForDecision(hazards),
    generated_at: new Date().toISOString(),
  }
}