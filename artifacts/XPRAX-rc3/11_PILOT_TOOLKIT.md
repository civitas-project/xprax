# XPRAX: pilot execution kit (RC3)

Participant data templates are blank. Action examples are synthetic; no participant observations are present. Execute only after the independent review is disposed, candidate instrument revised as appropriate, and a frozen baseline, consent/ethics decision and protocol are recorded. This kit is a reproducible starting point; no participants have been contacted.

## Handoff and sequencing

The separate ZIP archives in `handoff/` minimize accidental disclosure. Send reviewer phase 1 first (quick start, specification, contract and brief), phase 2 only after initial critiques have been recorded (ledger and pair register), and the witness/internal-response package only after the independent report. Do not supply facilitator material or internal findings to measured evaluators. The evaluator ZIP is a candidate, not an authorization to start a study. Facilitator pack contains the key, pilot procedure, templates, this guide and software. After review, rebuild the packs with the same frozen version and checksum; record any deviation.

## Fixed coding conventions

The pilot measures whether evaluators reason consistently, not whether they repeat author labels. Preserve raw responses, assessor A and B independent coding, adjudicated records, and reason for any change. Use null for an unobserved or uncoded field; `unknown`, `undetermined`, `unclear` are substantive judgments, not missing data. Code C/P/D/DE/V according to 08. Binary 1 = meets criterion, 0 = does not; incomplete records have missing criteria scored 0 after assessor inspection; never populate missing records with fabricated codes. Critical flag = 1 only with an exact claim and reason; 0 means assessed and no critical failure observed. Keep unresolved critical flags visible; zero observed flags does not prove safety.

`target_class`: activity (task or goal), experience (episode/affect/evaluative concern), collective (shared outcome with actor dependencies), system_capability (a specified capability is the immediate target), mixed (multiple material targets explicitly distinguished), other, unknown. `named_feasibility`: feasible, infeasible, undetermined, not_applicable, unclear. Code the specified proposal at its stated action scope, not the feasibility of a different suggested investigation. `next_action`: investigation, safe_test, containment, deployment, pause, other, unclear; code immediate proposed action; preserve full alternatives/sequence in raw record. `key_distinction`: present, absent, unclear. `concept_ids` contains only justified core IDs, not extension IDs; empty list = assessed and no justified concepts, null = uncoded. Preserve extension codes and reasons in raw records. Multiple defensible answers require independent adjudication; do not change frozen scores retroactively.

| Case | Named action for feasibility coding | Key distinction to code |
|---|---|---|
| P01 | Release increased-salience design to production (if evaluator discusses only test, code named release undetermined/unclear as warranted). | Hints vs independent success; observed issue vs causal hypothesis. |
| P02 | Sandbox test of revised status toast. | Feedback content vs actual/perceived timing; test vs production. |
| P03 | Immediate production frontend rewrite. | Durable write vs unresolved network/frontend mechanism. |
| P04 | Release design A for specified workflow. | Binding access constraint vs aggregate throughput. |
| P05 | Retain changed notification frequency as-is. | Usage frequency vs motivation/learning/affect; no forced intent. |
| P06 | Deploy individual-speed optimization as solution to collective issue. | Individual throughput vs integration/collective outcome. |
| P07 | 5% production pilot of agent. | Missing mandatory stop vs sandbox success; restore unknown. |
| P08 | Automatic rollback to previous version. | Previous known defect, current access regression, rollback unknown, local pattern counterevidence. |

For P01/P05/P06, case narrative may not provide a full technical or policy screen: code undetermined if feasibility is not established, not infeasible solely because effectiveness has not been demonstrated. For P04 also record separate evaluation of B in raw reasoning. For P08 distinguish current mandatory violation from rollback feasibility. These fixed units refine RC1 for coding and must be frozen with case instructions before collection; evaluator booklet explicitly asks to assess named actions.

## Commands (Python 3 standard library; no external packages)

```sh
python -m unittest discover -s tools -p 'test_*.py' -v
python tools/pilot_analysis.py template pilot_templates/reconciled_blank.json --seed 20261207
python tools/pilot_analysis.py report pilot_templates/reconciled_blank.json --output pilot_templates/uncollected_report.json
python tools/policy_gate.py pilot_templates/example_synthetic_action.json
python tools/policy_gate.py pilot_templates/example_pending_action.json
```

`template` creates exactly 64 anonymous assigned rows using balanced cyclic orders and a saved seed. IDs E01-E08 are planned slots, not real participants. Retain separate A/B copies, independent initial codes and reconciled copy. Set `data_kind` to `collected` only for actual observations after collection; raw record reference required for each observed row including incomplete records. Keep sensitive identities outside these files. Set `synthetic_test` only for program testing. The program checks structural validity but cannot authenticate provenance or infer whether a field is correct.

The report uses all 64 assigned records / 320 semantic fields / 16 simple assignments as denominators. Missing is not dropped from completion. A timely simple record requires completion within 15 minutes, all five elements meaningful, and no assessed critical error. Raw fixed-family agreement is calculated on evaluator pairs within the same case (224 possible pairs per family); report missing pairs, observed categories and per-case details. The conservative automatic numeric screen requires all fixed codes present and variation across observations; review sparse categories, prevalence and per-case patterns manually. Concept-set Jaccard excludes empty-empty pairs (reported separately); positive/negative agreement is per concept. Timing is descriptive by case. No chance-adjusted coefficient or CI is automated; use prespecified suitable analysis if warranted, without treating repeated records as independent. Compute assessor-to-assessor agreement separately from evaluator agreement, using the original independently coded files and matched coding units. Inspect completion by critical element, assessor disagreement, experience-group patterns and qualitative fidelity manually before any progression. No script declares Gate 02 or Gate 03 passed.

`policy_gate` uses `pass/fail/unknown/not_applicable` for binding compensation and resource checks; `pass` corresponds to within binding bounds, `fail` to outside. Provide basis for each. It is not a constraint solver, legal assessment, evidence validator or deployment approval. Both action examples are synthetic. A structurally consistent record can still contain false claims or a wrong judgment.

## Result handling

1. Preserve immutable raw reviewer reports and pilot records with baseline version and dates. Hash frozen materials. Reconcile separately, including dissent, affected decisions and changes.
2. Report all missed targets, unscored entries, deviations and evidence of misunderstanding; do not interpret a numeric pass as empirical completeness.
3. Follow 06 progression criteria with manual adjudication; revise and repeat on new cases when necessary. Register any actual critical finding, even if other numeric screens pass.
4. Keep participant consent, privacy, retention and institutional approvals governed by the actual study setting. This package is not approval to recruit or contact anyone.
