# XPRAX — Agent Implementation Protocol

Version: 0.3-draft (Bun-first, runtime-independent) | Scope: M0–M8, one web vertical slice | Status: implementation instructions, not implementation evidence

## 1. Mission and authority

Act as a software engineering agent implementing the first reference vertical slice of XPRAX (Experience into Practice). Preserve XPRAX 0.1.0-rc3 as the conceptual baseline. Implement a modal Dialog and a confirmation pattern from specification through tokens, headless behavior, styled component, analyzer, and agent-facing context retrieval. Do not implement a full component library yet.

The user approved 77 decisions across ten development IDDE domains. The engineering blueprint and this protocol operationalize those decisions; technical defaults here are proposals, except for the explicitly approved Bun-first, runtime-independent implementation policy. They are not additional ratified IDDE decisions. Prefer the simplest compliant design. Do not reinterpret approved decisions to make tests easier.

### Source verification (mandatory)

1. Inspect the existing repository, working tree, project instructions, baseline files, tests, dependency policies and license notices. Preserve existing user changes. If no repository exists, initialize only the minimum workspace needed for M0.
2. Identify the actual RC3 source and record its version, paths, and content fingerprints in a concise source manifest. Locate `01_SPECIFICATION.md`, `02_DECISION_LEDGER.md`, `09_OPERATIONAL_CONTRACT.md`, `12_RELEASE_STATUS.md`, and `13_QUICK_START.md` where available. Verify the version inside each file rather than trusting its filename.
3. The currently verified `XPRAX_Framework_RC3.docx` is a five-page practical guide. It describes 20 unique concepts, 117 historical decisions, and 190 candidate distinction examples; it explicitly reports no independent review or empirical validation. The complete RC3 Markdown corpus has not been verified during preparation of this protocol. A separately discovered `01_SPECIFICATION.md` identifies itself as RC1 and MUST NOT be substituted for RC3.
4. If RC3 source is unavailable, mark the provenance gap. Proceed with independent scaffolding and clearly provisional Dialog-specific work using the verified guide; do not claim full RC3 conformance or mark the RC3 registry qualified. Stop only work that depends on missing source semantics. Never invent missing decisions, definitions or empirical results.
5. Apply source precedence: user-approved decisions and actual RC3 source for their respective scopes; existing mandatory project constraints; pinned external specifications; then this proposed implementation blueprint. Surface material conflicts instead of silently changing a source. Preserve original licenses and attribution. Apache-2.0 for newly authored software and CC BY 4.0 for newly authored specifications/documentation are the approved target, subject to existing third-party rights.

## 2. Ratified development constraints

| IDDE domain | Binding direction |
|---|---|
| 01 Identity (5) | Full ecosystem, optional reference theme, independent specification, modular contracts, strict minimums and contextual flexibility. |
| 02 Standard (6) | RC3 concepts guide requirements; required/recommended/optional levels; contextual priorities constrained by obligations; deterministic and empirical validation; trace significant decisions; adopt relevant external standards. |
| 03 Visual (7) | Primitive → semantic → component tokens, DTCG source, validated dynamic themes, proportional scales, contextual responsive design, extensible primitives, semantic consistency. |
| 04 Interaction (8) | Framework-independent core/adapters, controlled/uncontrolled state, complexity-proportional behavior models, built-in accessibility, composable primitives, modality-independent actions, styling independence, suitable sync/async handling and recovery. |
| 05 Component (8) | Primitives → components → patterns → experiences; extensible variants; package/source distribution; contextual adaptation; selective dependencies; external compatibility; risk-based qualification; incremental scope. |
| 06 Experience (8) | Composable tasks; goals, context, information, behavior, success criteria; contextual information/navigation; risk-aware automation; recovery; problem-based catalog; multidimensional outcomes. |
| 07 Analyzer (9) | Design/code/runtime/experience inputs; deterministic, contextual and empirical methods; evidence-bound diagnosis; impact-based priority; safe authorized fixes; multidimensional profile; extensibility; lifecycle analysis; reproducible verification. |
| 08 Agent (9) | Design/implement/evaluate/optimize; structured knowledge; model-neutral adapters; risk-bound autonomy; relevant context resolution; core API/adapters; risk-based validation; efficiency; bounded iteration. |
| 09 Engineering (9) | Language per subsystem; modular monorepo; reuse proven primitives; DOM-first web reference; CSR/SSR compatibility; measured budgets; risk-based tests; vertical slices; generated references with rationale. |
| 10 Governance (8) | Independent versions and compatibility; evidence-led RFCs; within-major compatibility and migrations; documented exceptions; approved licensing; evidence-led maturity; qualified contributions; evidence-led evolution. |

