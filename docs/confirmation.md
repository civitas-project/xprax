# Atlas confirmation profile v1

`compile(source)` in `interchange/interaction.ts` parses one KDL 2 document with the existing parser and returns a typed model plus an origin map. `bun tools/atlas.ts` writes `fixtures/atlas.json`, `fixtures/atlas-origins.json` and `fixtures/atlas.sha256`; it refuses drift unless run with `--write`. Compare the new JSON with the tracked fixture before regenerating.

The model is declarative data. It has a version, stable element IDs, trigger, target, intent, reversibility, initial focus, ordered actions and feedback reference. Visibility and operation state are separate fields. `transitions` is the only source of allowed state changes. Unknown destructive semantics, duplicate fields or IDs, missing references, unsupported versions, invalid effects, unreachable focus and multiple submission paths are rejected with a stable code and source line. Adapters map `dismiss` and `submit` to local callbacks; nothing executes scripts or deletes data.

## Cross-host evidence

`fixtures/atlas-oracle.json` is written independently of adapter output. Each row is `[case, element id, action, visible, state, attempt, effect count, feedback]`.

| Case | Required outcome |
|---|---|
| C01 | Named dialog, target shown, initial focus on Cancel where supported, zero submissions |
| C02 | Cancel closes with zero submissions and focus returns |
| C03 | A second activation while pending adds no attempt or effect |
| C04 | Failure is announced; explicit retry starts one new attempt; success completes |
| C05 | A stale result during retry changes nothing |
| C06 | Closing while pending is not cancellation; the result stays available outside |
| C07 | Reopening after completion starts a fresh task |
| C08 | With the trigger removed, dismissal restores focus to the fallback |

Web evidence comes from `tests/atlas.test.ts` on Chromium, Firefox and WebKit, including Tab containment, Escape, both themes and axe. Flutter evidence comes from `adapters/flutter/test/atlas_test.dart` using the same fixture after verifying its digest; it records initial focus, barrier dismissal and semantics. A widget test covers the Flutter test host only, not a phone, and it cannot infer screen-reader output.

`bun tools/cli.ts check confirmation` reads `evidence/current/atlas/<host>.json`. A stale run, changed digest, interrupted write or missing details blocks the host. Rows are compared with the oracle before any finding is reported.

## Relationship rules

The `confirmation` target registers CONF-01 to CONF-05 in `specification/records.ts`. `analyse(model, rows, fallback, evidence)` in `interchange/relationships.ts` separates predicted graph defects from observed execution defects.

| Rule | Negative control | Finding |
|---|---|---|
| CONF-01 | Trigger points to an absent confirmation | Source reference and missing ID |
| CONF-02 | Cancel can reach submit | Action path and effect count |
| CONF-03 | Pending state permits re-entry | Attempt trace with duplicate effect |
| CONF-04 | Feedback references another operation | Mismatched target |
| CONF-05 | Dismissal leaves no usable return path | Missing fallback focus observation |

A missing observation is `incomplete`, never clean. Dialog or contrast evidence cannot satisfy these rules because the target registry filters by applicability.

## CONF-03 recommendation

`recommend(before, after?)` in `interchange/repair.ts` keeps both causes open unless counts separate them:

- One activation with two handler invocations indicates duplicate event binding.
- Two activations with one handler each indicates an absent pending guard.

A duplicate effect count alone is ambiguous and returns `unknown` with the next discriminating check: count activations and handler invocations in one attempt. The recommendation is deterministic, makes no model calls and edits nothing. `packages/operation.ts` already ignores starts while pending and settles only the current attempt; the widget must also avoid binding the same listener twice.

The fixture tests verify C03 after each known repair and rerun C02, C04 and C05. They do not claim improved human experience.
