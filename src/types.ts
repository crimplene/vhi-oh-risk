export const roleOptions = [
  'Office/DSE',
  'Manufacturing/Production',
  'Maintenance/Engineering',
  'Laboratory Work',
  'Chemical Handling',
  'Cleaning/Wet Work',
  'Healthcare/Biological',
  'Outdoor/Environmental',
] as const

export const modifierOptions = [
  'Night Work',
  'Shift Work',
  'Driving/Mobile Plant',
  'Work At Height',
  'Confined Space',
  'Emergency Response',
  'Respirator Required',
  'PPE Required',
  'Heat Exposure',
  'Cold Exposure',
  'UV Exposure',
] as const

export type RoleCategory = (typeof roleOptions)[number]
export type Modifier = (typeof modifierOptions)[number]
export type ProfileStatus = 'Draft' | 'Submitted' | 'Approved' | 'Clarification requested' | 'Specialist review'
export type ReviewStatus = 'Not submitted' | 'Pending review' | 'Approved' | 'Clarification requested' | 'Specialist review'
export type ControlType =
  | 'Fully Enclosed'
  | 'Partially Enclosed'
  | 'Extraction'
  | 'Engineering Controls'
  | 'PPE Primary'
  | 'Open'
  | 'None'
  | 'Unknown'
export type ExposureFrequency =
  | 'Routine'
  | 'Most Shifts'
  | 'Regular'
  | 'Occasional'
  | 'Rare'
  | 'Unknown'
export type HazardCategory = 'Chemical' | 'Biological' | 'Physical' | 'Ergonomic' | 'Psychosocial' | 'General'

export interface ExposureInput {
  exposure_scenario: 'fully_enclosed' | 'mostly_enclosed' | 'open_with_controls' | 'high_airborne_or_direct' | 'unknown'
  routine_exposure: 'most_shifts' | 'regular_not_every_shift' | 'occasional' | 'rare' | 'unknown'
  enclosure: 'fully_enclosed' | 'partially_enclosed' | 'open' | 'unknown'
  engineering_controls: 'verified_effective' | 'present_unverified' | 'none' | 'unknown'
  monitoring_data: 'well_below_limits' | 'near_limits' | 'no_monitoring_data' | 'unknown'
  primary_control_reliance: 'engineering_controls' | 'mixed' | 'ppe_primary' | 'minimal_none' | 'unknown'
  non_routine_high_exposure_tasks: 'yes' | 'no' | 'unknown'
}

export interface WorkPatternInput {
  night_work: boolean
  shift_work: boolean
}

export interface ModifierFlagsInput {
  driving_mobile_plant: boolean
  work_at_height: boolean
  confined_space: boolean
  emergency_response: boolean
  respirator_required: boolean
  ppe_required: boolean
  heat_exposure: boolean
  cold_exposure: boolean
  uv_exposure: boolean
}

export interface InputLayerContract {
  task_categories: RoleCategory[]
  work_pattern: WorkPatternInput
  modifiers: ModifierFlagsInput
  safety_critical_flags: boolean
  exposure: ExposureInput
}

export interface HazardRefinement {
  exposure_credibility: 'high' | 'medium' | 'low' | 'unknown'
  early_detection: 'available' | 'limited' | 'none' | 'unknown'
  non_routine_peak_exposure: 'yes' | 'no' | 'unknown'
  dust_type?: 'respirable' | 'inhalable' | 'mixed' | 'unknown'
  bio_containment_level?: 'bsl1' | 'bsl2' | 'bsl3' | 'unknown'
  noise_threshold_band?: 'below' | 'near' | 'above' | 'unknown'
  hav_threshold_band?: 'below' | 'near' | 'above' | 'unknown'
}

export interface HazardAssessment {
  id: string
  name: string
  controlType: ControlType
  exposureFrequency: ExposureFrequency
  score: number
  generatedAutomatically: boolean
  category?: HazardCategory
  refinement?: HazardRefinement
  refinementComplete?: boolean
}

export interface RoleProfile {
  id: string
  name: string
  description: string
  roles: RoleCategory[]
  modifiers: Modifier[]
  hazards: HazardAssessment[]
  status: ProfileStatus
  reviewStatus: ReviewStatus
  riskScore: number
  functionalAssessmentLevel: 1 | 3
  recommendation: string[]
  specialistReviewRequired: boolean
  owner: string
  submittedAt?: string
  clinicalNotes?: string
  inputModel?: InputLayerContract
}