Total: 77 new development decisions. Do not combine these with the 117 historical RC3 entries into a single unverified ledger. Preserve the original decision texts if available.

## 3. Architecture and scope

```text
RC3 source (read-only) -> specification (rules + validation definitions)
                              |                     |
                         token resolver      headless logic + DOM adapter
                              |                     |
                              +---- styled Dialog --+
                                         |
                                  confirmation pattern
                                         |
                        analyzer + scoped context CLI
                                         |
                                 evidence + qualification
```

Use dependency direction toward contracts and lower layers. The headless module must not import CSS, component themes, analyzer, CLI or framework-specific code. The token module must not import interaction logic. The analyzer observes artifacts and runtime facts through explicit input; it must not be a mandatory runtime dependency of a UI component. The pattern owns task-specific submission policy, not the Dialog primitive. Avoid circular imports, duplicate state, premature generic plugin systems, and unnecessary wrappers.

### Initial stack (Bun-first, runtime-independent)

- TypeScript (strict), HTML, CSS custom properties, and Bun as the default JavaScript development runtime, package manager, workspace tool, test runner, and bundler when bundling is necessary. Pin a Bun version compatible with the target machine. The ordinary development workflow must not require a separate Node.js installation or a second package manager.
- JSON Schema for XPRAX records; DTCG JSON for design tokens; Markdown for human-readable guidance.
- `bun test` for pure logic, `tsc --noEmit` via `bun run` for type checking, Playwright for browser integration, and axe-core for automated accessibility checks plus manual checks. Qualify browser tooling under Bun during M0. Prefer a compatible tool or version if an incompatibility appears; a narrowly scoped alternative runtime is permitted only when evidence justifies it, with a documented decision and no change to the default Bun workflow.
- Select compatible dependency versions after inspecting the environment; pin versions and commit `bun.lock`. Use `bun install --frozen-lockfile` for reproducible CI installs. Reuse qualified libraries where appropriate. Do not add dependencies merely to fill a stack checklist.
- TypeScript is the reference implementation for this web slice, not the ecosystem-wide mandated language. Keep public contracts and shared implementation logic independent of Bun-specific APIs.

### Runtime portability policy

- Bun-first concerns development tooling; it does not impose Bun on consumers of XPRAX libraries. Prefer standard ECMAScript modules and portable APIs for shared logic. Do not import `bun`, use `Bun.*`, depend on `bun:` modules, or require Bun globals in shared or public library code. This restriction does not apply to Bun-based development scripts and tests.
- Keep host-specific I/O, process handling, file access, and CLI entry points in thin adapters or tooling boundaries. Keep browser DOM access within browser-facing adapters and avoid accessing browser globals when importing shared modules. Portability is scoped to each module: DOM components require a browser DOM; shared logic must not depend on that environment.
- Publish standard JavaScript ESM and type declarations with explicit package exports where distribution is in scope. Do not require consumers to transpile Bun-specific source or install Bun. Avoid runtime-specific dependencies in portable modules; qualify transitive dependencies for the declared targets.
- Bun remains the primary install, build, and test workflow. Additional runtimes (such as Node.js) may be used for isolated compatibility checks or justified tool-specific adapters; they are not a parallel mandatory development stack. No second package manager or lockfile is introduced by default.
- Record a per-package support matrix that distinguishes intended compatibility, verified compatibility, and untested targets. Verify built portable modules in Bun and at least one independent appropriate host before claiming cross-runtime support: a real browser for browser-facing packages, and an independently available server-side runtime for packages claiming server-runtime portability. If an alternate host is unavailable, record the claim as unverified; never equate standards-oriented code with demonstrated compatibility.

