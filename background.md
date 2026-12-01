Technical Specification – Occupational Health Role Profile Builder (v1.1)

Purpose
To build a rule-based decision engine that:
•	Converts role-level inputs into:
o	baseline health requirements
o	health surveillance programmes
o	surveillance frequency (including early review logic)
o	specialist review triggers

The system is:
•	deterministic (rule-based, not probabilistic)
•	modular (hazard-driven)
•	configurable (rules stored outside core code where possible)

1. SYSTEM OVERVIEW
Core Flow

User Input → Role Profile → Hazard Mapping → Exposure Assessment → Decision Engine → Output Object


High-Level Components
1.	Input Layer
2.	Mapping Layer
3.	Exposure Engine
4.	Decision Engine
5.	Output Builder



2. INPUT MODEL

2.1 Required Input Fields
A. Core Role Definition
•	task_categories (array)
•	work_pattern (object)
•	modifiers (object)
•	safety_critical_flags (derived or explicit)

B. Exposure Inputs
{
  "exposure": {
    "exposure_scenario": "fully_enclosed | mostly_enclosed | open_with_controls | high_airborne_or_direct | unknown",
    "routine_exposure": "most_shifts | regular_not_every_shift | occasional | rare | unknown",
    "enclosure": "fully_enclosed | partially_enclosed | open | unknown",
    "engineering_controls": "verified_effective | present_unverified | none | unknown",
    "monitoring_data": "well_below_limits | near_limits | no_monitoring_data | unknown",
    "primary_control_reliance": "engineering_controls | mixed | ppe_primary | minimal_none | unknown",
    "non_routine_high_exposure_tasks": "yes | no | unknown"
  }
}


C. Hazard Refinements (Conditional)
{
  "hazard_refinements": {
    "dust_type": "sensitising | fibrogenic | non_fibrogenic | mixed_unknown",
    "biological_containment": "cl2 | cl3 | unknown"
  }
}



3. MAPPING LAYER

3.1 Task Category → Hazard Mapping

Each task_category maps to a predefined hazard set.

Example:
"maintenance_engineering": [
  "noise",
  "hav",
  "dust",
  "dermal_irritant_sensitiser"
]


3.2 Modifier → Action Mapping

Modifiers trigger predefined actions:
Modifier	Action
night_work	add_hazard: night_worker
driving_mobile_plant	set_safety_critical = true
non_routine_high_risk_tasks	exposure_score += 2
respirator_required	flag_respiratory_demand = true
confined_space	set_safety_critical = true


3.3 Hazard Refinement Trigger Logic
•	Only prompt refinement when:

o	hazard = dust OR biological_agents
o	AND relevant category selected
4. EXPOSURE ENGINE
4.1 Control Effectiveness Scoring
Each input contributes to a total score:
Variable	Values	Score
enclosure	fully_enclosed	-2
	partially_enclosed	-1
	open	+1
engineering_controls	verified	-2
	unverified	-1
	none	+1
monitoring	well_below_limits	-2
	near_limits	+1
	no_monitoring	0
	unknown	+1
PPE reliance	ppe_primary	+2
non-routine tasks	yes	+2
unknown fields	any unknown	+1

4.2 Conditional Monitoring Rule
IF monitoring = no_monitoring_data
AND monitoring_relevant_context = TRUE
→ score += 1

4.3 Score Interpretation
Score	Category
≤ -3	highly_effective
-2 to 0	generally_effective
+1 to +3	limited_variable
≥ +4	minimal_ineffective

4.4 Credible Exposure Determination
IF score ≤ -3 → FALSE
IF score ≥ +1 → TRUE
IF score -2 to 0 → CONTEXT_DEPENDENT

4.5 Override Rules

Condition	Result
respiratory sensitiser + plausible exposure	TRUE
dermal + routine exposure	TRUE
CL3 biological	TRUE
multiple unknown inputs	UNCERTAIN


4.6 Threshold Hazard Logic
For:

•	noise
•	HAV

IF threshold not met → credible_exposure = FALSE








5. DECISION ENGINE

5.1 Early Detection Mapping

Hazard	Early Detection
noise	TRUE
HAV	TRUE
respiratory sensitiser	TRUE
dermal	TRUE
biological	TRUE
fibrogenic dust	TRUE
CMR / cytotoxic	FALSE
respiratory irritant	FALSE

5.2 Outcome Logic
A. Surveillance Required
IF regulatory_trigger = TRUE
OR (credible_exposure = TRUE AND early_detection = TRUE)

B. No Surveillance
IF credible_exposure = FALSE
OR (credible_exposure = TRUE AND early_detection = FALSE AND no further action)

