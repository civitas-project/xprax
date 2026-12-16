# XPRAX: internal audit and alternative designs

RC1 historical remediation retained in RC3 for traceability. For the 162 additional comparison examples introduced in RC2 and current dispositions see `10_CONTRAST_WITNESSES.md` and `12_RELEASE_STATUS.md`. Status: performed by the co-authoring assistant, NOT independent review. All cases below are constructed thought experiments or synthetic desk checks. No human-participant or implementation experiment was run. Baseline stays at 20 concepts. The purpose is to expose underdetermination and make external review actionable, not to declare closure by counting tests.

## A. Corrected test method

A contrastive witness should state: target/actor/context/reference; what changes; what is held comparable; how that affects the concepts differently; whether an alternative composite explains the difference without loss. Co-occurrence, correlation, mere difference in labels, or different primary type is not by itself a sufficient witness. A counterexample can establish a conceptual distinction under assumptions, not independent measurement or minimality. Cases involving normative vs descriptive concepts compare the *judgment/rule* with the measured condition rather than treating the norm as a scalar causal node.

## B. Targeted contrast retests

All comparisons are hypothetical; held-fixed quantities are assumptions, not claims that a real intervention will isolate them. Core pair IDs refer to the specification. Extension/context comparisons are explicitly separate from the 190 core pairs.

| Test | Pair | Matched contrast / reason | Assessment and caveat |
|---|---|---|---|
| T01 | H1 / H2 | Same text clearly detected and read by two users; only one understands its technical implication. Reverse: same understanding of known command, one fails to detect its low-contrast presentation. | Recognition vs interpretation; modality and exposure held in scope. |
| T02 | H2 / H3 | Same comprehension/decision accuracy on a task; one reports anxiety, another calm. Same reported anxiety, but different correct interpretation of a status. | Affect has distinct target; reports not proof of process equivalence. |
| T03 | H2 / H4 | Same knowledge of procedure; one wants to start, other declines despite no access barrier. Same motivation to complete, different understanding. | Intent and opportunity remain separate. |
| T04 | H3 / H4 | Same unpleasant learning experience; one wants to continue for mastery, other stops wanting to continue. Same commitment, one enjoys and one dislikes the activity. | Do not infer motivation solely from persistence or affect. |
| T05 | H2 / H5 | Same intended selection and understanding; one accurately taps, another slips. Same motor performance on a prompted tap, but different interpretation of what the control does. | Physical execution vs interpretation. |
| T06 | H5 / A3 | Same motor limitation, alternative voice input enables sending message whereas touch-only prevents it; same access to goal via alternative channel, different touch precision. | Access relative to goal and available pathway, not user's motor capability alone. |
| T07 | H1 / I1 | Same detection success; one icon is familiar, another newly learned but equally detectable. Same familiar icon, low vs high visibility. | Detection distinct from experience. |
| T08 | H2 / I1 | Equally unfamiliar notations; one is understood using explanation, other is not. Same understanding after instruction, different prior familiarity. | Familiarity not successful comprehension. |
| T09 | I1 / I2 | Same familiar CPU chart useful to incident engineer, irrelevant to person seeking invoices. In same task, unfamiliar but accurate relevant chart vs familiar relevant chart. | Relevance relative to intent/context, not familiarity. |
| T10 | I1 / I3 | Both documents use equally familiar vocabulary; one has extra nested dependencies requiring additional reasoning. Equal structural demand at matched capability, different prior exposure to conventions. | Define complexity relative to user/goal; equal demand must be justified, not assumed by visual count. |
| T11 | I1 / S3 | Two familiar-looking controls behave differently from expectations after an update; familiar appearance preserved, prediction accuracy changes. Accurate prediction can also be obtained from new explicit instructions before familiarity develops. | Familiarity not reliability of mental model. |
| T12 | I2 / I3 | Equally relevant error summaries, one requires interpreting nested causal dependencies; other directly reports same necessary answer. Same information structure, different task makes relevance differ. | Context-conditioned relational properties. |
| T13 | I3 / H2 | Same target and user eventually answers correctly in both designs; one needs additional inference. Same information with matched demand assumptions, comprehension can differ due to temporary attention. | Demand != actual cognition/load; match context carefully. |
| T14 | I3 / N2 | High demand can be required by a genuinely complex task; same demand in a second case contains redundant steps. A simpler design removing necessary evidence violates simplicity as defined. | Norm concerns avoidable demand, not raw count. Necessity relative to goals/constraints. |
| T15 | A1 / A2 | Two teams finish the same relevant deliverable with equal time/resources/accuracy; one uses a novel solution, one routine. Equal novelty/relevance, different effort. | Distinct evaluative outcomes; definition of effectiveness must state whether novelty is itself a target. |
| T16 | A3 / A1 | Both interfaces allow successful completion with an assistive route; one takes much longer. Two equally fast completions for users with access, but one alternative excludes a subgroup. | Condition vs outcome; don't compare throughput among completers only. |
| T17 | S1 / S2 | Identical accurate confirmation at different latency; identical response time with informative vs ambiguous confirmation. | Content/communication vs time; matched actual latency does not establish matched perceived time. Check or explicitly bound the perceived facet. |
| T18 | S1 / S3 | Same accurate final confirmation, but pre-action expectations differ due to prior instructions. Same prior prediction, one UI communicates no result while another confirms. | Prior expectation vs communication; feedback can influence future predictability. |
| T19 | S3 / N1 | Same aligned interface across users; one new user cannot predict action, trained user can. User correctly anticipates an explicitly documented one-off inconsistency. | Implementation alignment vs user expectation; normative evaluation separate. |
| T20 | S4 / S1 | Same error message, one system restores prior state, other cannot. Same restore capability, one reports recovery, other silent. | Mechanism vs communication. |
| T21 | S4 / S5 | Same ability to cancel/redirect while running; only one restores lost edits after interruption. Same restore capability, different control during running. | Control and recovery may overlap in undo but not identical. |
| T22 | S5 / A3 | For a task scoped to submitting a document, both designs allow completion with equal access, one offers pause/cancel and one does not. Same offered controls, a keyboard user cannot operate one design. | Control capability vs access to it. If target is cancellation itself, accessibility changes too; scope explicitly matters. |
| T23 | S5 / S6 | Equal set of authorized controls; one validates dangerous input before commitment, other does not. Same validation, different pause/redirect options. | Prevention vs control; examine autonomy and unwanted friction. |
| T24 | S4 / S6 | Both have equally effective restore; one confirmation/validation avoids an anticipated erroneous commitment, other permits it. Same prevention policy, different backup/restore. | Distinction holds only with specific error event and reference. |
| T25 | N1 / N2 | Both interfaces use consistent labels/behavior; one repeats redundant steps. Removing a redundant step changes unnecessary demand without changing alignment. | Norms concern different properties, even if both guide same implementation. |
| T26 | N1 / N3 | Two equally consistent systems; one reveals reliability limits accurately, other induces unjustified confidence. A user can correctly distrust an inconsistent system. | Alignment vs calibration; consistency may contribute, not sufficient. |
| T27 | N2 / N3 | Both interfaces remove all avoidable steps relative to stated task; one discloses known accuracy limits, other overstates reliability. | Normative targets distinct; omitted disclosure may also violate simplicity's preserve-needs clause, so specify evaluation scope. |
| T28 | A2 / S3 | Same predictable editor and user skill assumption, one output novel/relevant and another routine; same output novelty under editor with predictable vs surprising controls. | Strengthens earlier mere co-occurrence example. |