### Suggested layout (adapt to existing repository)

```text
xprax/
  specification/     # concepts, rules, schemas, source manifest
  packages/          # create actual modules only when needed
    tokens/
    headless/
    components/
    patterns/
    analyzer/
    agent/
  examples/dialog/
  tests/             # shared integration/negative fixtures when needed
  evidence/          # reproducible qualification records, no secrets
  docs/              # public contracts, quickstart, decisions, limitations
```

Do not create empty placeholder packages, a redundant build system, or a workspace-wide runtime abstraction. Isolate host-specific operations only where a concrete boundary requires it. Defer Rust core, additional UI frameworks, Figma/MCP integration, general plugin runtime, full DTCG feature coverage, automatic AI fixes, and full pattern catalog unless the current slice demonstrates a concrete necessity. A deferred capability is not a waived requirement for its eventual release.

## 4. Minimal shared contracts

Use versioned, validated structured records. Prefer simple files and typed functions to generic contract engines. Rules and evidence must be separate; run results must never modify normative requirements.

| Contract | Minimum fields |
|---|---|
| Requirement | id, version, source references, concept IDs, applicability, level, observable assertion, validation method, exception policy |
| Implementation | public API, state owner, events, effects, supported input and runtime, integration points |
| Validation | requirement ID, scenario, preconditions, assertion, pass threshold, regression conditions |
| Evidence | requirement ID, artifact/build identity, scenario/test ID, environment, observed result, status, provenance, limitations |
| Decision/diagnosis | context, observation, suspected cause and alternatives, evidence, proposed action, obligations, feasibility, evidence readiness, actual authorization, evaluation criteria |

Use explicit validation statuses: `pass`, `fail`, `not-tested`, `not-applicable`, `blocked`. A claim may additionally be a hypothesis, observed result or normative statement. An exception requires rationale, scope, relevant obligations and review conditions. Never treat an exception as a passed test. Mandatory legal, safety and accessibility obligations cannot be bypassed via scores or overrides. Do not use a universal UX quality score.

### Example requirement (provisional implementation rule)

```json
{
  "id": "DIALOG-001",
  "version": "0.1.0",
  "concepts": ["A3", "S5"],
  "level": "required",
  "appliesTo": "active web modal with keyboard navigation",
  "assertion": "The modal contains its sequential keyboard focus and provides a close action.",
  "validation": ["DIALOG-E2E-001"],
  "sources": ["XPRAX 0.1.0-rc3 practical guide", "WAI-ARIA APG: Dialog (Modal) Pattern"]
}
```

The mapping to A3 (Accessibility) and S5 (Controllability) is a design rationale, not proof of causal UX improvement. Evidence starts as `not-tested` until a real test is executed.

## 5. Milestones

Execute in order. Complete a milestone only when its applicable acceptance criteria are demonstrated. Record blockers separately. Read relevant files once per bounded task, run focused tests during development, then run the affected quality gates. Do not repeatedly audit unchanged artifacts.

### M0 — Environment and baseline

Deliver: baseline manifest, minimal workspace, reproducible install/build/check commands, short decision record for technical defaults.

