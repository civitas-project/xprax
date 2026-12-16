# XPRAX — Implementation Instructions for 6.3-astra Low

Version: 0.4 | Target agent: 6.3-astra, Low reasoning | Scope: M0–M8

## 0. Execute, do not redesign

Implement one web vertical slice: accessible modal Dialog → styled Dialog → mock destructive confirmation → deterministic analyzer → scoped context CLI → qualification. Produce working code, executed tests, and reproducible evidence. Do not stop at planning. Do not start a component library, framework adapter collection, or new research project.

Bun-first, runtime-independent is binding. Preserve XPRAX Core 0.1.0-rc3 and the 77 approved development IDDE decisions. The original `XPRAX_AGENT_IMPLEMENTATION_PROTOCOL_BUN_FIRST.md`, if available, supplies detailed requirements; this file changes execution strategy, not those requirements. Read only its section relevant to the active milestone if additional detail is needed. Do not substitute older source versions for RC3.

## 1. Execution controller

Follow this loop in order. Use tool results, not assumptions.

1. Inspect repository instructions, git status, current milestone and existing artifacts. Resume existing work; do not recreate it. Never discard user changes.
2. Select the earliest incomplete milestone whose dependencies are satisfied. Read only its requirements, relevant source files and tests. Inspect each unchanged file once per task unless new evidence requires it.
3. Define a small work unit: one deliverable or one independently testable behavior. Identify the required assertion and the smallest affected test set before editing.
4. Implement the minimal compliant change using existing project conventions and proven platform/library behavior. Write meaningful tests against the public contract, including a negative case where applicable.
5. Run the focused test; inspect actual failures. After the work unit passes, run affected integration and static checks. Batch independent commands when safe; avoid full-suite reruns for unchanged work.
6. At the milestone boundary, execute every applicable milestone gate. Record real outcomes and update a single compact progress record. Advance only if dependencies for the next task are satisfied. Continue autonomously while within tool/session limits; report honest partial progress if interrupted.
7. At M8 run the final qualification gates on the resulting build. Stop; do not begin M9 or expand scope.

### Low-reasoning discipline

- Follow explicit acceptance criteria. Do not generate alternative architectures for routine implementation choices. Reuse established patterns, choose the simplest reversible solution, and document only material decisions.
- Do not repeatedly replan, re-audit, reread the entire repository, produce speculative documentation, or narrate each tool call. Use targeted searches and narrow file reads. Inspect changed code and relevant call sites instead of broad sweeps.
- A failure is a diagnostic input, not a reason to restart. Read the exact error, relevant test and implementation; fix the smallest likely cause; rerun that test; check affected regressions. After two materially different unsuccessful fixes without new evidence, stop repeating the approach: gather a distinguishing observation or record the blocker. Continue independent safe work if possible.
- Use deterministic tools for formatting, lint, types, schema validation, tests and build. Never ask the model to manually certify what a runnable check can establish. Never weaken an assertion, remove a meaningful test, fake output, or treat a skipped test as a pass.
- Escalate only when a material source conflict, required unavailable permission, irreversible operation, or change to an approved constraint genuinely needs user input. For ordinary reversible decisions, proceed without asking.
- Use one short progress entry per milestone; no duplicate planning, status, audit or decision systems. Do not create a harness to enforce this prompt. A simple Markdown record is sufficient.

Suggested progress record (reuse an existing equivalent):

```text
Current: Mx | in-progress / pass / fail / blocked
Completed: M0, ...
Next: one concrete work unit
Evidence: paths + actual command results
Blockers: none or exact missing prerequisite
Material decisions: only changes relevant to the contract
```

Do not copy verbose logs into the chat. Keep only necessary evidence in the repository; exclude secrets. A blocked requirement remains blocked until verified, even when independent milestones can proceed provisionally.

## 2. Non-negotiable baseline

