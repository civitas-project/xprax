# Portable normal-text contrast v1

`evaluate(input)` in `interchange/evaluate.ts` accepts one [projected record](interchange.md). The Python 3 standard-library checker reads an array of those records and emits results in order. Both resolve aliases before scoring. The gradient and cycle probes deliberately bypass `project`, which cannot emit them.

```sh
python3 tools/contrast.py < fixtures/portable.json
PORTABLE_EVIDENCE=1 bun test tests/portable.test.ts
```

Each host rounds opaque sRGB channels to bytes (ties up) for the rendered pair. Only `normal` uses the unrounded contrast ratio ≥ 4.5 to pass. Other roles are incomplete. Gradient is unsupported; a cycle is invalid. These three outcomes have null ratios.

The test builds browser ESM in memory and runs it in Chromium. It compares each host with `fixtures/oracle.json` before comparing hosts. IDs, statuses, diagnostics and nulls must match exactly. Absolute ratio tolerance 1e-12 allows binary64 math differences, never threshold adjustment. An isolated rounded verdict for #777777 must be rejected. The environment flag writes commands, versions and observations to `evidence/current/portable.json` after success. Coverage is limited to JSON exchange and this evaluation; it excludes Python KDL parsing and UI equivalence.
