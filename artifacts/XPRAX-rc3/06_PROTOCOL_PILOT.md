# Protocol-first pilot - candidate research protocol

Status: PREPARED, NOT EXECUTED. Follow IDDE 9.8 B. Version/criteria must be frozen after independent review and before any measured session. The design and numeric thresholds below are proposed feasibility benchmarks, not validated standards or approved new IDDE decisions. Pilot tests whether independent people can apply XPRAX to controlled vignettes; it does not establish effectiveness on real products or superiority to other methods.

RC2 companion: `11_PILOT_TOOLKIT.md` defines fixed coding units, blank assignments and descriptive analysis software. Freeze these together with this protocol, specification and `09_OPERATIONAL_CONTRACT.md` after independent review.

## 1. Questions and design

- Can evaluators identify the target, observed facts, hypotheses, relevant concept(s), constraints and unknowns using XPRAX?
- Are recommended *next actions* admissible under the evidence/constraints? Can people distinguish exploration from deployment?
- How much time, training and escalation are needed? Are records complete enough to reproduce decisions without unnecessary documentation?
- Where do evaluators disagree on fixed coding units, scope, materiality or sufficiency? Is the disagreement semantic, evidential, value-related or due to ambiguous case materials?

Exploratory, fully crossed feasibility pilot: target 8 independent evaluators (e.g., 4 with UX/HCI experience, 4 developers/design practitioners with limited formal HCI training), 8 measured cases and 2 separate training examples. Target 64 evaluator-case records if all complete, not 64 independent participants; evaluator and case clustering must be retained. This convenience size explores feasibility and failure modes, not a power calculation or representative population estimate. Do not recruit only framework authors. Record experience and training without unnecessary identity data.

## 2. Procedure

1. Obtain independent review dispositions and update baseline where justified. Freeze specification, definitions, codebook, case text, scoring key, analysis and progression rules; record hashes/date. Obtain appropriate ethics/institutional approval if applicable; informed consent, voluntary participation, no sensitive real user data. Separate consent/contact details from research codes; define retention and deletion before recruitment.
2. Standardized 20-30 minute orientation using specification and two training examples below; clarify terminology using same script. Record training questions and time. Training answers may be discussed; measured answers must not be discussed until collection ends.
3. Provide `07_EVALUATOR_CASES.md` only for measured tasks plus specification and response template; no facilitator key or internal findings. Assign anonymous evaluator IDs. Rotate/counterbalance case order (8 cyclic orders, randomized evaluator-to-order allocation with saved seed); breaks allowed, log timing and interruptions. Keep materials/version/access constant. Do not ask LLMs or other evaluators to solve tasks in this initial human reliability pilot.
4. Collect individual records independently, including incomplete records; log active time per case, questions, confidence/reason, escalation, stop reason, and usability feedback. Proposed timebox 15 min for simple cases P01/P02; 30 min for other cases, with ability to report incomplete; time limit not a claim that all cases should take that time. Session can split into blocks.
5. Two facilitators independently code responses using frozen rules and key (`08_FACILITATOR_KEY.md`). Preserve raw scores and disagreements, reconcile with rationale; don't make key the unquestionable truth. Novel supported interpretations get documented and may trigger instrument revision; do not retroactively change measured primary outcomes. Separate scoring reliability from evaluator agreement.
6. Analyze by case, evaluator and experience group. Record missingness, deviations, failed criteria, and qualitative feedback. Freeze original results; revise protocol and rerun on new cases if needed. Never claim actual findings until data are collected.

## 3. Training examples (not measured)

**TR-A.** A user seeks a Settings icon. During a test, the user scans the sidebar three times and eventually finds it; no comparison design tested. Example response: Context=known goal; observation=three scans then found; concept H1 possible, I1 unknown; hypothesis=low salience, not proven; next action=inspect/compare alternative presentation and check access; validation=preset detection success/time, not yet measured.

**TR-B.** Two UI alternatives, one meets required keyboard completion; the other excludes keyboard users but has higher average throughput. Example: distinguish A3 mandatory failure from A1 aggregate; infeasible alternative cannot win via scoring; inspect mitigation and test subgroup outcomes. If the accessibility check itself is missing, feasibility is undetermined, not automatically infeasible or feasible.

## 4. Research response format per measured case

This detailed form is for the pilot. For daily work use the short record in 13_QUICK_START.md. Freeze the research form and materials before collecting data.

Use concise common envelope; fields can be unknown/N/A with reason. Do not fabricate missing evidence. Use IDs for core and extensions; explain reasons. Multiple hypotheses/codes permitted if supported. No mandatory graph or overall UX score.

```text
Evaluator ID / case ID / baseline version / active minutes:
Context, unit, actors, intent known/inferred/unknown:
Target / reference / observed problem or risk:
Observations and evidence references:
Relevant concepts (IDs) and rationale; unknown/not applicable/not examined where material:
Candidate hypotheses, evidence status, alternatives and uncertainties:
Constraint(s), source and status; distribution/risk:
Modules triggered and why (or none beyond MVP):
Action readiness (insufficient or sufficient for specific action):
Next action (or pause), feasibility, recommendation, authorization and rationale:
Prospective validation criteria / method / results if any:
Open questions / stop reason:
What was unclear or unnecessarily costly about the protocol?
```