- Identify the actual RC3 source and version. Preserve the canonical files read-only. Record paths, version and content fingerprints. Locate `01_SPECIFICATION.md`, `02_DECISION_LEDGER.md`, `09_OPERATIONAL_CONTRACT.md`, `12_RELEASE_STATUS.md`, `13_QUICK_START.md` where available; inspect internal versions, not filenames.
- `XPRAX_Framework_RC3.docx` is a verified five-page practical guide, not the full source corpus. It reports 20 unique concepts, 117 historical decisions and 190 candidate distinction examples. Independent review and empirical validation have not been completed. A separately found `01_SPECIFICATION.md` identifies itself as RC1; do not use it as RC3. If the full RC3 corpus is unavailable, record the provenance gap, continue independent work, and mark dependent mappings provisional. Do not invent canonical definitions or claim full RC3 conformance.
- Source authority: approved user decisions and verified RC3 source for their respective scopes; mandatory repository constraints; pinned external specifications; then proposed blueprint defaults. Surface material conflicts, never silently reinterpret them.
- Keep 77 development decisions separate from the 117 historical RC3 entries. Preserve original decision text where available. Respect existing licenses and third-party rights. Target Apache-2.0 for new software and CC BY 4.0 for new specifications/documentation.
- Separate observation, hypothesis, normative requirement, evidence, actual authorization, and test outcome. No universal UX score. No empirical claim without real evidence. An exception is not a pass; mandatory obligations cannot be overridden by a score.

### Approved development constraints (77 decisions)

| Domain | Binding direction |
|---|---|
| 01 Identity (5) | Full ecosystem; optional reference theme; platform-neutral specification; modular contracts; strict minimums and contextual flexibility. |
| 02 Standard (6) | RC3-derived requirements; required/recommended/optional levels; contextual priorities subject to obligations; deterministic and empirical validation; trace significant decisions; reuse relevant standards. |
| 03 Visual (7) | Primitive → semantic → component tokens; DTCG source; validated dynamic themes; proportional scales; contextual responsiveness; extensible primitives; semantic consistency. |
| 04 Interaction (8) | Framework-neutral logic and adapters; controlled/uncontrolled state; complexity-proportional behavior models; built-in accessibility; composable primitives; modality-independent actions; styling independence; suitable sync/async recovery. |
| 05 Component (8) | Primitives → components → patterns → experiences; extensible variants; package/source distribution; contextual adaptation; selective dependencies; external compatibility; risk-based qualification; incremental scope. |
| 06 Experience (8) | Composable tasks; goal/context/information/behavior/success criteria; contextual information/navigation; risk-aware automation; recovery; problem-based catalog; multidimensional outcomes. |
| 07 Analyzer (9) | Design/code/runtime/experience inputs; deterministic/contextual/empirical methods; evidence-bound diagnosis; impact-based priority; safe authorized fixes; multidimensional profile; extensibility; lifecycle analysis; reproducible results. |
| 08 Agent (9) | Design/implement/evaluate/optimize; structured knowledge; model-neutral adapters; risk-bound autonomy; relevant context; core API/adapters; risk-based validation; efficiency; bounded iteration. |
| 09 Engineering (9) | Language per subsystem; modular monorepo; reuse proven primitives; DOM-first web reference; CSR/SSR compatibility; measured budgets; risk-based tests; vertical slice; generated references with rationale. |
| 10 Governance (8) | Independent versions and compatibility; evidence-led RFCs; within-major compatibility and migrations; documented exceptions; approved licenses; evidence-led maturity; qualified contributions; evidence-led evolution. |

The initial slice is intentionally narrower than the eventual ecosystem. Deferred capabilities are not waived requirements for later releases.

## 3. Fixed initial technology and boundaries

