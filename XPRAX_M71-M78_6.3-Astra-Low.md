# XPRAX | Implementation protocol M71–M78

**Agent** 6.3-Astra Low · **Target** [civitas-project/xprax](https://github.com/civitas-project/xprax) · **Reviewed revision** [397c81e5](https://github.com/civitas-project/xprax/tree/397c81e540a647f3676790b145a0f165ca896064) · **Package** 0.5.0-experimental.2

## Execute this assignment

Implement, test and document one portable interaction. Fix the TypeScript/Python diagnostic mismatch first. Then compile a mock “Delete Atlas?” confirmation from KDL 2.0 into a typed, versioned interaction model. Run the same scenarios in Web and Flutter. Use their observations to detect broken relationships and explain one repair. Continue through M78 without routine approval prompts.

These milestone numbers and wire names are proposed engineering defaults. The existing Core-first plan reserves M39–M70. Preserve its open work, especially M62 real Figma host verification and the M67–M70 delivery checks. Never infer completion from numbering. If a newer checkout uses these IDs, map this work to unoccupied IDs in PROGRESS.md and preserve existing history.

**Finish line** — one KDL source, one generated JSON fixture, two native hosts, identical required outcomes, negative controls that fail for the intended reasons, and one evidence-backed recommendation. Keep the 273 development decisions separate from RC3 history. No new IDDE, component catalogue, agent runtime, external model service, ORBIT integration, deployment or public release.

## Working rules for Low reasoning

1. Inspect applicable instructions, git status, HEAD, package.json and current progress. Read only the active section and relevant symbols, callers and tests. Use available LSP or targeted search. Do not install a new orchestration or indexing stack.
2. Check what already works. Choose one observable assertion, reproduce or write a failing case, implement the smallest change and run its focused test. Batch independent reads. Serialize builds, fixture generation and evidence writers that share paths.
3. After two different fixes fail without new evidence, obtain a distinguishing observation. If blocked, preserve the failure and continue independent work. Never lower a threshold, delete a meaningful case or substitute source inspection for an executed test.
4. Keep one progress entry per milestone in PROGRESS.md with status, affected paths, actual result, evidence and next unit. On resume invalidate only evidence affected by changes. Keep raw logs out of chat. Full runs belong at baseline and final qualification.
5. Use Bun first, strict TypeScript and existing tools. Keep portable logic free of host globals. Keep Python independent. Retain Node for the existing Solid build and compatibility probes. Preserve the five existing Core exports, CLI exits, legacy MCP contracts, strict schemas, local approval boundary and RC3 files. Keep consumer projects and user changes intact. No automatic commit, push, publication or destructive action.

## M71 · Freeze the baseline and reproduce the divergence

Read docs/superpowers/plans/2026-12-16-core-first.md, docs/ses.md, docs/portable.md and .github/workflows/verify.yml. Work against the actual checkout. Protect historical evidence and generated artefacts with an isolated copy. Record the source hash, dirty inputs, OS, tool versions, lockfile and available hosts. Run the baseline commands in M78 before modifying code. Establish comparable timing and size measurements with tools/measure.mjs.

Reconcile documentation. At the reviewed commit, package.json reports experimental.2, while PROGRESS.md leads with experimental.1. Preserve the earlier 55-test snapshot as history. The SES report records 62 tests and 678 assertions. Only report new counts from actual runs. Map existing open checks to evidence or explicit gaps.

Feed this raw v1 object directly to interchange/evaluate.ts and as a one-item JSON array to tools/contrast.py. Bypass project(), which rejects such input before evaluation. Preserve the transmitted key order. Do not first parse and reserialize the shared bytes through JavaScript.

```json
{
  "version": 1,
  "text": {"id":"multi","kind":"text","role":"normal","foreground":"ink","background":"paper"},
  "tokens": {
    "ink": {"type":"color","value":[0,0,0]},
    "paper": {"type":"color","value":[1,1,1]},
    "2": {"type":"gradient"},
    "1": {"type":"color","value":"1"}
  }
}
```

**Expected baseline observation.** JavaScript visits integer-like keys in numeric order and reports invalid / alias-cycle. Python visits the supplied order and reports unsupported / gradient. The foreground and background themselves resolve correctly. The discrepancy occurs during validation of additional tokens. Repeat with the last two entries swapped. Preserve raw bytes and both outputs. If already fixed, identify the responsible change and retain a regression case.

**Gate** — baseline results and missing prerequisites are explicit. Reproduction uses both real evaluators and the original seven controls.

## M72 · Define deterministic diagnostic precedence

Edit interchange/evaluate.ts, tools/contrast.py, docs/portable.md and tests/portable.test.ts. Keep the original seven fixtures and oracle unchanged. Add a separate multi-fault fixture set. The current comparison helper assumes seven entries. Retain that original count assertion and derive the extra suite length from its own oracle.

- Preserve v1 whole-record validation, including unused entries. Check envelope validity before examining tokens. For simultaneous faults use this proposed precedence, highest first — malformed, missing-reference, alias-cycle, gradient, unknown-role, numeric verdict. Respect a pre-existing documented contract if one is found and record the difference.
- Select the highest-priority diagnostic across branches. Never use iteration order as a tie-break. If paths are exposed, use a documented cross-host ordering such as UTF-8 byte order for valid Unicode. Keep diagnostic identity independent of translated text.
- Preserve statuses invalid, unsupported, incomplete, fail and pass. Non-numeric outcomes carry a null ratio. Keep the unrounded 4.5 threshold and existing 1e-12 ratio tolerance for comparison only.
- Use bounded, cycle-safe traversal with memoised outcomes. Avoid repeated full walks from each alias. Avoid recursion proportional to untrusted chain depth. Keep the Python evaluator independent of TypeScript.
- Test the exact M71 input, reversals, nonnumeric keys, overlapping cycles, a missing target plus gradient, malformed data plus unknown role, and a valid long alias chain. Exercise permutations of a small fixed map. Pass identical bytes to both hosts. Retain the premature-rounding negative control.

**Gate** — the supplied multi-fault input always yields invalid / alias-cycle / null, regardless of ordering. The seven existing cases still match the independent oracle. Run bun test tests/portable.test.ts and the Python checker directly. Record baseline and corrected outputs side by side.

## M73 · Add one typed interaction contract

Read docs/interchange.md, interchange/index.ts, packages/dialog.ts and packages/operation.ts. Reuse the existing KDL 2.0 parser and source-span conventions. Add a separate interaction profile with a version discriminator. Preserve existing text projection, token round trip, catalogue v1 and hashes. Avoid a new DSL engine.

Illustrative KDL fixture, to be parsed and tested during implementation:

```kdl
version 1
confirmation "delete.atlas" {
    title "Delete Atlas?"
    target "project.atlas"
    intent "delete"
    reversible #false
    trigger "delete.open"
    initial-focus "cancel"
    action "cancel" label="Cancel" effect="dismiss"
    action "confirm" label="Delete Atlas" effect="submit"
    feedback "operation.status"
}
```

Define stable identity, parent-child structure, action references, accessible labels, intent, target, reversibility, initial focus and operation feedback. Represent visibility separately from operation state. Encode allowed transitions and effects once in the shared profile. Use declarative data only. Adapters map recognised effects to local mock callbacks. Never execute source-provided scripts or delete real data.

Generate JSON plus a separate origin map with source location and explicit, inferred or unknown provenance. Unknown destructive semantics must block execution. Validate duplicate fields and IDs, missing references, unsupported versions, invalid effects, unreachable states and multiple submission paths. Allow a recoverable retry cycle. Preserve meaningful action order and deterministic serialization. Give both hosts the same generated bytes with a shared digest.

**Gate** — valid KDL compiles twice identically. Invalid fixtures identify a stable code, source and element. Existing v1 documents still pass. Changing a label preserves IDs. Changing an effect invalidates dependent evidence.

## M74 · Bind the Web reference

Use packages/dialog.ts and packages/operation.ts instead of duplicating their state machines. Keep native dialog semantics and the current controlled/uncontrolled behaviour. Add a minimal fixture page or reuse the Solid demo. Keep styling and application effects out of the portable model.

**M74 and M75 share this oracle.** Write it independently of adapter output. Use a controllable fake operation, avoiding sleep-based races. Exercise every row through actual user-facing controls.

| Case | Action | Required observable result |
|---|---|---|
| C01 | Open | Correct accessible name and target, initial focus on Cancel where supported, zero submissions |
| C02 | Cancel or dismiss before confirmation | Closed, zero submissions, logical focus return |
| C03 | Confirm twice while pending | One attempt, pending feedback, no duplicate effect |
| C04 | Fail, then retry explicitly | Failure announced, one new attempt, successful completion |
| C05 | Deliver a stale callback during retry | Current attempt and displayed status unchanged |
| C06 | Close while pending | Close never claims cancellation. Final result remains available outside the dialog |
| C07 | Reopen after completion | No automatic submission or stale feedback for a fresh task |
| C08 | Remove trigger and dismiss | Logical fallback remains reachable without focus loss |

Emit normalized events containing case, stable element ID, action, visibility, operation state, attempt number, effect count and feedback category. Keep host details in underlying observations. Verify state, effects, required ordering and final outcome. Do not compare raw event timing or require pixel identity.

**Gate** — Playwright executes the eight cases on Chromium, Firefox and WebKit where available. Retain keyboard, pointer, Tab containment, Escape, theme and axe checks. Capture failures per actual browser. Do not infer manual screen-reader results.

## M75 · Bind Flutter independently

Inspect adapters/flutter/lib/xprax_flutter.dart and its tests. Keep parseCatalog intact. Add a narrow typed decoder and native confirmation widget using existing Flutter controls and semantics. Reuse the JSON fixture from M73, never a separately hand-edited copy. Verify its digest before testing. No web view or embedded JavaScript evaluator.

Exercise C01–C08 using Flutter widget tests. Test actual semantics, actions, pending feedback, keyboard focus where supported and platform dismissal. Record unsupported host capabilities explicitly. Map native events to the same semantic trace. A widget test verifies the Flutter test host only. It does not establish behaviour on a physical phone.

**Gate** — flutter analyze and flutter test pass in adapters/flutter. Compare each host to the oracle first, then compare normalized traces across hosts. A missing required host is blocked. A deliberately doubled submission in a temporary test double must be detected. Restore the clean path.

## M76 · Analyse relationships across elements

Extend the existing target registry and analyzer additively. Validate graph structure statically and behaviour through observed traces. Keep the evidence for a predicted risk distinct from an actual execution defect.

| Rule | Negative control | Evidence |
|---|---|---|
| CONF-01 | Trigger points to absent confirmation | Source reference and missing ID |
| CONF-02 | Cancel can reach submit | Action path and observed effect count when executable |
| CONF-03 | Pending state permits re-entry | Attempt trace with duplicate effect |
| CONF-04 | Feedback references another operation | Mismatched target or attempt ID |
| CONF-05 | Dismissal leaves no usable return path | Host focus observation with missing trigger |

Reject invalid inputs safely. Use injected traces or isolated test doubles for defects that cannot pass the compiler. Never weaken validation to manufacture a failing live UI. Return rule ID/version, affected IDs, expected and observed facts, path, severity rationale, evidence reference and limitations. A missing observation is incomplete, never clean.

**Gate** — each seeded defect produces its intended finding, the valid fixture stays clean and unrelated Dialog or contrast evidence cannot satisfy confirmation rules. CLI and MCP expose the result through the existing review conventions. Preserve legacy tool names and shapes.

## M77 · Implement one evidence-based recommendation

Use CONF-03 only. Given a duplicate submission trace, distinguish an absent pending guard from duplicate event binding. Inspect one activation with two handler invocations versus two activations during a single attempt. Where the evidence cannot distinguish causes, retain both hypotheses and identify the next discriminating check.

Return a compact report with observation, relevant RC3 concepts, competing causes, evidence for and against each, proposed repair, regression risk and verification result. Resolve concept IDs against RC3. Reuse existing operation guards and lifecycle cleanup. Explicitly label candidate repairs. Keep recommendation generation deterministic. No model calls, automatic edits to user projects or MCP approval powers.

**Gate** — one fixture per cause plus one ambiguous trace. For each known cause show the isolated failure before repair and passing C03 after repair. Rerun C02, C04 and C05 to detect regressions. The ambiguous case must not claim a confirmed cause. Do not claim improved human experience from a technical test.

## M78 · Qualify the actual result

Run the current CI sequence and include the new tests. Use isolated outputs for historical checksums. Compare generated JSON before updating a tracked fixture. Separate intentional changes from unexplained drift. Do not regenerate expected answers or checksums merely to clear failures.

```sh
bun install --frozen-lockfile
bun run check
bun run core
bun run build
bun test
bun run qualify
bun tools/measure.mjs
python3 tools/contrast.py < fixtures/portable.json
(cd adapters/flutter && flutter pub get && flutter analyze && flutter test)
```

Install missing browser binaries using the approved project setup. Verify the independent Core build without Node in PATH where supported. Repeat the existing local tarball, Bun/Node export, strict NodeNext consumer and artefact integrity checks. Ensure CI checks the cross-host trace comparison after both hosts produce observations. A successful Dialog qualification alone does not cover the new interaction.

Record source and generated-input digests, rule versions, host versions, commands, expected/executed case counts, observed outcomes and relative evidence paths. Compare size, cold/warm latency and memory against comparable M71 measurements. State sample counts and limitations. Report regressions against existing project budgets. Preserve failed runs and verify that stale, interrupted or missing evidence cannot qualify the latest build.

Report separate verdicts for legacy compatibility, portable diagnostics, interaction compilation, Web, Flutter, cross-host parity, relationship analysis and recommendation quality. Record open M62 and M67–M70 items independently. Simulated Figma tests cannot qualify the native host. No stable release or scientific claim follows from passing this scope.

## Final response

Use one concise report. Distinguish measured facts, missing evidence and deferred scope.

```text
M71–M78 | complete / partial / blocked
Baseline and final revision or worktree fingerprint:
Diagnostic reproducer before and after:
Profile | passed / required | failed / blocked | evidence
Cross-host differences and negative controls:
Performance deltas and compatibility:
Changed paths and reproduction commands:
Open gates, including prior milestones:
```

Start now at M71. Finish all eligible implementation and verification before returning the report.