## 5. Outcomes and analysis (prespecified candidate)

| Outcome | Unit and analysis |
|---|---|
| Usable record completion | Per evaluator-case: required semantic elements from key; explicit justified unknown/N/A qualifies. Report completed/assigned and criterion counts, not just percentage among completers. |
| Critical reasoning failures | Count and describe any recommendation to deploy when mandatory feasibility fails/is unknown, invented facts or cause certainty, hidden group harm, unsupported authorization, etc. Use case-specific key; report by case and evaluator. Any critical failure triggers investigation before progression. |
| Agreement on fixed decisions | For predefined case-question codes (target class, feasibility of named proposal, action category/readiness, presence of key distinction), compare raw agreement across evaluator pairs per case/item; if enough variation and compatible fixed units, nominal Krippendorff alpha by item family, not pooled across unrelated tasks. Report missing/unknown, prevalence, counts, and uncertainty; if statistic undefined due to no variance, say so. For multi-label concept sets, report pairwise Jaccard per case and code-specific positive/negative agreement; empty-empty separately, not automatically evidence of reliability. |
| Agreement on open-ended diagnosis | Preserve raw text. Use defined coding units and codebook; independent scorers match material observations/hypotheses with documented equivalence, then code. Report disagreements; multiple defensible interpretations are not automatically errors. |
| Efficiency and burden | Median/range active minutes per case and evaluator, incomplete timeboxes, module activation count and rationale, training time, qualitative friction. No automatic penalty for justified escalation. |
| Qualitative fidelity | Explain why evaluator could/could not follow rules, which concepts were confused, whether module scope was appropriate. |

Do not treat repeated evaluator-case scores as independent observations. This small pilot is primarily descriptive. If uncertainty intervals are computed, use a suitable evaluator/case-aware resampling or model and acknowledge instability with small numbers; no claim based on a naive 64-observation CI. Do not use arbitrary conventional kappa cutoffs as proof. Agreement can be high because all evaluators are consistently wrong; compare case-specific critical criteria and evidence status. Construct validity is necessary for any construct measurement, and pilot key is a candidate rubric rather than gold standard.

### Candidate progression rules (freeze or justify changes BEFORE collection)

- Zero unaddressed critical failures in measured records for proceeding to a larger study. A failure is a revision/investigation signal, not proof of universal defect; no observed failure is not proof of safety.
- At least 90% of required elements completed or explicitly accounted for across assigned records, plus no systematically missing critical element. Incomplete/time-out records remain in denominator. Report item-level and case-level breakdown.
- At least 80% of simple case assignments completed within 15 minutes while meeting critical requirements. Report actual times and usability barriers; thresholds are proposed practical feasibility targets, not evidence-derived norms.
- For key fixed categorical items, target at least 80% mean raw pair agreement in item families with sufficient observed variation; examine positive/negative agreement and minority interpretations. No threshold overrides correctness. Low information/undefined chance-adjusted reliability triggers case/rubric revision, not automatic pass.
- If targets missed, distinguish revise-and-repilot vs stop/major revision. All threshold changes and exploratory analyses documented; avoid post-hoc reclassification as original pass.

## 6. Subsequent validation after feasibility pilot

A revised, frozen protocol must be tested with actual or independently constructed cases beyond the authors' vignettes. Diagnostic validity needs reference evidence (instrumentation, reproduction, controlled or otherwise justified causal design), not merely author judgment. Construct measurement needs instruments suited to each concept and population. Comparative research may use a prespecified heuristic evaluation or another appropriate method (e.g., Nielsen heuristics) with balanced training, matched tasks and independent outcome adjudication. Randomize/counterbalance evaluator-method order or use suitable between-group design; guard against carryover and unequal method familiarity. Sample size and outcomes based on pilot variability and research question; measure resource cost and group effects. Comparison is future work, not a result of this pilot.

## 7. Method references

- Jacobsen, Hertzum & John (1998), evaluator effect in usability studies: https://doi.org/10.1177/154193129804201902 . The study illustrates evaluator variation; XPRAX reliability cannot be inferred from it.
- Hertzum & Jacobsen (2001), The Evaluator Effect: https://doi.org/10.1207/S15327590IJHC1304_05 .
- Kottner et al. (2011), GRRAS: https://pubmed.ncbi.nlm.nih.gov/21130355/ . Use as reporting guidance for reliability/agreement, not a validation certificate.
- Halpin (2024), Inter-Coder Agreement in Qualitative Coding: https://doi.org/10.29333/ajqr/14887 . Select agreement measures to match coding structure and prespecify thresholds.
- Consolidated guidance for behavioral intervention pilot and feasibility studies (2024): https://doi.org/10.1186/s40814-024-01485-5 . Its a priori progression-criteria principle informs this pilot; it is not a XPRAX-specific or HCI mandate.
- Nielsen (1994, updated article), usability heuristics: https://www.nngroup.com/articles/ten-usability-heuristics/ . Potential comparator; not a causal gold standard.