- Bun is the primary runtime for development, package manager, workspace tool, test runner (`bun test`) and bundler (`bun build` when required). Pin a compatible version for the actual CPU and environment; commit `bun.lock`; use `bun install --frozen-lockfile` in reproducible runs. No mandatory second package manager or lockfile.
- TypeScript strict; `tsc --noEmit` via Bun; minimal existing formatter/linter or a compatible choice. JSON Schema, Markdown, DTCG 2025.10 JSON, HTML, CSS custom properties. Playwright browser tests and axe-core, with manual accessibility checks. Pin compatible versions after M0 inspection, not by guessing. Qualify the tools under Bun; use a narrowly scoped alternative runtime only for demonstrated compatibility/testing or justified tooling needs. Document it. Bun remains the default.
- Public/shared code uses standard ECMAScript and portable APIs: no `Bun.*`, `bun:` imports, or `bun` dependencies in shared library code. Bun-specific scripts are allowed at tooling boundaries. Host I/O and CLI entry points stay in thin adapters. Browser globals are allowed only in DOM-facing code, not at shared-module import time. DOM APIs are browser-specific, not a promise that DOM components run on a server.
- Where distribution is in scope, build standard ESM and type declarations with explicit exports. Consumers must not need Bun. Record intended, tested and untested targets per package. Run built-artifact imports/behavior in Bun and independent appropriate hosts before claiming portability: real browsers for browser packages; an independent server runtime for claimed server portability. Untested targets remain unverified.
- TypeScript is a reference web-slice choice, not a mandate for every future subsystem. Defer Rust core, Python services, React/Solid adapters, full framework SSR integration, Figma/MCP, generic plugins, AI services, full DTCG coverage and a complete pattern catalog.

Dependency direction:

```text
RC3 (read-only) -> specification
specification -> token resolver / headless behavior + DOM adapter
                      \          /
                       styled Dialog -> confirmation pattern
analyzer observes artifacts/runtime facts; context CLI consumes rules and evidence
```

Read arrows as construction order, not reverse imports. Consumers depend on lower-level contracts. Headless must not import styling, themes, analyzer, CLI or framework-specific code. Tokens must not import interaction logic. Analyzer is not a mandatory UI runtime dependency. Pattern owns task-specific submission policy; Dialog owns modality and interaction. Do not duplicate state or create circular imports.

Use the existing repository layout when suitable. Otherwise start with `specification/`, `packages/`, `examples/dialog/`, `tests/`, `evidence/`, and `docs/` only as needed. Create actual modules incrementally; no empty packages, duplicate build systems or speculative runtime abstractions.

## 4. Shared record contracts

Use simple versioned JSON records validated by schemas; preserve separation of rules and evidence. Use typed functions, not a generic contract engine.

| Record | Required information |
|---|---|
| Requirement | ID, version, source refs, concept IDs, applicability, level, observable assertion, validation reference, exception policy. |
| Implementation | Public API, state owner, events/effects, supported input/host, integration points. |
| Validation | Requirement ID, scenario, preconditions, assertion, pass threshold, regression conditions. |
| Evidence | Requirement ID, artifact/build identity, test/scenario ID, environment, observed outcome, status, provenance, limitations. |
| Diagnosis/decision | Context, observation, suspected cause and alternatives, evidence, action, obligations, feasibility, evidence readiness, actual authorization, evaluation criteria. |

Statuses: `pass`, `fail`, `not-tested`, `not-applicable`, `blocked`. Require a reason for `not-applicable` or `blocked`. Exceptions must record rationale, scope, obligations and review conditions. Keep evidence independent from normative data. Do not let a test result mutate a requirement.

## 5. Execute M0–M8

For each milestone: deliver the named artifacts, execute the listed acceptance checks, record evidence, and advance. Do not mark a milestone complete based on files merely existing. Read the detailed original protocol section if a requirement is ambiguous.

### M0 — Environment and baseline

**Do:** inspect existing repository, status, license boundaries, instructions, available RC3 sources and baseline tests. Record source manifest and existing failures. Verify CPU/Bun compatibility on the actual machine. Establish minimal workspace, lockfile, build/check commands, intended runtime support matrix and small toolchain decision record. Run initial install, static checks, unit runner and real browser-tooling smoke test. Use compatible versions/alternatives for Bun issues; isolate and document any justified fallback.

**Pass:** baseline is recorded; RC3 is untouched; frozen install and initial checks can be reproduced; browser tooling actually runs; no empty packages or silently added mandatory toolchain. Record missing RC3 as a blocker for canonical qualification, not a false pass. Verify built-artifact host imports as modules become available.

### M1 — Concept registry and rule schema

**Do:** preserve the 20 unique IDs (H1–H5, I1–I3, A1–A3, S1–S6, N1–N3; A3 is one concept with two roles). Reference/import verified definitions without changing semantics. Define minimal rule/evidence schemas and Dialog-specific requirements with validation references. Mapping example: keyboard containment/close action → A3 Accessibility and S5 Controllability as rationale, not a proven causal effect.

