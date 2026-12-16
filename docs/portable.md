# Portable normal-text contrast v1

`evaluate(input)` in `interchange/evaluate.ts` accepts one [projected record](interchange.md). The Python 3 standard-library checker reads an array of those records and emits results in order. Both resolve aliases before scoring. The gradient and cycle probes deliberately bypass `project`, which cannot emit them.

```sh
python3 tools/contrast.py < fixtures/portable.json
PORTABLE_EVIDENCE=1 bun test tests/portable.test.ts
```

Validate the envelope first, then both references and all tokens, including unused entries. Highest priority wins: `malformed`, `missing-reference`, `alias-cycle` (all invalid), `gradient` (unsupported), `unknown-role` (incomplete), then numeric verdict. All diagnostics have null ratios. No path or key order breaks ties. Iterative alias walks cache both colors and failures, visiting each token at most once beyond cache lookups.

Each host rounds opaque sRGB channels to bytes (ties up) for the rendered pair. Only `normal` uses the unrounded contrast ratio ≥ 4.5 to pass.

`fixtures/multifault.ts` embeds the two frozen M71 records verbatim in one JSON array and adds shared cycles, six key permutations, competing faults and a 20,000-alias chain. `M72_EVIDENCE=1 bun test tests/portable.test.ts` writes `evidence/m72/comparison.json`. Before/after rows contain case name, JavaScript result and Python result, in that order.

The test builds browser ESM in memory and runs it in Chromium. It compares each host with `fixtures/oracle.json` before comparing hosts. IDs, statuses, diagnostics and nulls must match exactly. Absolute ratio tolerance 1e-12 allows binary64 math differences, never threshold adjustment. An isolated rounded verdict for #777777 must be rejected. The environment flag writes commands, versions and observations to `evidence/current/portable.json` after success. Coverage is limited to JSON exchange and this evaluation; it excludes Python KDL parsing and UI equivalence.