C. Specialist Review
IF credible_exposure = UNCERTAIN
OR (credible_exposure = TRUE AND early_detection = FALSE)
OR hazard IN (CMR, cytotoxic)
OR CL3 biological


6. OUTPUT MODEL
6.1 Standard Output Object
{
  "outcome_type": "NO_SURVEILLANCE | SURVEILLANCE_REQUIRED | SPECIALIST_REVIEW_REQUIRED",
  "functional_assessment_level": 1,
  "baseline": [],
  "periodic_surveillance": [],
  "early_review": {},
  "triggered_actions": [],
  "specialist_review_required": false,
  "rationale": []
}

6.2 Surveillance Structure
Each item:
{
  "type": "spirometry",
  "default_interval_months": 12,
  "early_review_months": 6,
  "reversion_interval_months": 12
}

🧍 
7. FUNCTIONAL ASSESSMENT ENGINE
Logic

IF safety-critical modifier present → Level 3
ELSE IF moderate-risk role → Level 2
ELSE → Level 1








8. GOVERNANCE RULES (MANDATORY)
Implement as hard constraints:

•	No automatic FBC / U&E / LFT
•	Exposure ≠ surveillance
•	Hazards processed independently
•	Unknown inputs → conservative or escalate
•	Specialist review must resolve to final outcome
•	Modifier effects must be deterministic


9. IMPLEMENTATION GUIDANCE

Recommended Architecture

•	Rules stored in:

o	YAML / JSON config

•	Engine:

o	stateless function-based service

•	Frontend:

o	guided form with conditional logic


Key Design Principles
•	No free text inputs
•	All inputs enumerated
•	All outputs structured
•	Easy to extend:

o	new hazard → config only
o	new modifier → config only


END STATE
A system that reliably produces:
•	Consistent OH recommendations
•	Minimal clinician variability
•	Clear audit trail

----

1. Office / DSE work
Default hazard set
•	Display screen equipment and prolonged sedentary work
•	Ergonomic and musculoskeletal demands
•	Visual demands
•	Work-related stress or psychosocial demands
How it should be handled
These are primarily functional and ergonomic considerations, rather than health-surveillance hazards.
The default output would usually be:
•	baseline health questionnaire;
•	Level 1 functional assessment; and
•	no routine health surveillance.
Additional hazards should only be added where the role includes other activities, such as driving, lone working, manual handling or night work.

2. Manufacturing / production
Default hazard set
•	Noise
•	Repetitive or physically demanding work
•	Machinery-related safety risks
•	Manual handling
•	Dermal exposure
•	Chemical exposure
•	Dust or airborne contaminants
Conditional prompts
Depending on the process, the tool should prompt the user to consider:
•	hand–arm vibration;
•	respiratory sensitisers;
•	respiratory irritants;
•	dermal irritants or sensitisers;
•	fibrogenic or sensitising dust;
•	CMR substances;
•	heat exposure; and
•	biological agents.
How it should be handled
The category should not assume that all these exposures are present. It should prompt the user to confirm which production processes apply.
For example:
•	an electronics assembly operator may have noise and ergonomic demands but no meaningful dust exposure;
•	a powder-processing operator may have dust and respiratory-sensitiser exposure;
•	a chemical-production operator may require chemical refinement.

3. Maintenance / engineering
Default hazard set
•	Noise
•	Hand–arm vibration
•	Manual handling and physical demands
•	Machinery and equipment risks
•	Chemical exposure
•	Dermal exposure
•	Dust, fumes or airborne contaminants
Conditional prompts
•	Non-routine high-exposure tasks
•	Maintenance or breakdown exposure
•	Confined-space work
•	Work at height
•	Driving or mobile plant
•	Respirator use
•	Electrical or high-energy systems
•	Welding fumes
•	Fibrogenic dust
•	Biological exposure in utilities or wastewater settings
How it should be handled
This category should place particular emphasis on variable and non-routine exposure.
Routine production may be enclosed and well controlled, while maintenance tasks may involve:
•	opening systems;
•	cleaning equipment;
•	replacing filters;
•	disturbing residues;
•	entering confined spaces; or
•	responding to leaks and breakdowns.
The tool should therefore prompt specifically for foreseeable non-routine tasks.

4. Laboratory work
Default hazard set
•	Chemical exposure
•	Dermal exposure
•	Biological agents
•	Sharps or inoculation risk
•	Ergonomic and repetitive task demands
Conditional prompts
•	Respiratory sensitiser
•	Respiratory irritant
•	CMR substance
•	Cytotoxic or antineoplastic agent
•	Dust or powder exposure
•	Ionising radiation
•	Non-ionising radiation or lasers
•	Cryogenic materials
•	Containment level for biological-agent work
•	Respirator use
How it should be handled
Laboratory work should trigger refinement questions, rather than a fixed surveillance programme.
For chemical work, the user should refine by health effect:
•	respiratory sensitiser;
•	respiratory irritant;
•	dermal irritant or sensitiser;
•	CMR;
•	cytotoxic; or
•	systemic toxicity requiring specialist review.
For biological work, the tool should ask whether the work occurs in a containment laboratory. If so, it should request the containment level.