**Pass:** valid fixtures accepted; invalid fields, duplicate IDs and dangling references rejected; provenance and applicability present; every required assertion has a validation reference. Unknown canonical semantics remain explicitly provisional/blocked.

### M2 — Design tokens

**Do:** implement only the DTCG 2025.10 subset needed by Dialog: supported color/dimension and other actually used types; document unsupported constructs. Resolve primitive → semantic → component aliases and generate deterministic CSS variables. Provide light and dark theme data.

**Pass:** missing references, cycles, wrong types and unsupported constructs rejected with useful diagnostics; same input yields same output; theme composition documented; both themes eventually tested for contrast, focus, readability, reflow and reduced motion in M4. Do not claim full DTCG compliance; behavior cannot depend on theme.

### M3 — Headless modal Dialog

**Do:** use native `<dialog>` and `showModal()` where suitable. Add only missing verified behavior. Use a small framework-neutral contract and DOM adapter; formal state machine only if needed. Support controlled and uncontrolled modes; propose `defaultOpen`, `open`, `onOpenChange(next, reason)`, mount/update/dispose, open/close requests and logical focus fallback. One source of truth. In controlled mode, owner accepts/rejects requests; reconcile native cancel/close events without duplicate notification or silent state changes. Document backdrop policy; no accidental destructive confirmation. No backend action or CSS in the primitive.

**Pass:** real browser tests for accessible name and modal semantics; focus entry, Tab/Shift+Tab containment, inactive background, visible close action, Escape, pointer interaction, focus restoration or missing-trigger fallback, controlled external update, rejected close, repeated open/close and disposal. Verify Chromium, Firefox and WebKit where available; record skips. Shared behavior imports without DOM/Bun globals. Mount against server-rendered markup without requiring a full framework SSR adapter.

### M4 — Styled reference Dialog

**Do:** compose title, appropriate description, content and action region; use semantic CSS tokens and the same headless contract in two themes. Document slots/markup and customization. Keep markup minimal and use native elements.

**Pass:** same behavioral suite in both themes; representative visual snapshots; no clipping or unreachable controls at narrow widths/zoom; adequate contrast, visible focus, no required motion; keyboard and assistive-technology semantics checked separately from screenshots. Finish M2 visual checks here.

### M5 — Confirmation pattern

**Do:** mock irreversible deletion only; identify target and consequence; explicit cancel/confirm, pending/success/failure, safe retry. Use alert-dialog semantics where appropriate. Keep modal visibility separate from operation state (`ready`, `pending`, `succeeded`, `failed`); initial focus on least destructive action where appropriate. Prevent duplicate submission and use request identity to ignore stale completions. Do not claim closing a modal or aborting a local request cancels remote work. If cancellation is not guaranteed, retain truthful pending/result feedback outside the dialog. No actual deletion or external side effect.

**Pass:** cancel never submits; explicit confirm submits exactly once; states reflect real mock operation; duplicate/stale completion protected; safe recovery works; cancellation behavior truthful and tested if offered. Define human-task metrics (success, errors, time/effort, comprehension, accessibility) before any permitted empirical study; leave unmeasured results untested.

### M6 — Deterministic analyzer

**Do:** implement a small registry of supported checks and explicit artifact/browser observation inputs. Finding includes rule ID, location, observed facts, applicability, impact/risk basis, uncertainty, proposed action and evidence. Distinguish defects from suspected causes. No inference of actual cognition, affect, trust or UX effectiveness from automated results. No automatic destructive/external fix.

**Pass:** real positive and negative fixtures detect missing accessible name, invalid/absent rule reference, broken focus containment/return, bad token alias and missing evidence. Clean fixtures do not produce those findings. Use actual runtime evidence for behavioral checks, not precomputed expected answers as inputs. Identical inputs give deterministic output; unsupported checks and false positives/negatives reported. No automatic empirical pass.

### M7 — Scoped context CLI

**Do:** model-neutral portable core plus thin local CLI. Implement only needed operations (`xprax context dialog`, `xprax check dialog`, `xprax report dialog` are proposed names). Retrieve relevant definitions/rules, transitive required dependencies, obligations and evidence gaps; deduplicate and order deterministically. Never omit mandatory rules for token savings. No external LLM or auto-modification.