Acceptance: existing baseline tests are recorded; dependency lockfile is reproducible; original RC3 material is not modified; project can run its initial checks; no empty packages. Verify repository license boundaries, Bun compatibility with the target CPU, and actual execution of install, type checking, unit tests, and browser test tooling under Bun. Record the intended runtime support matrix and a minimal built-artifact import smoke test for the supported host environments as modules become available. For incompatible tooling, first investigate Bun-compatible alternatives; document any narrowly scoped fallback, rationale, and compatibility implications. Do not silently introduce a second mandatory JavaScript toolchain. If no acceptable path exists, report a blocker. If baseline is absent, record the limitation rather than asserting conformity.

### M1 — Concept registry and rules

Deliver: import/reference the verified RC3 concept registry without semantic changes; machine-validated rule and evidence schemas; Dialog-specific requirement registry. Preserve the 20 concept IDs (H1–H5, I1–I3, A1–A3, S1–S6, N1–N3; A3 is one concept with two roles). Do not infer missing canonical definitions from labels. Separate concept identity from causal hypothesis and derived engineering rule.

Acceptance: valid records accepted; invalid records, duplicate IDs and dangling references rejected; provenance attached; no missing mandatory assertion or validation reference. Unknown or unavailable baseline semantics remain explicit blockers for full qualification.

### M2 — Tokens and visual primitives

Deliver: use a minimal explicitly supported subset of DTCG 2025.10 for Dialog (color, dimension, number/typography-related values as needed, and duration only if used); layered primitive, semantic and component aliases; deterministic CSS variable generation; light and dark theme references.

Acceptance: type checking and alias resolution; missing references, cycles, unsupported constructs and type mismatches produce clear diagnostics; outputs reproducible with a pinned input. Do not claim full DTCG support. Theme changes must not affect interaction logic. Check contrast, readable content, visible focus, responsive reflow and reduced motion for both themes. Document the supported subset and theme composition semantics.

### M3 — Headless modal Dialog

Deliver: small framework-neutral behavior contract plus Web DOM adapter. Prefer native `<dialog>`/`showModal()` for modality; reuse its platform behavior and add only missing validated functionality. Use a simple state representation; introduce a formal state machine only if complexity warrants it.

Public API proposal: uncontrolled initial `defaultOpen`; controlled `open` with `onOpenChange(next, reason)`; mounting/update/disposal; open/close requests; externally supplied logical focus fallback. Choose exact names according to the existing project conventions. In controlled mode the owner accepts/rejects requests; the adapter reconciles the actual DOM without emitting duplicate notifications or allowing unintended native state changes. Treat native cancel/close events carefully. Avoid two independent sources of truth. Define external state changes, lifecycle, invalid calls and errors.

Required behavior: accessible name, correct modal semantics, initial focus inside, keyboard focus containment, visible close affordance, Escape dismissal, inactive background, focus return to invoker or logical fallback, safe cleanup. Handle opening/closing repeatedly and disposed elements. Use APG guidance for focus placement; preserve meaningful reading order. Define backdrop behavior explicitly; default to no accidental destructive confirmation. No style imports. No backend effects in primitive.

Acceptance: keyboard, pointer, focus restoration, missing trigger, external controlled updates, rejected close, repeated open/close, and disposal tests pass. Verify actual browser behavior across Chromium, Firefox and WebKit where available; report skipped browsers explicitly. Import of pure behavior module must not access browser globals or Bun-specific APIs; DOM mounting is client-only. Test attaching to server-rendered markup; full framework SSR adapters remain deferred.

### M4 — Styled reference component

Deliver: one composed Dialog with title, description where appropriate, content, action region, and two theme references. Consume semantic token CSS and the headless contract. Use native elements and minimal markup.

Acceptance: same interaction contract for both themes; no clipping at narrow widths or zoom, no focus indicator loss, usable contrast, no motion requirement, visual snapshots for representative states. No theme-specific changes to behavior. Document customization and slot/markup requirements. Verify keyboard and assistive-technology semantics independently of snapshots.

### M5 — Confirmation task pattern

Deliver: mock destructive confirmation scenario with explicit target and consequence, clear safe cancel and confirm action, pending/success/error feedback, and recoverable failure. No real data deletion or external side effect in the demo. Use alert-dialog semantics where appropriate for brief urgent confirmations; ordinary Dialog remains generic.