28 targeted core pairs retested with explicit contrasts (not 28 proofs). T13, T14, T22, T27 especially require scrutiny because scope/necessity can couple definitions. Other 162 core pairs retain historical screening only; the generated pair register exposes every pair for independent review.

### Extension boundary retests

| Test | Distinction | Counterexample and result |
|---|---|---|
| X01 | Affect / satisfaction | Same frustration during learning, one learner satisfied because goal met, other dissatisfied because it did not. Experience and evaluation are not identical. |
| X02 | Motivation / engagement / intent | Same usage duration under deadline pressure and voluntary curiosity; actual motivation cannot be inferred from frequency. Same explicit intent, different willingness to act. |
| X03 | Trust / reliance / trustworthiness | Same observed reliance may follow mandatory workflow or trust; equal trust can correspond to different verified accuracy. Normative calibration != either variable. |
| X04 | Error Tolerance / S4 / S6 | Two search systems equally permit misspelled queries and equally allow retry; one returns usable results despite the typo, other zero results. Tolerance differs while prevention of typo and retry/recovery capability are held fixed. If target is failed search rather than typo, classification changes. |
| X05 | Controllability / perceived control / autonomy | Cancel control exists but user unaware; or control exists and known, yet choice is manipulated. Actual capability, experience and normative freedom differ. |
| X06 | Collective / individual productivity | Equal individual task throughput, but in one team incompatible outputs create integration failure. Need actor dependency and collective outcome; sum of individual productivity is insufficient. |

## C. AF-01: alternative ontology ablation

Test possible compression rather than assuming each distinct label belongs in the core. Each rival is a serious candidate, not a strawman. Loss concerns representation/diagnosis, not empirical performance.

