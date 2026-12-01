import { describe, expect, it } from 'vitest'
import { generateHazards, getConditionalHazards, inferHazardCategory } from './assessment'

describe('hazard mapping defaults', () => {
  it('includes dermal and handling defaults for manufacturing', () => {
    const hazards = generateHazards(['Manufacturing/Production'])
    expect(hazards).toContain('Manual Handling')
    expect(hazards).toContain('Skin Contact')
  })

  it('includes dermal default for maintenance/engineering', () => {
    const hazards = generateHazards(['Maintenance/Engineering'])
    expect(hazards).toContain('Skin Contact')
  })
})

describe('hazard categorization', () => {
  it('classifies machinery as physical', () => {
    expect(inferHazardCategory('Machinery')).toBe('Physical')
  })

  it('classifies CMR and cytotoxic hazards as chemical', () => {
    expect(inferHazardCategory('CMR Substances')).toBe('Chemical')
    expect(inferHazardCategory('Cytotoxic Agents')).toBe('Chemical')
  })
})

describe('conditional hazard candidates', () => {
  it('returns conditional hazards for manufacturing without polluting defaults', () => {
    const defaults = generateHazards(['Manufacturing/Production'])
    const conditional = getConditionalHazards(['Manufacturing/Production'])

    expect(defaults).not.toContain('CMR Substances')
    expect(conditional).toContain('CMR Substances')
    expect(conditional).toContain('Respiratory Irritants')
  })
})
