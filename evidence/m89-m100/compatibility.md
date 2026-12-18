# M99 compatibility matrix and resource budgets

Baseline: TypeScript CLI `@xprax/cli 0.5.0-experimental.2` packed from
`1c0a14f` (rollback target). Candidate: Python wheel `xprax 0.6.0.dev0`.
Parity evidence: [parity.py](parity.py) over the frozen M89 baseline
([baseline/expected.json](baseline/expected.json)) and the Python test suite.

## Difference classes

| Class | Meaning | Handling |
|---|---|---|
| same | Identical observable semantics | Required by the parity runner |
| additive | New output or tool that old consumers can ignore | Listed, old entries unchanged |
| corrected | Old behavior was a defect (M90) | Regression test + discrepancy ledger |
| coordinate | Same effect expressed in another address space | Proven equivalent, documented |
| gap | Candidate does not provide the old capability | Explicit error, never silent |

## Commands

| Command | Baseline | Candidate | Class | Difference |
|---|---|---|---|---|
| `check [path]` | human/json/ndjson, exits 0/1/2 | same | same | Baseline cases match; NDJSON now streams in both (M90). |
| `check --target` | id/kind/root prefix | same | same | Ambiguous and absent targets are exit 2 with the same messages. |
| `check --low-resource` | serial adapter pool | same | same | Python bounds the thread pool to one. |
| `inspect <ref> [path]` | id, prefix or rule id | same | same | Ambiguous references are rejected identically. |
| `fix [path]` / `--apply` | diff preview, guarded write | same | same | Candidate ranges are byte offsets; baseline UTF-16 (coordinate). |
| `studio [path]` | Bun host of the Solid UI | Python host of the same assets | same | Same API document; version string differs. |
| `mcp [path]` | 8 legacy tools + `project_check` | same + 7 additive tools | additive | `project_context`, `evidence_lookup`, `changed_only_review`, `design_check`, `a11y_check`, `interaction_check`, `visual_check`. Legacy schemas byte-compared. |
| `init [path]` | `xprax.json` v1, never overwrites | same | same | Same file and message. |
| `capabilities` | document v1 | same shape | additive | Candidate lists the new commands; adapters are `web`, `flutter`. |
| `help`, `--version` | text, version | same shape | same | Version value differs (`0.5.0-experimental.2` vs `0.6.0.dev0`). |
| `context`, `baseline`, `compare`, `review`, `evidence`, `design`, `a11y`, `interaction`, `visual`, `setup`, `doctor`, `uninstall` | absent | new | additive | New commands; documented in the README. |

## Schemas

| Schema | Version | Class | Note |
|---|---|---|---|
| Evaluation result (`schemaVersion`) | 1 | same | Same keys and camelCase names; `run.target` is omitted when no target is selected, as JSON.stringify did. |
| Finding / Gap | 1 | same | Same fields, ids and exit derivation. |
| NDJSON stream | 1 | same | `started`, `finding`, `gap`, `progress`, `finished`; monotonic `seq`; one `finished`. |
| Studio API (`/api/result`, `/api/events`, `/api/rescan`, `/api/capabilities`) | 1 | same | Version field differs; candidate binds loopback and whitelists the same three assets. |
| MCP JSON-RPC | `2025-06-18` handshake | same | Same initialize/ping/tools list/call envelopes and error codes. |
| `xprax.json` | 1 | same | `targets`, `exclude`, unknown keys rejected. |
| Baseline snapshot | 1 | additive | Candidate-only, portable (no root, run id or timestamp). |
| Evidence snapshot | 1 | additive | Candidate-only, `.xprax/evidence/`, bounded to five files. |
| Dart trace / visual snapshot | 1 | additive | Explicit external inputs, never collected silently. |

## Adapters and hosts

| Adapter/host | Baseline | Candidate | Class | Note |
|---|---|---|---|---|
| Web (HTML, inline/linked CSS) | parse5 | stdlib HTML tree + tinycss2 | same | Same supported subset; candidate reports unsupported CSS as a gap instead of dropping it silently. |
| Flutter (Dart under `lib/`) | 300-char lookback | structure-aware spans | corrected | M90 sibling defect fixed in both; candidate uses real ancestry. |
| Browser/Flutter widget hosts | existing adapters | unchanged | same | Out of the candidate's static path. |
| Bun runtime | required by the baseline CLI | not required | same | Candidate runs with Bun and Node absent from PATH. |
| OpenCode MCP config | manual | `setup`/`doctor`/`uninstall` under `mcp.servers` | additive | Project-local only; global config is never edited. |

## Rules

| Rule id | Baseline | Candidate | Class |
|---|---|---|---|
| `web.text-contrast` | yes | yes, same id/version | same |
| `flutter.text-contrast` (gap id) | yes | yes | same |
| Flutter facts' finding id | uses `web.text-contrast` | same historical mapping | same |
| `design.token-policy` | no | yes, v1 | additive |
| `a11y.accessible-name` | no | yes, v1 | additive |
| `interaction.effects` | no | yes, v1 | additive |
| `visual.clipping` | no | yes, v1 | additive |

## Developer effort (one exercise, not a productivity proof)

Adding one equivalent rule (the text-contrast threshold):

| | TypeScript baseline | Python candidate |
|---|---|---|
| Modules touched | `cli/src/contract.ts` (Fact union), `evaluate.ts`, `registry.ts`, `report.ts`, `ndjson.ts`, `studio-api.ts`, `mcp.ts`, plus tests | `rules.py` (RuleMeta registration + dispatch) and a test; `Finding.to_dict` and every output interface read the same result generically |
| Dependencies | parse5, Bun runtime | tinycss2, stdlib |
| Tests | 42 CLI tests across 10 files | 82 pytest tests |
| Time | Not instrumented; module count and test count are the measured proxies |

Confounders: the Python candidate was written after reading the TypeScript
implementation, the parity harness already existed, and one exercise cannot
prove a general productivity gain.

## Known gaps and limits

- `propose_tokens` is advertised with its legacy schema but the candidate
  returns an explicit `isError` limitation: porting the KDL/DTCG interchange is
  outstanding. It never pretends to succeed.
- Repair ranges are byte offsets in the candidate (documented domain contract)
  and UTF-16 indices in the baseline; both resolve to the same literal.
- The candidate adds a CSS limitation gap when a stylesheet contains at-rules
  or selectors the evaluator does not support; the baseline silently ignored
  them. This can change exit 0 to exit 2 on such projects, intentionally.
- Windows and macOS are not verified; Linux x86_64 is tested.
- Figma Desktop, Rust, remote services and a public registry release remain out
  of scope.

## Resource budgets (declared before the final measurement run)

Budgets come from the TypeScript baseline medians in
[resources.json](resources.json) and apply per case:

| Metric | Budget | Rationale |
|---|---|---|
| Total check wall time | ≤ 3× baseline median and ≤ 1500 ms | Keeps an interactive static check; Python startup is a known cost. |
| First finding | ≤ 1000 ms | Agent feedback must arrive promptly. |
| Warm edit rerun | ≤ 3× baseline warm median | Same interactive bound. |
| Peak process RSS | ≤ baseline median | The candidate should not need more memory. |
| `--version` | ≤ 250 ms | Fast capability probe. |
| Installed footprint | reported, not budgeted | Baseline excludes the Bun runtime, candidate excludes the interpreter: not comparable. |

Material regression: total wall time is roughly 2× the Bun baseline. It is
within the declared 3× budget and offset by lower RSS; it is documented rather
than hidden.