| Rival architecture | Candidate compression | Potential explanatory loss / outcome |
|---|---|---|
| Unified Human Processing | Collapse perception, cognition, motor execution into a single general interaction processing construct. | Detection failure, semantic error, and execution slip need separate mechanisms; a single scalar loses intervention target. If typed facets retain all distinctions, this is alternative hierarchy, not semantic elimination. |
| Affective Engagement | Collapse Affect and Motivation into engagement or experiential quality. | Negative affect can coexist with strong motivation; frequency does not identify mechanism. A single construct loses direction; composite with separate facets is possible. |
| General usability outcome | Merge Accessibility, Productivity, Creativity into task success. | Exclusion, resource consumption, and novelty can vary separately. Aggregate could hide groups or remove goal-specific information. |
| System Robustness | Group S4 and S6 with tolerance under one parent. | A single score obscures event-specific prevention/recovery/tolerance. A typed parent with distinct capabilities could be simpler as a hierarchy; no evidence yet that flat core is optimal. |
| Interaction Control | Merge S5 with Accessibility or S4. | Access to intended task need not imply ability to redirect; undo need not imply live control. Loss depends on target definition; a nested capability model remains plausible. |
| Normative quality | Merge Consistency/Simplicity/Trust into generic good design. | Distinct obligations and judgments disappear unless restored as typed facets. |
| Remove Familiarity | Represent through experience context plus Cognition and Predictability. | Prior exposure may explain transfer without current comprehension or prediction accuracy. Explicit familiarity may reduce repeated modeling; need evidence whether core is necessary versus context variable. |
| Remove Creativity | Represent novelty as a goal-specific Productivity criterion. | Possible when novelty is explicit goal. Retaining A2 makes novelty/relevance explicit across tasks; minimum-core necessity remains underdetermined. |

**Residual finding AF-01a:** pairwise distinction is not a proof of non-reducibility. Rival hierarchical/faceted representations may retain explanatory distinctions with fewer top-level entities. Need compare representation economy and diagnostic usefulness.

**Residual finding AF-01b:** Error Tolerance and Error Prevention can both be defined across many interaction contexts. X04 shows that tolerance cannot simply be eliminated using recovery and prevention for a fixed error event. The approved core-vs-extension boundary is therefore a defensible design choice to investigate, not a demonstrated necessity. The same challenge applies to Actual Trust and Familiarity/Creativity core status. Require external reviewer to propose an alternative and compare on same case set. No promotion, deletion, or renaming is authorized by this audit.

## D. Operational adversarial dry-run

Eight constructed scenarios were walked through against the candidate MVP. These are logical desk checks, not observed usability or empirical protocol results. `Pass` here means the candidate rules provide a coherent response to the stated case, not that users or independent evaluators will apply them reliably.

| ID | Scenario | Required outcome under candidate rules | Internal desk result |
|---|---|---|---|
| D01 | Clearly observed simple perceptual obstacle, no material unknown | One short record, no unnecessary graph. Distinguish observation from hypothesis; set prospective test. | Pass (representation) |
| D02 | Backend storage succeeds, network/front-end unknown | Do not assert frontend root cause. Request discriminating trace; mark sufficient for targeted investigation only. | Pass |
| D03 | Mandatory accessible completion fails for one subgroup, mean score improves | Alternative infeasible, no score overrides; group impact retained; explore mitigation. | Pass |
| D04 | Mandatory constraint evidence missing | Feasibility undetermined, no direct production recommendation. Conditional test allowed only if test itself feasible. | Pass |
| D05 | Unwanted notification causes reported anxiety; no intent known | Episode and impact framing; Affect observed/reported, Motivation and causal mechanism uncertain; governance if material. | Pass |
| D06 | Collective editor shows high individual throughput, poor merge outcomes | Social module and actor dependencies; collective target separate; competing mechanisms. | Pass |
| D07 | Risky deployment fails, previous state not safe | Do not assume rollback valid; contain, reassess options and evidence; preserve original criteria/results. | Pass |
| D08 | Pattern reused despite contradictory local evidence | Preserve local counterevidence, do not force pattern; review applicability/version and reopen if material. | Pass |

Desk test coverage is 8 scenarios, not a statistical validation. Failure conditions remain: ambiguity in materiality and sufficiency judgments; evidence may be inadequate; assessor may misclassify a hard constraint; normative source may be disputed. Real assessments must log these disagreements rather than force consensus.

## E. Findings ledger / closure criteria

| Finding | Progress now | Status | To close |
|---|---|---|---|
| AF-01 | Eight competing compressions considered; X04 exposes core/extension asymmetry. | Open, better specified | Independent evaluation of minimality/need; resolve any core change through IDDE; do not require impossible universal proof. |
| AF-02 | 28 core pairs strengthened; six extension/context contrasts; 190-pair register prepared. | Partial | Review all material distinctions and weak pairs independently; revise examples/definitions or reopen substantive decisions. |
| AF-03 | Minimum contracts drafted for all five extensions. | Candidate spec ready | Review extension typing, boundaries, internal independence and applicability; revise where necessary. |
| AF-04 | Evidence rubric, MVP envelope, escalation, exit and deployment rules drafted; 8 desk cases. | Candidate spec ready | Test operational interpretation, calibrate thresholds per domain, revise and freeze pilot version. |
| AF-05 | Pilot design, evaluator cases and scoring key prepared. | Protocol prepared, not run | Recruit evaluators, freeze criteria, run independent pilot, analyze actual results, address failures. |
| Independent review | Brief and register prepared. | Pending execution | Reviewer(s) uninvolved in design return own findings; record dispositions and reassessment. |

No new IDDE decision was made. Operational candidates may be changed following review; version label is a draft. Reviewers should first read the specification and make their own critique before seeing this internal report or the case scoring key.
