# M38 local qualification

Baseline `8f24f6194aea29f364cca72c04a349126cb0a33a` plus the two supplied instructions ([hashes and results](../evidence/m31/baseline.json)). Final SHA-256 `ccb6ffbb8724a2427c9f02f3f6b793ba8a47b1f0f8424731bed76e8acffc9d90` identifies [52 source, fixture, test and build input digests](../evidence/m38/source.json). Separate clean copies excluded caches and secrets. A server restart removed the first temporary M38 copy before results could be retained. The replacement matched the manifest. Historical evidence matched Git and all 31 RC3 checksums passed.

## Profiles

[Commands and exits](../evidence/m38/commands.json) and [JUnit test names](../evidence/m38/suite.xml) cover 43 tests and 546 assertions. Counts below overlap. Run the sequence below in a fresh checkout with the browsers in README installed.

| Profile | Executed / required | Result and scope |
|---|---:|---|
| Legacy Dialog | 57/57 twice | Pass. [First](../evidence/m38/run-1.json) and [second](../evidence/m38/run-2.json) matched after removing run number and sorting by ID. [Case matrix](evidence.md) includes shared Studio theme checks. |
| Evidence integrity | 9/9 tests | Pass. `evidence`, `targets`, `context` suites. Local trusted files, manual stale lock recovery. |
| Token round trip | 8/8 tests | Pass. `interchange`, `tokens`. Only the [documented subset](interchange.md). Raw preview rejects duplicate JSON keys. |
| Portable contrast | 14/14 observations | Pass. Seven cases each in Chromium and Python 3.14.10. [Results and mutant](../evidence/m38/portable.json). JSON only. |
| Interface parity | 8/8 tests | Pass. `parity`, `mcp`, `studio`. Chromium compared two pairs with CLI and MCP stdio. Three browsers tested editing. |

```sh
bun install --frozen-lockfile
bun run check
bun run build
PORTABLE_EVIDENCE=1 bun test --reporter=junit --reporter-outfile=suite.xml
bun run qualify
bun tools/hosts.mjs
node tools/hosts.mjs
bun tools/cli.ts check dialog
bun run qualify
bun tools/measure.mjs
```

The last command packs and installs Core outside the workspace, exercises all five exports in Bun and Node, then compiles the consumer with strict NodeNext. `bun run core` works without Node on PATH. Aggregate builds still use Node. The parser is a development dependency; see [MIT notice](interchange.md) and [Core notices](../THIRD_PARTY_NOTICES.md). Use [v2 evidence](evidence.md) and [versioned MCP results](agent.md) for new integrations. No package publication or release approval. [SES selection remains unresolved](evaluation.md).

## Measurements

[Five samples](../evidence/m38/metrics.json) on Void Linux, same CPU as baseline. Each cold sample times a new Bun CLI process including evidence review. Each warm sample averages 1,000 in-process v1 context checks after one warm-up on historical rows. Peak RSS is the maximum warm process `maxRSS`. Deterministic commands made zero model calls by construction. No network instrumentation. M38 establishes the first portable and interface comparison results.

| Metric | M31 | M38 |
|---|---:|---:|
| Core JS and shipped declaration bytes | 262586 | 264819 |
| Median cold ms | 324.11 | 260.62 |
| Median warm ms | 0.215 | 0.170 |
| Peak KiB | 96120 | 97604 |

The new registry and pair API add 2,233 bytes. No predeclared review threshold was crossed. Cold checks now read different records; timings do not establish general performance or UX benefits.
