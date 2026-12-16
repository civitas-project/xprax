# XPRAX | M31–M38 implementation protocol

**Execution profile** 6.3-Astra Low · International English · 16 December 2026  
**Repository** [civitas-project/xprax](https://github.com/civitas-project/xprax) · [reviewed baseline](https://github.com/civitas-project/xprax/tree/8f24f6194aea29f364cca72c04a349126cb0a33a) · M30, 0.4.0-experimental.1

## Start here

Implement M31 through M38 in the existing checkout. Start at M31 or resume the first unfinished eligible unit. Deliver code, tests, evidence and concise integration instructions. Continue across milestone boundaries without waiting for routine approval. Stop after M38. The immediate work unit is a protected baseline run. The first implementation change is evidence capture.

**Finish line.** A designer edits one opaque text colour in Studio. The web app, CLI and read-only MCP agree about the result. An independent Python terminal program reaches the same decision from the same portable input. A missing test, stale build or failed run cannot produce a current qualification pass. The original Dialog still works.

Use XPRAX_IDDE_01-27_Blueprint_M31-M38.md for unresolved details if available. Its M31–M33 section defines the first batch. This assignment covers all eight milestones. The earlier Astra Low instructions describe M0–M8 only. Do not restart them. Preserve the 273 development decisions separately from the 117 historical RC3 entries. Keep artifacts/XPRAX-rc3/ unchanged. The filenames, profile IDs and CLI additions below are implementation defaults. Adapt them to compatible existing conventions.

## Execution loop

1. Read applicable project instructions, working-tree status, current progress and the active section below. Compare HEAD to the reviewed baseline if it differs. Preserve user work and completed milestones. Never reset the checkout to the reviewed commit.
2. Identify one assertion, its owner and its smallest useful test. Inspect symbols and callers with existing LSP tools or targeted searches. Read only the relevant source, tests and contract. Avoid repeated scans, new MCP installations and duplicate indexers.
3. For a suspected defect, reproduce it in isolation. Record the actual baseline result. If it does not reproduce, add a regression test for the desired invariant and avoid claiming a confirmed defect.
4. Apply a small change, run the focused test and check affected neighbours. Batch independent read operations. Do not run concurrent writers against the same output. Full baseline and final runs belong at M31 and M38.
5. If a check fails, isolate the failing input and first relevant error. After two distinct unsuccessful fixes with no new evidence, change the diagnostic method. Record the exact blocker if further progress depends on unavailable prerequisites. Continue independent work. Never skip a required assertion to obtain green output.
6. Update one compact section in PROGRESS.md at milestone boundaries. On resumption verify that evidence matches the worktree before reusing it. Record milestone, status, changed paths, command outcomes, evidence path, gaps and next unit. Preserve full diagnostics only when useful. Do not send raw logs or private files to a model.

**Dependency order.** M31 → M32 → M33 → M34 → M35 → M36 → M37 → M38. Fixture preparation, parser evaluation and isolated interface work may proceed around a blocked host. A dependent gate stays open until its required evidence exists.

## Boundaries

- Bun-first. Keep bun.lock and frozen installs. Use strict TypeScript, Bun tests, Biome, Playwright and axe where relevant. Isolate existing Node/Vite Solid tooling. Add Python only as an independent test consumer. No second JavaScript package manager or mandatory Python runtime for Core users.
- Keep xprax/dialog, xprax/operation, xprax/tokens, xprax/context and xprax/analyzer usable through their existing JS and declaration exports. Avoid Bun, Node, DOM and filesystem dependencies in portable logic. Keep platform-specific operations in adapters. Preserve the SolidJS and PandaCSS demos.
- Reuse the existing implementation. Do not build a general compiler framework, orchestrator, database, plugin runtime, new Studio, Flutter app, Figma plugin or ORBIT integration. Do not publish, deploy, push, replace historical evidence or modify third-party systems.
- Use local deterministic checks. No external LLM is required. Preserve source licences and notices. Check applicable SES requirements where available and identify any unresolved policy explicitly.
- Distinguish the outcome of a design rule from the outcome of a test. A deliberately failing colour pair must produce a failing design verdict and a passing conformance test when that verdict is correct.

## M31 | Preserve and measure the baseline

**Inspect** package.json, PROGRESS.md, tools/qualify.ts, tools/hosts.mjs, tools/cli.ts and the actual workspace instructions.

1. Record revision, relevant dirty-file hashes, OS, CPU, Bun, Node, browser and compiler versions, lockfile digest and current test failures. Protect existing evidence and generated assets before any install, build or test. Run baseline commands in an isolated copy reflecting the actual source, including relevant uncommitted work. Exclude secrets and dependency caches. The reviewed qualifier clears evidence/solid/results.json before running tests.
2. Run the following from the isolated project root. Keep a separate result for each command. Resolve missing tools through existing local project procedures. Record unsupported environments accurately.

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun test
bun run qualify
bun tools/hosts.mjs
node tools/hosts.mjs
bun tools/cli.ts check dialog
```

3. Pack locally into a temporary directory. Install in a separate consumer outside the workspace. Import all five exports, exercise representative behaviour and compile an actual strict NodeNext consumer. Test both Bun and Node where claimed. Record Core output size, check latency and peak memory with a reproducible method. Select regression criteria before M38. Establish a first baseline when a new capability becomes measurable.
4. After measurement, expose an independent Core build if needed. Preserve the aggregate build. Verify that JS plus declarations build without the Solid demo or Node executable. Report any unavoidable host dependency.

**Gate:** original evidence unchanged, baseline reproducible with known failures separated, consumer results recorded. Historical counts of 30 tests and 355 assertions are context only.

## M32 | Bind evidence to actual execution

**Inspect** tools/qualify.ts, specification/records.ts, packages/context.ts, tests/context.test.ts and the three suites selected by qualify.

- Declare expected cases independently of executed cases. Define applicable combinations of rule, scenario, host and theme. Record pure-operation tests against their actual runtime. Never attribute them to every browser.
- Capture observations at assertion or test completion using stable IDs. A successful suite exit alone cannot populate pass rows. Link each record to run ID, target, requirement ID/version, scenario, artifact or input hash, checker version, relevant environment, actual result and provenance. Include dependencies that can invalidate a result.
- Preserve strict v1 validation and current Dialog API. Introduce a versioned envelope or separate run index for new metadata. Keep legacy rows available for historical review. Do not fabricate absent host coverage. Preserve the tested v1 failure precedence for direct calls.
- Start a new isolated run with a visible pending marker. Persist partial failures. Validate output before atomic publication using a temporary file on the same filesystem. Serialize writers or reject overlapping runs. Keep the previous successful run for history. The current review must account for a newer pending, failed or interrupted run.
- Define current review exits. A verified applicable failure gives 1. Incomplete coverage, stale inputs, unavailable prerequisites, invalid input or unknown target give 2 with distinct diagnostics. Only complete, nonempty required coverage gives 0. Require an explicit reason for blocked or inapplicable cases. Reject duplicate identities or report contradictions. Never let row order determine a verdict.

**Gate:** omit one expected case, change one rule version, change an input digest, interrupt a run, fail one host and replay a previous success. Verify each outcome and unaffected evidence. Test empty required sets, conflicts and malformed records. Never report a skipped host as tested.

## M33 | Register a second target

**Inspect** specification/records.ts, packages/context.ts, packages/analyzer.ts and tools/cli.ts.

1. Separate target lookup, scenario registration, dependency traversal, concept lookup, evidence selection and reporting. Use simple data and typed functions. Keep existing Dialog IDs, stable ordering, HTML digest and exact RC3 provenance.
2. Add text-contrast for normal text on an opaque solid background. Reuse contrast(text, surface). Associate A3 with the rationale. Preserve the two legacy MCP tools. Keep the input digest independent of Dialog HTML.
3. Resolve only relevant definitions from the verified RC3 source or a generated, hash-checked index. Diagnose missing concepts, dangling references and dependency cycles with the responsible path.

**Gate:** Dialog and contrast coexist without evidence leakage. Unknown targets fail explicitly. Register a synthetic third fixture without modifying selection logic. Verify that no third production target ships. Check the old CLI and focused context, analyzer and MCP tests.

## M34 | Implement the smallest typed KDL 2.0 pipeline

**Deliver** a minimal parser adapter, typed model, versioned JSON projection and diagnostic fixtures. Qualify a KDL 2.0 parser against valid and invalid inputs before adopting it. Verify licence, runtime compatibility and type support. Avoid regex parsing.

Proposed XPRAX input fixture with token references supplied by M35:

```kdl
text "example.title" {
    role "normal"
    foreground "semantic.text"
    background "semantic.surface"
}
```

Preserve stable ID, kind, role, both token references, source locations and origin of each value. Represent explicit, inferred and unknown values distinctly. Reject duplicate identities, duplicate singleton fields and unsupported schema versions. Keep source spans separate from semantic equality. Use stable ordering for unordered properties only. Hash a documented canonical projection. Preserve meaningful child order.

**Gate:** equivalent formatting and field order give equivalent semantics. Identical pinned inputs yield deterministic output. Missing references identify their source location. Unknown role cannot silently select the normal-text threshold. A valid fixture loads in a consumer without Bun-specific globals.

## M35 | Round-trip tokens without silent loss

**Inspect** packages/tokens.ts, docs/tokens.md and themes/light.json plus themes/dark.json. Preserve existing dimension support and CSS output. Keep token interchange separate from UI intent.

- Document a narrow KDL token grammar and map it to typed tokens. Support groups, opaque sRGB colours and aliases used by the example. Retain original component precision and alias edges. Convert to eight-bit hex only at the existing evaluator or rendering boundary. Specify rounding and report precision loss.
- Implement both KDL → token IR → DTCG JSON → token IR and DTCG JSON → token IR → KDL → token IR. Compare ID, type, value, group and alias destination before resolution. Preserve transferable metadata and diagnose every unsupported or lossy field. Keep UI-only semantics outside the DTCG token document.
- Use one authoritative source per revision. Compare source fingerprints before writing. Preview into a separate destination. If both sides edited the same value differently, report conflict and preserve both. Block affected outputs on mandatory semantic loss.

**Gate:** test both directions, unsupported metadata, invalid components, alias cycles, wrong types, missing targets, conflicting edits and deterministic regeneration. Verify both existing themes and no unintended input changes. Claim only the verified subset.

## M36 | Prove one portable evaluation

**Deliver** an independent Python terminal checker and a browser test of the built TypeScript evaluator. Both read the same versioned JSON projection containing the text record and typed token table. Give both programs unresolved aliases. Exclude computed ratios, verdicts and expectations from the input. Store expected answers in a separate test oracle.

The Python checker may use the standard library. It must resolve references and calculate luminance and contrast independently. Never invoke Bun, load TypeScript output or copy its verdict. Compare the two implementations against the oracle first, then against each other. Compare stable IDs, status and diagnostic category exactly. Use a documented numerical tolerance for ratios only. Decide on the unrounded ratio at 4.5 for this profile.

| Fixture | Expected design result |
|---|---|
| #000000 on #FFFFFF | 21, pass |
| #FFFFFF on #FFFFFF | 1, fail |
| #777777 on #FFFFFF | Approximately 4.478089, fail even when displayed as 4.5 |
| #767676 on #FFFFFF | Approximately 4.542225, pass |
| Unknown text role | Incomplete, no assumed threshold |
| Gradient background | Unsupported capability, no pass |
| Cyclic alias | Invalid input before colour evaluation |

**Gate:** run all seven fixtures in both hosts. Deliberately round before classification in an isolated mutant or inject an equivalent wrong verdict. Confirm the harness detects it and restore the clean path. Capture actual host versions and commands. Scope portability claims to JSON exchange and this evaluation. Native Python KDL parsing and full UI equivalence remain outside scope.

## M37 | Use one result across Studio, CLI and MCP

**Inspect** examples/solid/, tools/cli.ts, tools/mcp.ts, docs/agent.md, tests/mcp.test.ts and tests/solid.test.ts.

- Generate one portable result with target, input identity, rule/version, observed value, threshold if known, verdict, diagnostic and gaps. Reuse it across the three interfaces. Provide an explicit local fixture input for the CLI. Reject malformed inputs and arbitrary file access through MCP.
- Preserve dialog_context and contrast names, request shapes, old response fields and read-only behaviour. If strict legacy output prevents parity, add a narrow versioned read tool. Preserve the difference between a negative design verdict and a transport failure.
- Reuse current Studio. Edit a token, invalidate stale results and downloads, test a candidate, apply only on explicit choice, then restore. Report when black or white passes contrast but its fit with the design identity is unknown. Avoid disclosing absolute paths, project content or secrets in agent output.

**Gate:** run identical pass and fail pairs through browser, CLI and real local MCP stdio. Compare semantic fields independently of display rounding. Check invalid input, read-only behaviour, keyboard focus, both themes, changed input and restore. Test a missing-evidence result through the review interfaces. Record any capabilities unavailable on legacy tools.

## M38 | Qualify the exact build and stop

Repeat M31 on a clean copy of the final source. Run every new schema, migration, KDL, token, conflict, browser, Python, CLI and MCP test. Include new paths in lint and type checks where applicable. Verify generated declarations and exports in a separate consumer. Repeat the qualifying run and compare stable outputs excluding documented run metadata. Recheck RC3 and historical evidence integrity.

Report these profiles separately: legacy Dialog, evidence integrity, token round trip, portable contrast, and interface parity. For each, list required cases, executed cases, result, limitations, command and evidence path. Mark missing required observations as incomplete. Preserve old failure records alongside current evidence. Do not silently drop an unavailable target to obtain a pass.

Measure Core bytes, cold and warm check time, peak memory and external LLM calls for the deterministic path. Document method, sample count, environment and comparable baseline. Explain regressions against predeclared criteria. Keep the deterministic path usable with zero external model calls. Include dependency notices, compatibility changes, migration instructions and one reproducible command sequence for a new consumer.

A verified profile may be reported individually. A missing required profile prevents full qualification. Technical success does not establish empirical UX benefits or authorise release. No external participant recruitment is required for this slice.

## Completion report

Return the following once, using actual values. Keep detailed evidence in the project.

```text
M31–M38 | completed / partial / blocked
Baseline and final source identity:
Milestones and profile verdicts:
Commands and actual test counts:
Negative controls detected:
Performance and compatibility changes:
Evidence paths and reproduction command:
Unverified scope and exact blockers:
```

**Begin with the protected M31 baseline. Continue through M38 while authorised work remains.**