**Pass:** all applicable required rules and dependencies included; irrelevant modules excluded; same inputs yield equivalent output; unknown targets and provenance gaps diagnosed; nonzero exit for required failure, distinct incomplete/blocked status. Demonstrate one real agent workflow using retrieved context. Measure context size/command count; compare to whole-corpus baseline only if both were actually measured.

### M8 — Final qualification

**Do:** produce a traceability matrix, reproducible run evidence, reference example, integration instructions, support matrix, maturity declaration, limitations/backlog and license boundaries. Record tested environment, artifact/build/commit identity, commands, actual results and remediation. Execute all applicable quality gates below against the final build; do not reuse stale evidence for changed artifacts.

**Pass:** all applicable required engineering checks pass; no unresolved mandatory blocker; repeatable install/build/test; both themes, analyzer fixtures, CLI context, manual accessibility and claimed runtime support verified within stated scope. Unknown tests/hosts explicitly marked. Separate technical qualification from empirical validation and release authorization. Use `experimental` or `blocked` if qualification is not justified. Never declare universal accessibility, scientific validation or superiority from this slice. STOP after M8.

## 6. Final quality gates (do not omit)

| Gate | Required evidence |
|---|---|
| Static | Format, lint, strict type check, schema validation and public exports build. |
| Unit | Token/behavior logic, error cases, resolver and analyzer tests. |
| Integration | Browser focus, control, keyboard/pointer, cleanup, cancellation and mock success/failure. |
| Accessibility | axe scan plus actual manual keyboard and assistive-technology checks; record scope/limitations and blocking violations. |
| Visual | Representative screenshots, both themes, reflow/zoom, contrast, focus, reduced motion where applicable. |
| Robustness | Invalid records, alias cycles, duplicate/stale events and safe retry. |
| Performance | Measure baseline in actual environment, bundle size and interaction performance; justify thresholds and regression method before qualification. No invented numeric budgets. |
| Reproducibility | Pinned inputs/toolchain, Bun lockfile, commands, repeatable run. |
| Portability | No Bun API leakage; built-artifact smoke tests in claimed targets; explicit unverified targets. |
| Traceability | Every applicable required assertion linked to executed evidence; gaps visible. |
| Empirical | Actual human outcomes only from appropriate research; otherwise planned/untested. |

An applicable required gate must pass for qualification. An unavailable tool, browser, source, manual validation or host is a limitation/blocker, not evidence of success. Automated accessibility testing is not full WCAG certification.

## 7. Reporting, decisions and stop conditions

Return compact milestone reports, not thought transcripts:

```text
M#: pass / fail / blocked / in-progress
Delivered: paths
Verified: commands + actual results; evidence paths
Gaps: failed, blocked, skipped or untested checks
Decisions: only material changes and rationale
Next: one eligible milestone/work unit, or stop reason
```

If a material divergence is necessary, record issue, alternatives, evidence, trade-off, impacted IDDE/rules, compatibility and rollback. Preserve user changes; do not rewrite RC3, change approved policies, weaken tests, commit secrets, publish, deploy, modify external systems or perform destructive operations without authorization. Do not invent data or tests. No new framework, abstraction, package, agent orchestration layer or milestone unless current requirements demonstrably need it; new scope beyond M8 requires approval.

## 8. Source references

- XPRAX_Framework_RC3.docx, 0.1.0-rc3, pp. 1–5 (practical guide; full corpus remains to be verified).
- User-approved XPRAX development IDDE 01–10; engineering blueprint; `XPRAX_AGENT_IMPLEMENTATION_PROTOCOL_BUN_FIRST.md` (full prior protocol).
- DTCG Format Module 2025.10: https://www.designtokens.org/tr/2025.10/format/ (community group report, not a W3C Recommendation).
- WAI-ARIA APG modal dialog: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- WAI-ARIA APG alert dialog: https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/
- Native dialog API: https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal

**Begin now: inspect the actual repository and resume the earliest eligible milestone. If uninitialized, execute M0. Produce verified implementation, not another plan.**