Proposed task states: `ready → pending → succeeded | failed`; `failed → pending` for explicit retry. Keep task state separate from modal visibility. Define cancellation honestly: closing a dialog or aborting a local request does not guarantee a remote operation was cancelled. Prevent duplicate submission; use request identity to ignore stale completion; retry only where safe, and keep the underlying result truthful. Prefer initial focus on the least destructive action in the irreversible scenario; confirm only on explicit user action. If the mock exposes cancellation, verify it; otherwise communicate the pending task and result outside the dismissed modal.

Acceptance: cancel does not submit; explicit confirm initiates one operation; success/error/pending displayed truthfully; duplicate activation prevented; failure permits safe recovery; stale responses cannot overwrite current state. Define measurable human-task criteria before any empirical test; do not populate results without real participants and appropriate permission.

### M6 — Deterministic analyzer

Deliver: small rule registry, pure artifact checks and browser observation adapters as needed. Evaluate only supported assertions, not inferred mental states. For each finding return rule ID, artifact location, observed facts, applicability, impact/risk basis, confidence/uncertainty, proposed next action and evidence. A suspected cause is distinct from a proven defect.

Implement positive and negative fixtures: missing accessible name, absent/invalid rule reference, broken focus containment or return, invalid token alias, and missing evidence. Use runtime scenarios for behavior and DOM/axe observations for supported structural checks. Analyzer cannot infer actual cognition, affect, trust or effectiveness from a screenshot or axe pass. Do not assign empirical pass automatically. No automatic destructive or external fixes.

Acceptance: each supported seeded violation is detected; clean fixtures do not produce those findings; unsupported/untested rules remain explicit; ordering/output deterministic for identical inputs. Test the analyzer itself, not just a fixture that encodes the expected answer. Report false positives/negatives when found.

### M7 — Agent-facing context retrieval

Deliver: model-neutral, runtime-independent core function and thin local CLI with host-specific operations isolated at its entry point to retrieve rule context for a target component/task, run supported checks, and output a structured report. Example proposed commands: `xprax context dialog`, `xprax check dialog`, `xprax report dialog`. Implement only commands actually needed by this slice. Return relevant definitions, rule IDs, dependencies, applicable obligations and evidence gaps; avoid loading the entire corpus. Make dependencies explicit, deduplicate and preserve deterministic order; never omit a mandatory rule to meet a token budget.

Acceptance: context includes every applicable required rule and necessary dependencies; irrelevant modules excluded; same input produces equivalent output; unknown targets and incomplete provenance diagnosed; CLI exits nonzero for required failures and distinguishes blocked/incomplete evaluation. No external LLM service or automatic modification is needed for the first CLI. Demonstrate one agent workflow using the retrieved context, not an unverified claim of agent performance. Log approximate context size and command count for the demonstration; compare against a whole-corpus baseline only if both are measured.

### M8 — Qualification of the vertical slice

Deliver: traceability matrix, reproducible evidence, reference example, integration instructions, limitations, maturity declaration, compatibility note, remaining backlog. Include actual tested environment, commit/build fingerprint, commands, failures and remediation; no secrets or private participant data in evidence. Keep code license and specification license clearly separated.

Acceptance: mandatory applicable engineering rules pass; no unresolved required blockers; repeatable install, build and checks; two themes verified; analyzer positive/negative tests pass; CLI retrieves relevant complete context; manual accessibility checks recorded honestly; no unexplained regressions. Verify built-artifact portability for each claimed target and report untested hosts explicitly; a Bun-only test run does not establish cross-runtime compatibility. Distinguish technical qualification, empirical evaluation, and release authorization. A missing mandatory validation is not a pass. Mark the slice `experimental` or `blocked` when qualification cannot be justified. Only declare `qualified` for the specific verified technical scope and with evidence; do not declare XPRAX scientifically validated, universally accessible, or superior to other systems.

