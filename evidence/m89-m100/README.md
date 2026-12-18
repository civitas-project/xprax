# Evidence · M89–M100

| Path | Contents |
|---|---|
| `baseline/runner.py` | Repeatable semantic baseline runner for any installed `xprax`. |
| `baseline/expected.json` | Frozen normalized outcomes from the packed TypeScript baseline. Never rewritten implicitly. |
| `baseline/manifest.json` | Revision, dirty identity, archive digest, install commands, platforms, cases. |
| `parity.py` | Baseline-vs-candidate comparison with narrowly normalized differences. |
| `discrepancies.md` | M90 ledger: reproducer, expected outcome, source of truth, corrected behavior. |
| `measure.py`, `resources.json` | Five repetitions per case for both engines: raw samples, medians and ranges. |
| `compatibility.md` | Command/schema/adapter/host/rule matrix, budgets and known gaps. |
| `rollback.py`, `rollback.json` | Broken candidate, restored prior package, known check, evidence readability. |
| `studio-browser.mjs`, `studio/browser.json`, `studio/browser.png` | Installed wheel Studio driven by a real Chromium: tabs, contrast, SSE change detection, rescan, shutdown. |
| `maintainer-hmr.mjs`, `studio/hmr.json` | Vite maintainer harness: HMR client, transformed modules, live DOM update, source restored. |
| `final-gates.sh`, `final-gates.log` | Every command run on the final tree with its result. |

Reproduce from the repository root:

```sh
python3 evidence/m89-m100/baseline/runner.py --xprax <install>/bin/xprax --self-test
python3 evidence/m89-m100/parity.py --typescript <ts-install> --python <py-install>
python3 evidence/m89-m100/measure.py
python3 evidence/m89-m100/rollback.py
bun evidence/m89-m100/studio-browser.mjs
bun evidence/m89-m100/maintainer-hmr.mjs
bash evidence/m89-m100/final-gates.sh
```

No private paths, secrets or bulky logs are stored: the external project is
labelled `<EXTERNAL_PROJECT_A>` and install roots under `/tmp/opencode` are
disposable.
