# XPRAX · Python-first UI/UX tooling · M89–M100

**Execution brief for SubQ Savant 1.4** · 18 December 2026 · [Reviewed baseline 1c0a14f](https://github.com/civitas-project/xprax/tree/1c0a14fd79e28469c3a893299511519587f7f96c)

## Assignment

Implement this migration in civitas-project/xprax. Work through M100, including code, tests, documentation, distribution checks and a rehearsed rollback. Continue after each passing gate without routine approvals. Preserve unrelated work. Do not publish packages, push commits, change global agent settings, deploy services or delete the previous implementation. Use disposable projects for write tests. Report to the owner in concise Indonesian.

**Product promise** — A developer or coding agent can enter an existing project, identify a UI problem caused by an edit, see the relevant evidence, and verify a correction. The normal path is local, offline after installation, read-only, configuration-free, and usable without opening Studio. TERSE informs the workflow of setup, automatic assistance, compact context and exact recovery. XPRAX owns UI evidence and evaluation. Do not reimplement TERSE's proxy, compression or code index.

**Approved direction** — Python owns evaluation, orchestration, CLI and MCP. Preserve platform-native adapters where useful. Keep Solid Studio optional. Retain headless UI as a supported secondary library. KDL remains the IR authoring format and DTCG JSON remains an interchange format. Figma Desktop, Rust migration, automatic visual redesign, remote services and public release are out of scope.

**Engineering defaults** — Milestone numbers, Python 3.12 minimum, command additions, initial rules and OpenCode as first integration are implementation choices. Reconcile them with the checkout and document justified adjustments. The former Bun-first decision remains applicable to existing TypeScript builds and compatibility checks. The installed Python static path must work without Bun, Node, Flutter SDK, browser, model credentials or a second XPRAX installation.

## Working protocol

1. Use the host's SubQ Savant 1.4 model with repository read, edit and shell tools. Exploit long context by tracing a feature across its producer, schema, CLI, Studio, MCP and tests before changing it. Build a compact symbol map once. Read relevant code and small fixtures directly. Avoid dumping generated assets or logs. No provider SDK belongs in the product.
2. Inspect applicable AGENTS.md, HEAD, worktree status, CI, PROGRESS.md and manifests. Work from current HEAD. Preserve newer functionality and map occupied milestone IDs to unused ones. Never reset the checkout to the reference SHA.
3. For each milestone establish observable behavior, run a failing case or baseline, patch, run focused regressions, inspect the diff, then record the result. Batch independent reads and serialize shared writers. If two attempts yield the same failure, collect new evidence or isolate a smaller reproducer before trying another edit.
4. Keep a single progress table in PROGRESS.md. For each row record status, affected paths, exact command, result, evidence path and next unresolved check. Use PASS, PARTIAL, BLOCKED or NOT RUN. On resume compare revision and working changes, then rerun invalidated gates. Continue independent work if one environment is unavailable.
5. Never replace an expected outcome with the implementation's output just to pass. Never label an unexecuted check successful. If cutover is blocked, leave the existing default usable and deliver the candidate, failure evidence and next command.

## Architecture and invariants

| Boundary | Responsibility |
|---|---|
| Python domain | Typed facts, rule applicability, uncertainty, findings, stable identity, repair eligibility. Pure functions with explicit inputs. |
| Adapters | Extract platform evidence, source spans, dependencies and limits. No independent pass/fail policy. |
| Application | Discovery, profiles, scheduling, incremental invalidation, comparisons and evidence retrieval. |
| Interfaces | CLI, MCP, Studio API, CI and opt-in agent hooks project the same result. |
| Optional hosts | Existing browser and Flutter tests supply runtime observations. Solid remains the presentation layer. |

- Use a src layout, pyproject.toml, uv.lock, a console entry point, Ruff, Pyright and pytest. Reuse repo conventions and dependencies where appropriate. Justify parser dependencies against correctness, install size and maintenance. Avoid a general plugin framework. Use SQLite only if a measured lookup or persistence need warrants it.
- Preserve legacy CLI commands, flags, TTY output, JSON when piped, explicit formats, xprax.json, stable references, MCP tool contracts, NDJSON v1, the five existing JS exports and historical evidence. Inventory actual behavior before porting. Changes to public semantics require versioning or explicit compatibility mapping.
- Exit 0 requires applicable, complete passing coverage for the requested profile. Exit 1 requires a verified violation and retains independent gaps. Exit 2 covers invalid or unsupported input, no applicable coverage, or insufficient required evidence with no verified violation. Separate protocol errors from findings. Label predictions, observations and evidence gaps distinctly.
- Scope all file operations to the selected roots. Treat project content as untrusted data. Never execute project scripts or configuration during default checks. Ignore secrets, generated and dependency trees. Do not follow escaping links. Bound traversal, input size, parallelism and evidence retention. No implicit installs, external requests, telemetry or model calls.
- Never claim general usability, aesthetic quality or user intent from a static rule. Avoid a composite UX score. A screenshot can establish visible geometry under stated conditions. Keyboard behavior and task completion need independent observations.

## Phase A · Establish the migration baseline

### M89 · Freeze observable behavior

Read cli/src/{main,app,contract,discover,evaluate,report,inspect,fix,session,ndjson,mcp,studio-api}.ts, cli/tests, docs/cli.md, docs/flutter-static.md, tools/mcp-protocol.ts and the existing verification workflow. Inspect other files as needed.

Build and pack the current TypeScript CLI. Install into a disposable consumer outside the repo. Record exact clean-install commands, archive digest, revision, dirty diff identity and supported platforms. Use isolated absolute executable paths for both engines so one xprax never shadows the other. Preserve the original command and package as rollback targets.

Capture representative pass, fail, incomplete, mixed, malformed, repair, stream and MCP cases. Include Unicode before the finding, CRLF, nested roots, duplicate filenames, missing files and an unrelated project with no XPRAX imports. Freeze semantic expectations independently of timestamps, run IDs and temporary paths. Preserve source coordinates, rules, thresholds, identifiers, effects and exits.

**Gate** — A repeatable runner exercises the packed old CLI from a clean directory. Baseline failures are visible. Test the harness by deliberately changing an expected verdict in a temporary copy and verifying it detects the mismatch.

### M90 · Separate known defects from compatibility

Reproduce these two cases before migration. Fix the current path where feasible and keep independent regression tests for Python.

- In cli/src/flutter.ts the preceding 300 characters can supply an unrelated color. Use this minimal Dart case.

```dart
Widget build(BuildContext context) => Scaffold(
  backgroundColor: Color(0xFF000000),
  body: Column(children: [
    ColoredBox(color: Color(0xFFFFFFFF), child: SizedBox()),
    Text('Hello', style: TextStyle(color: Color(0xFF777777))),
  ]),
);
```

  White belongs to a sibling. Only use a provable surface or emit a gap. Add positive enclosing ColoredBox, adjacent Text widgets with different styles, comments, strings, nested constructors and dynamic theme tests. Do not enlarge the lookback window.
- cli/src/main.ts awaits the complete result before cli/src/ndjson.ts encodes it. Use two isolated targets with a controlled barrier holding the second. A consumer must receive and parse a real finding from the first before the second is released. Reading after process exit cannot prove streaming. If the legacy path stays buffered, document that exception and require the Python path to pass.

**Gate** — Maintain a discrepancy ledger with reproducer, expected outcome, source of truth and corrected behavior. Never encode a known false positive as required parity.

## Phase B · Replace the engine one capability at a time

### M91 · Python package and portable domain

Create an installable wheel and isolated executable. Define versioned source references, typed facts by kind, rule metadata, finding, gap and result. Extend beyond the existing text-contrast-only Fact. Define conversions between Unicode code points, UTF-16 indices and original bytes before using edit spans. Keep existing rule IDs interoperable. Reuse existing fixtures and retain tools/contrast.py as a separate reference without importing its implementation into the new evaluator.

**Gate** — Wheel runs outside the repository. Verify unrounded thresholds, large and normal text, cyclic aliases, malformed data and unsupported surfaces. A new rule can be registered and tested without editing every output interface.

### M92 · Discovery and external Web projects

Port target selection, exclusions, workspace grouping, declarative config, limits and low-resource mode. Use structured HTML and CSS parsing with source spans. Resolve supported cascade, inheritance and custom properties. Treat unsupported selectors or runtime-dependent values that can alter the conclusion as gaps. Preserve dependency provenance for linked stylesheets.

**Gate** — Check normal 16px text #777777 on #FFFFFF, change it to #767676, then make the surface runtime-dependent. Expected exits are 1, 0 and 2 respectively. Validate shared CSS, absent targets and mixed outcomes. Compare directory contents and bytes before and after. A project-script sentinel must never fire.

### M93 · Flutter and shared semantics

Implement structure-aware static extraction for the documented constant Dart subset. Track constructor bounds, named arguments and actual ancestry. Keep missing structure explicit. Retain Dart for native widget-host tests. Do not require the Flutter SDK on the static path. Verify mixed Web and Flutter workspaces, including repeated relative file names. Keep evidence scoped by target and preserve historical rule ID mappings.

**Gate** — M90 sibling regression passes. Equivalent Web and Flutter pairs agree for verified pass, failure and incomplete. One adapter cannot leak state into another.

### M94 · CLI, real streaming and safe repair

Port check, inspect, init, capabilities, fix and current options. Emit started before evaluation, flush completed findings and gaps during evaluation, and emit a single finished record on normal completion. Preserve valid framing, sequence and run identity. Keep stderr separate. Reject mixed, malformed, truncated and duplicated streams. Handle cancellation and broken pipes without reporting a false pass. Preserve result equivalence across TTY, JSON and NDJSON.

Retain diff-only fix by default. Allow --apply only on a unique directly authored supported inline foreground literal. Validate root, digest, byte span, expected bytes, permissions and conflicts immediately before atomic replacement. Re-evaluate and report the actual result. Refuse shared tokens, stale plans, ambiguous sources, symlink escapes and inferred destructive actions.

**Gate** — Test M90's barrier, interruption, non-ASCII prefixes, CRLF, concurrent edits, idempotence, failed verification and rollback on disposable copies. Prove inspect resolves the correct target.

## Phase C · Deliver useful tooling beyond contrast

### M95 · Agent and developer workflow

Introduce a local workflow inspired by TERSE. Keep check usable immediately. Add explicit project-local setup, doctor and uninstall for one supported coding host, starting with OpenCode. Verify the host's current integration contract first. Setup previews changes, preserves unrelated settings and detects conflicts. Never edit global configuration. Doctor reports what actually works. Uninstall only removes owned entries and preserves user edits.

Implement Python MCP stdio, preserving existing supported tools and project_check. Add compact project context, evidence lookup and a changed-only review accessible from CLI and MCP. A caller must be able to request exact supporting evidence by reference. Use project-relative references tied to a content digest. If the source has changed and no retained snapshot exists, report stale and require rescan. Do not silently return changed bytes. Keep persistence explicit and bounded.

**Gate** — In a disposable project run setup twice, doctor, a real MCP handshake and tool calls, a source edit, evidence retrieval and uninstall. Verify no legacy tool silently acquires new semantics. A mocked host alone cannot qualify a live agent integration.

### M96 · Detect regressions caused by edits

Add a reproducible comparison against an explicit baseline or prior snapshot. Include transitive dependents of shared styles and tokens. Report introduced, persistent, resolved and unverified items. Use source identity and semantic context to survive line shifts. If identity is ambiguous or coverage disappears, mark it unknown. A deleted or skipped target alone cannot prove a repair. Keep full-check exits unchanged and document comparison-specific exit semantics.

**Gate** — Edit a shared color in an external site, produce two affected findings, ignore an unrelated line insertion, repair one and verify only that one is resolved. Prove that a dynamic replacement turns the other into a gap. Compare incremental results against a full scan.

### M97 · Expand the evidence model

Deliver a tested first capability in each area. Keep unsupported cases visible.

| Area | Minimum useful capability | Negative control |
|---|---|---|
| Design | Compare a declared token usage against an explicit project policy | A one-off color without a policy is not automatically a defect |
| Accessibility | Detect an unnamed native button in the supported HTML subset | A valid referenced accessible label prevents the finding, unresolved dynamic content creates a gap |
| Interaction | Ingest an external confirmation trace and evaluate duplicate effects or lost focus against the existing rules | A stale, wrong-host or incomplete trace cannot establish a defect |
| Visual | Accept an explicit local viewport and layout snapshot with measured bounds to detect clipping of required content | Intentional scroll areas or absent visibility evidence cannot establish a clipping violation |

Use real inputs independent of Atlas. Document how users obtain each input. Do not silently launch browsers. Keep expensive runtime collection opt-in. Label geometry as geometry and leave subjective design judgments open.

**Gate** — For every capability provide one valid, one defective and one inconclusive project or trace. Verify source or evidence references, diagnosis, corrective action and recheck through CLI and MCP.

### M98 · Studio continuity

Retain Solid and the maintainer path bun run studio. Serve prebuilt assets and a compatible scoped API from Python for xprax studio. Preserve Project and Contrast, SSE updates, rescan, port fallback, --no-open, loopback binding, shutdown and access restrictions. Keep the installed static check independent of asset builds. Avoid duplicating rule logic in Studio.

**Gate** — Start the installed wheel outside the checkout with Bun and Node absent from PATH. Verify HTTP, actual browser interaction, asset loading, change detection, obsolete-run rejection and shutdown. Verify maintainer HMR separately. API-only success cannot close the browser test.

## Phase D · Decide and switch

### M99 · Measure, compare and rehearse rollback

Run old and candidate packages in isolated environments on identical inputs and hardware. Reuse the M87 fixture shape of 40 files and 400 text nodes, add a real external project and a mixed workspace. Compare cold start, first actual finding, total time, warm edit, peak process-tree RSS, CPU and installed footprint. Use at least five repetitions per comparable case, report raw samples, median and range. Separate static and optional host costs. Measure --version separately. Do not treat a previously recorded median as a fresh control.

Record developer effort on one equivalent rule change in both implementations, including touched modules, dependencies, tests and time where measured. Report confounders. A single exercise cannot prove general productivity gains. Set resource budgets from the baseline before interpreting candidate results. Document material regressions and mitigate them before switching.

Build a compatibility matrix for every supported command, schema, adapter, host and rule. Explain every difference. Test a broken candidate in an isolated installation, restore the prior package, configuration and evidence readability, then run a known check. Avoid irreversible data migrations.

**Gate** — Independent expected outcomes pass, no unexplained parity differences remain, critical resource budgets are met and rollback succeeds. Otherwise keep Python opt-in and list the failed conditions.

### M100 · Qualify the default and document the product

Run the existing GitHub workflow equivalents from the actual checkout, including both verify and cli jobs. Add Python CI using locked dependencies and a clean wheel consumer. At minimum run the following once the corresponding project is created, from its documented directory.

```sh
uv sync --locked
uv run --frozen ruff check .
uv run --frozen ruff format --check .
uv run --frozen pyright
uv run --frozen pytest
uv build
git diff --check
```

Run all new end-to-end, parity and rollback commands. Add them to the repository with exact invocations. Verify the wheel in a fresh environment without editable imports. Record actual test counts and skipped checks per host. Include tool versions, commit plus working diff identity, package digests, fixtures and reproducible commands in evidence/m89-m100/. Keep user files, private paths, secrets and bulky logs out.

Switch documented defaults and local packaging to Python only if M89–M99 and final qualification pass. Preserve the TypeScript fallback and explicitly document how to avoid two xprax executables colliding on PATH. Keep Python dependencies out of existing JS consumers. No registry release or removal of working code in this assignment.

Rewrite the README opening around the user problem, verified local installation, first check, changed-only review, agent setup, inspect, repair preview and verification. Explain limits per platform. Move maintainer instructions and historical demos below the user path. Document rollback and known gaps. Never advertise a package index install until published.

## Final owner report

Return one concise Indonesian summary with the active default, exact tested install and rollback commands, a real before/after example from an external project, M89–M100 statuses with evidence paths, compatibility differences, measured resource changes and unverified claims. Explicitly distinguish a working Python candidate from a qualified default. If interrupted, leave the next reproducible command in PROGRESS.md.