5. Chemical handling — open use
Default hazard set
•	Dermal irritant or sensitiser
•	Respiratory irritant
•	Respiratory sensitiser
•	Potential systemic chemical exposure
•	Splash or acute exposure risk
Conditional prompts
•	CMR substance
•	Cytotoxic or antineoplastic agent
•	Volatile solvents
•	Dust or powder exposure
•	Respirator use
•	Biological monitoring consideration
•	Significant eye exposure risk
•	Non-routine spill or breakdown exposure
How it should be handled
This category should automatically prompt for:
•	route of exposure;
•	open versus partially enclosed handling;
•	frequency of handling;
•	engineering controls;
•	reliance on PPE;
•	exposure monitoring; and
•	higher-exposure non-routine tasks.
The category itself should not trigger surveillance. Surveillance depends on the specific health-effect group, credible exposure and usefulness of early detection.

6. Cleaning / wet work
Default hazard set
•	Wet work
•	Dermal irritant exposure
•	Dermal sensitiser exposure
•	Cleaning chemical exposure
•	Prolonged glove use
Conditional prompts
•	Respiratory irritants
•	Respiratory sensitisers
•	Biological agents
•	Sharps or waste exposure
•	Manual handling
•	Non-routine high-exposure cleaning
•	Confined-space cleaning
•	Aerosol-generating cleaning methods
How it should be handled
The principal default pathway is skin exposure.
The tool should ask about:
•	frequency of hand washing;
•	duration of glove use;
•	direct contact with detergents or disinfectants;
•	immersion of hands in water;
•	use of sprays or aerosols; and
•	contact with biological contamination.
Routine cleaning should not automatically trigger respiratory surveillance unless a respiratory sensitiser or credible inhalation exposure is identified.

7. Healthcare / biological exposure
Default hazard set
•	Biological agents
•	Blood and body fluid exposure
•	Sharps or inoculation risk
•	Dermal exposure from hand hygiene and glove use
•	Manual handling or patient-handling demands
Conditional prompts
•	Respiratory infectious exposure
•	Aerosol-generating procedures
•	Cytotoxic or antineoplastic agents
•	Anaesthetic gases
•	Latex or other respiratory sensitisers
•	Ionising radiation
•	Violence or high psychosocial demand
•	Night work
•	Safety-critical clinical duties
How it should be handled
Biological exposure should be refined by type of contact, rather than containment level, unless the role also involves laboratory work.
Relevant routes may include:
•	airborne or respiratory;
•	blood and body fluid;
•	direct contact;
•	faecal–oral; and
•	zoonotic exposure.
The output may include vaccination review, baseline testing or exposure-response protocols, but should remain agent- and risk-specific.

8. Outdoor / environmental work
Default hazard set
•	Heat exposure
•	Cold exposure
•	UV exposure
•	Weather-related environmental exposure
•	Physical and manual work demands
•	Uneven terrain or slip-and-fall risk
Conditional prompts
•	Biological or zoonotic exposure
•	Insect or tick exposure
•	Noise
•	Hand–arm vibration
•	Dust
•	Fibrogenic dust
•	Dermal exposure
•	Driving or mobile plant
•	Lone working
•	Work at height
•	Confined-space work
How it should be handled
Outdoor work should primarily trigger environmental and functional prompts, rather than automatic health surveillance.
The user should then add the relevant task-specific hazards. For example:
•	construction work may add silica, noise and HAV;
•	agricultural work may add sensitising dust, zoonoses and machinery;
•	utilities work may add confined space, biological exposure and driving.

Recommended category-to-hazard summary
Core task category	Default hazard prompts
Office / DSE	DSE, ergonomics, visual demands, psychosocial demands
Manufacturing / production	Noise, physical demands, machinery, dermal exposure, chemicals, dust
Maintenance / engineering	Noise, HAV, manual handling, machinery, chemicals, dust/fumes, non-routine exposure
Laboratory work	Chemicals, dermal exposure, biological agents, sharps, repetitive tasks
Chemical handling — open use	Dermal, respiratory irritant, respiratory sensitiser, systemic exposure, splash risk
Cleaning / wet work	Wet work, dermal irritants/sensitisers, cleaning agents, glove use
Healthcare / biological	Biological agents, blood/body fluids, sharps, wet work, patient handling
Outdoor / environmental	Heat, cold, UV, weather, physical demands, environmental biological exposure

