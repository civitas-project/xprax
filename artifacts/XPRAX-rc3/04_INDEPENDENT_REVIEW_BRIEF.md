# Independent conceptual review - instructions and report template

Baseline: XPRAX 0.1.0-rc3 (candidate). This is an unexecuted review brief, not a review report. Reviewers must not have participated in designing or approving the baseline. If using an LLM as an adversarial aid, report its involvement, prompts/context, model and limitations; a fresh conversation with a model alone is not proof of independent scientific review. Prefer reviewers with complementary HCI, human factors, measurement/causal reasoning, and accessibility/ethics expertise. Disclose relevant conflicts and expertise. No reviewer is asked to endorse XPRAX.

## Procedure

1. Receive `01_SPECIFICATION.md`, `09_OPERATIONAL_CONTRACT.md`, `13_QUICK_START.md`, and this brief; do not read the internal remediation or facilitator key before independent first-pass findings. Record baseline version, date, expertise, materials used and review scope. Read the quick start, 20 definitions, scope and workflow.
2. Attempt to falsify core necessity, semantic boundaries, causal claims, and operational rules. Develop your own cases before reading the historical ledger. Assess alternatives, not just single-pair distinctions.
3. Open `02_DECISION_LEDGER.md` to trace agreed policies and `05_PAIRWISE_REVIEW_REGISTER.md` for all 190 unordered pairs. Record explicit verdict and rationale per pair; prioritize any weak or coupled cases, but do not certify unexamined pairs. Distinguish structural difference, plausible contrast, and insufficiency; pairwise independence does not establish non-reducibility.
4. Examine extensions and core promotion criteria, then stress-test the protocol using cases of differing complexity and risk, including outside the author's examples. Record unrepresentable phenomena, hidden assumptions, disagreements and unnecessary burden.
5. Submit the initial report before viewing `03_INTERNAL_REMEDIATION.md` and `10_CONTRAST_WITNESSES.md`. The maintainer then reconciles independent findings against the internal issue ledger. Reviewers reassess material changes and track unresolved objections. Never replace original report with a reconciled version.

## Required attack axes

| Axis | Challenge |
|---|---|
| Ontology | Are concepts well-defined and typed? Are any definitions circular? Does a core term conflate facets or conflate mechanism with outcome? Test pairwise counterexamples with held-comparable quantities and scope. |
| Minimality | Can fewer concepts, different hierarchy, or explicit contextual variables preserve all relevant explanatory distinctions and reduce burden? Provide rival ontology and same-case comparison. |
| Core vs extension | Is the rule for placement applied consistently? Challenge prevention vs tolerance, familiarity vs context, creativity vs goal-specific outcome, actual trust vs other states. Justify both promotion and demotion if proposed. |
| Scope and coverage | Find interaction-related phenomena that cannot be described or diagnosed without ad hoc additions. Try nonintentional episodes, embodied interaction, learning, entertainment, group work, nonusers and high-risk automation. |
| Causal reasoning | Attack causal edges, reverse direction, time loops, confounding, mediation, aggregation and reuse of patterns. Distinguish a proposed mechanism from supported cause. |
| Governance and trade-off | Challenge unknown constraints, competing obligations, cumulative degradation, unequal group harms, value conflict, uncertainty and irreversible decisions. |
| Operational simplicity | Attempt a small case with MVP only and a large case with justified escalation. Identify missing gates, duplicated documentation, ambiguous stop conditions and excessive effort. |
| Measurement | Find proxy/construct mismatch, incompatible scales, reference shifts, false precision, and outcome/metric substitution. Verify operational rubric is not mistaken for validated measurement. |
| Evolution | Challenge version changes and reusable patterns under counterexample; ensure historical conclusions remain reproducible. |

## Report template

Reviewer ID / expertise / conflicts:
Baseline version and checksum (if provided):
Date and materials read:
Scope and exclusions:

For each finding:

```text
Finding ID:
Severity: blocker / major / minor / observation
Affected IDs and exact claim:
Counterexample or reproduction steps:
Assumptions, reference, context:
Why current definition/protocol fails (not merely differs from preference):
Alternative explanation or architecture:
Proposed change (if any):
Evidence and limits:
Does this change an approved IDDE decision? yes / no / unclear
Disposition requested: resolve / clarify / test / retain as limitation
```

Severity guidance (candidate): blocker = contradiction, failure to represent a material scoped phenomenon, or unsafe/invalid decision rule that prevents intended use; major = substantial ambiguity or unsubstantiated claim materially affecting analysis; minor = limited clarification/documentation; observation = research issue or alternative without demonstrated defect. Record rationale, not only labels. Report coverage and unreviewed sections explicitly.

Overall verdict: accept bounded baseline / accept with revisions / major revision / reject scoped claim / unable to assess. This is review judgment, not empirical validation.

## Gate 02 disposition criteria (candidate)

- At least one genuinely uninvolved reviewer has submitted a scoped, documented review; complementary independent review is preferable. Reviewer number and breadth must be justified for actual claims. Lack of expertise in a required axis remains an explicit gap.
- Pairwise register assessed, with weak/coupled distinctions resolved or explicitly bounded; rival ontology considered; coverage/operational tests performed; no unresolved blocker or material contradiction within the claimed scope.
- Findings have dispositions and evidence, not only author agreement. Substantive changes require IDDE approval and affected-domain reaudit. Remaining limitations and dissent recorded.
- Freeze reviewed baseline and test instruments before measured pilot. Neither a reviewer's acceptance nor an internal desk pass proves empirical reliability, validity or superiority.
