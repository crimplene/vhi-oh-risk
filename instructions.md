Review the file background.md. Identify any gaps in the vite application. Do not implement, but report back on what needs to be added 

---

Maintain the assumption that this is a proof of concept

* There is no need for remote storage of data
* Local file storage is acceptable
* You may choose to use a local / in-code api/contract definition to decompose the code into useable chunks
* Step 6 - rules configuration is not implemented
* No separation of user roles

With this baseline, implement step 1. Ask for confirmation on business logic / flow 

---

Collecting workspace informationReviewed against background.md, the current Vite app has major functional gaps versus the spec.

### Key gaps to add

1. **Input model is incomplete**
   - Current inputs in `types.Modifier`, `types.RoleCategory`, and `types.HazardAssessment` do not capture required exposure fields from the spec (enclosure, engineering verification, monitoring data, PPE reliance, non-routine tasks, etc.).
   - Add structured exposure and work-pattern schemas in types.ts.

2. **No hazard refinement flow**
   - The app does not conditionally collect refinement data (e.g., dust type, biological containment level).
   - Wizard logic in `App.ProfileWizard` needs conditional refinement steps and prompts.

3. **Rule engine is too simplified**
   - Current logic in `assessment.scoreHazard`, `assessment.getFunctionalAssessmentLevel`, and `assessment.generateRecommendations` is basic and does not implement:
     - exposure credibility categories,
     - early detection mapping,
     - threshold logic (noise/HAV),
     - override rules,
     - specialist-review branching logic.

4. **Missing formal outcome model**
   - Spec requires structured output (`outcome_type`, baseline, periodic surveillance, intervals, early review, rationale).
   - Current `types.RoleProfile` lacks this full decision output object.

5. **No Level 2 functional assessment path**
   - `assessment.getFunctionalAssessmentLevel` returns only `1 | 3`; spec defines Level 1/2/3.
   - Add deterministic moderate-risk criteria for Level 2.

6. **Rules are hardcoded, not configurable**
   - Mappings and rules are embedded in assessment.ts.
   - Spec calls for modular externalized rules (JSON/YAML config) plus stateless engine functions.

7. **Hazard processing and governance constraints are not explicit**
   - Independent per-hazard decision traces, conservative unknown handling, and mandatory governance checks are not formally represented.
   - Add auditable rationale fields and rule-trace outputs in domain model/services.

8. **Clinical workflow lacks “resolve specialist review to final outcome” enforcement**
   - Review state changes in `useWorkbenchStore.updateReview` do not enforce final resolution flow after specialist review.
   - Add explicit lifecycle constraints and validation.

9. **No audit trail**
   - State is in-memory only (src/store/useWorkbenchStore.ts, src/data/mockData.ts).
   - Spec end state expects clear auditability of rules triggered and rationale history.

10. **UI flow gaps**
   - Current wizard in App.tsx does not implement conditional logic depth described in spec for category-specific prompts and exposure refinement branching.

## In scope summary

To align with instructions.md, the app needs a **full deterministic decision-engine layer**, **expanded structured inputs**, **conditional refinement UX**, **formal output schema**, **externalized rule config**, and **auditable review resolution flow**.


