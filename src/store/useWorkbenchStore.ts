import { create } from 'zustand'
import { demoProfiles } from '../data/mockData'
import type { ReviewAuditEvent, ReviewStatus, ReviewUpdateResult, RoleProfile } from '../types'

const storageKey = 'oh-workbench-profiles-v1'

function nowIso(): string {
  return new Date().toISOString()
}

function createAuditId(): string {
  return `audit-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`
}

function appendAudit(profile: RoleProfile, event: Omit<ReviewAuditEvent, 'id' | 'timestamp'>): RoleProfile {
  const entry: ReviewAuditEvent = {
    id: createAuditId(),
    timestamp: nowIso(),
    ...event,
  }
  return {
    ...profile,
    auditTrail: [...(profile.auditTrail ?? []), entry],
  }
}

function cloneProfiles(profiles: RoleProfile[]): RoleProfile[] {
  return JSON.parse(JSON.stringify(profiles)) as RoleProfile[]
}

function getStorage(): Pick<Storage, 'getItem' | 'setItem'> | undefined {
  if (typeof globalThis === 'undefined') return undefined
  const candidate = (globalThis as { localStorage?: unknown }).localStorage
  if (!candidate || typeof candidate !== 'object') return undefined

  const storage = candidate as {
    getItem?: unknown
    setItem?: unknown
  }

  if (typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') return undefined
  return storage as Pick<Storage, 'getItem' | 'setItem'>
}

function shouldHydrateFromSeed(profile: RoleProfile): boolean {
  return profile.id.startsWith('demo-')
}

function mergeSeededRefinement(parsedProfiles: RoleProfile[]): RoleProfile[] {
  const seedByProfileId = new Map(demoProfiles.map((profile) => [profile.id, profile]))

  return parsedProfiles.map((profile) => {
    if (!shouldHydrateFromSeed(profile)) return profile

    const seedProfile = seedByProfileId.get(profile.id)
    if (!seedProfile) return profile

    const mergedHazards = profile.hazards.map((hazard) => {
      const seedHazard = seedProfile.hazards.find((item) => item.name === hazard.name)
      if (!seedHazard) return hazard

      const commonUnknown =
        !hazard.refinement ||
        hazard.refinement.exposure_credibility === 'unknown' ||
        hazard.refinement.early_detection === 'unknown' ||
        hazard.refinement.non_routine_peak_exposure === 'unknown'

      return {
        ...hazard,
        category: hazard.category ?? seedHazard.category,
        refinement: commonUnknown ? seedHazard.refinement : hazard.refinement,
        refinementComplete: commonUnknown
          ? seedHazard.refinementComplete
          : hazard.refinementComplete,
      }
    })

    return {
      ...profile,
      hazards: mergedHazards,
    }
  })
}

function loadProfiles(): RoleProfile[] {
  const storage = getStorage()
  if (!storage) return cloneProfiles(demoProfiles)

  const raw = storage.getItem(storageKey)
  if (!raw) return cloneProfiles(demoProfiles)

  try {
    const parsed = JSON.parse(raw) as RoleProfile[]
    if (!Array.isArray(parsed)) return cloneProfiles(demoProfiles)

    const migrated = mergeSeededRefinement(parsed)
    storage.setItem(storageKey, JSON.stringify(migrated))
    return migrated
  } catch {
    return cloneProfiles(demoProfiles)
  }
}

function persistProfiles(profiles: RoleProfile[]): void {
  const storage = getStorage()
  if (!storage) return
  storage.setItem(storageKey, JSON.stringify(profiles))
}

function isValidReviewTransition(current: ReviewStatus, next: ReviewStatus): boolean {
  if (current === 'Pending review') return ['Approved', 'Clarification requested', 'Specialist review'].includes(next)
  if (current === 'Specialist review') return ['Approved', 'Clarification requested'].includes(next)
  return false
}

function statusFromReviewStatus(reviewStatus: ReviewStatus, existing: RoleProfile['status']): RoleProfile['status'] {
  if (reviewStatus === 'Approved') return 'Approved'
  if (reviewStatus === 'Clarification requested') return 'Clarification requested'
  if (reviewStatus === 'Specialist review') return 'Specialist review'
  return existing
}

interface WorkbenchState {
  profiles: RoleProfile[]
  lastReviewError?: string
  saveProfile: (profile: RoleProfile) => void
  updateReview: (id: string, reviewStatus: ReviewStatus, clinicalNotes?: string) => ReviewUpdateResult
  clearReviewError: () => void
}

export const useWorkbenchStore = create<WorkbenchState>((set) => ({
  profiles: loadProfiles(),
  lastReviewError: undefined,
  saveProfile: (profile) =>
    set((state) => {
      const existing = state.profiles.find((item) => item.id === profile.id)
      const merged: RoleProfile = existing
        ? {
            ...profile,
            auditTrail: profile.auditTrail ?? existing.auditTrail ?? [],
          }
        : {
            ...profile,
            auditTrail: profile.auditTrail ?? [],
          }

      let nextProfile = appendAudit(merged, {
        eventType: existing ? 'PROFILE_UPDATED' : 'PROFILE_CREATED',
      })

      if (profile.status === 'Submitted' && existing?.status !== 'Submitted') {
        nextProfile = appendAudit(nextProfile, {
          eventType: 'PROFILE_SUBMITTED',
          fromReviewStatus: existing?.reviewStatus,
          toReviewStatus: profile.reviewStatus,
        })
      }

      const profiles = existing
        ? state.profiles.map((item) => (item.id === profile.id ? nextProfile : item))
        : [nextProfile, ...state.profiles]

      persistProfiles(profiles)

      return {
        profiles,
      }
    }),
  updateReview: (id, reviewStatus, clinicalNotes) => {
    let result: ReviewUpdateResult = { ok: false, message: 'Profile not found.' }

    set((state) => {
      const profile = state.profiles.find((item) => item.id === id)
      if (!profile) {
        result = { ok: false, message: 'Profile not found.' }
        return { lastReviewError: result.message }
      }

      if (!isValidReviewTransition(profile.reviewStatus, reviewStatus)) {
        result = {
          ok: false,
          message:
            profile.reviewStatus === 'Specialist review'
              ? 'Specialist review must be resolved to Approved or Clarification requested.'
              : 'Only pending reviews can be actioned.',
        }
        return { lastReviewError: result.message }
      }

      if (
        reviewStatus === 'Approved' &&
        profile.decisionOutput?.specialist_review_required &&
        profile.reviewStatus !== 'Specialist review'
      ) {
        result = {
          ok: false,
          message: 'This profile requires specialist review before approval.',
        }
        return { lastReviewError: result.message }
      }

      const updatedProfile = appendAudit(
        {
          ...profile,
          reviewStatus,
          status: statusFromReviewStatus(reviewStatus, profile.status),
          clinicalNotes,
          specialistReviewRequired:
            reviewStatus === 'Specialist review' || profile.specialistReviewRequired,
        },
        {
          eventType: 'REVIEW_STATUS_CHANGED',
          fromReviewStatus: profile.reviewStatus,
          toReviewStatus: reviewStatus,
          note: clinicalNotes,
        },
      )

      const profiles = state.profiles.map((item) => (item.id === id ? updatedProfile : item))
      persistProfiles(profiles)
      result = { ok: true }
      return {
        profiles,
        lastReviewError: undefined,
      }
    })

    return result
  },
  clearReviewError: () => set({ lastReviewError: undefined }),
}))