## 6. Quality gate matrix

| Gate | Required evidence for this slice |
|---|---|
| Static | formatter/lint/type check and schema validation pass; public exports build |
| Unit | token and behavior logic, error handling, rule resolver and analyzer tested |
| Integration | browser scenarios for state, focus, cancellation, mock success/failure and cleanup |
| Accessibility | axe scan plus keyboard and manual assistive technology checks (state scope and limitations); no known applicable blocking violations |
| Visual | reference screenshots, reflow and both themes; reduced motion where applicable |
| Robustness | invalid inputs, cyclic aliases, duplicate/stale events, failure and retry scenarios |
| Performance | measure baseline before setting budgets; report actual environment, bundle size and interaction measurements; document justified threshold and regression method |
| Reproducibility | pinned inputs/toolchain, Bun lockfile, exact commands, independent repeatable run |
| Runtime portability | no Bun-specific API leakage into portable packages; built-artifact import and behavior smoke checks in declared target hosts; explicit support matrix and untested targets |
| Traceability | each required applicable rule linked to executed evidence; every unsupported or pending assertion identified |
| Empirical | human outcomes not claimed without appropriate study; proposed protocol and untested status documented |

Do not invent numerical performance thresholds before measuring. Document the agreed thresholds before qualification. Automated accessibility checks do not establish complete WCAG conformance. Use real browser behavior and manual evidence. Do not remove a meaningful test just to make the suite green. Do not mark unexecuted commands as successful.

## 7. Agent execution policy

- Work on one bounded milestone at a time; continue autonomously after a verified gate. Avoid broad scans, repeated full-corpus loads and repeated unchanged tests. Use focused inspection and batch independent checks where practical.
- For a failure: inspect the smallest relevant evidence → identify plausible causes → make a minimal fix → run the failing test → run relevant regression tests. If two materially different attempts fail without new evidence, record the blocker and change investigative strategy; do not loop indefinitely. Continue unrelated safe work if possible.
- Do not rewrite RC3, create unsupported abstractions, change the Bun-first portability policy or dependency policy without an approved decision, weaken tests, publish packages, deploy, modify external systems, or perform destructive actions without appropriate authorization. Preserve local changes and keep rollback possible. Do not commit credentials or collect telemetry without permission.
- An architectural divergence requires a concise decision record: issue, alternatives, evidence, trade-off, affected IDDE/rule IDs, compatibility, and rollback. Escalate decisions that alter a ratified constraint or risk boundary; derive ordinary reversible implementation choices locally.
- Stop at M8. Do not start Button, Select, Tooltip, React/Solid adapters or a full platform without a new scope decision and the vertical-slice evidence. For unresolved mandatory gates, return a bounded remediation record rather than falsely declaring completion.

### Completion report format

```text
Milestone: Mx | status: pass / fail / blocked / in-progress
Changed artifacts:
Requirements addressed:
Commands run and actual results:
Evidence locations:
Known limitations / untested scenarios:
Decisions made and rationale:
Next eligible milestone or blocker:
```

Prefer one concise report per milestone. Preserve evidence in the repository rather than copying logs into every agent response.

## 8. Reference sources

- XPRAX_Framework_RC3.docx, 0.1.0-rc3 practical guide, pp. 1–5 (verified from the user's Library). Full source corpus is still required for complete canonical verification.
- User-approved development IDDE domains 01–10 and the consolidated engineering blueprint in the current conversation.
- DTCG Format Module 2025.10 (published community group report; not a W3C Recommendation): https://www.designtokens.org/tr/2025.10/format/
- WAI-ARIA Authoring Practices Guide, Dialog (Modal) Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- WAI-ARIA APG, Alert Dialog Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/
- MDN, HTMLDialogElement.showModal(): https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal

**Start with M0. The requested outcome is actual verified code and evidence, not another planning document.**
