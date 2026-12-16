# Software selection record

This is XPRAX's local record under [SSS 0.2](https://github.com/dzul-x64/software-engineering-standard/blob/e131352e05229ac6fe1449ef3596ed0d35650d9a/software-selection-standard/specification/SSS.md). It is not an upstream registry entry and no candidate here is approved.

## Profile (SSS-01)

- **Capability:** accessible dialog primitives, token resolution, contrast analysis, offline Studio UI, CLI and MCP agent integration, Flutter token adapter.
- **Workload:** local developer tooling and a browser-rendered Studio. Small KDL and JSON documents. No server deployment.
- **Environment:** Linux x86_64. Bun 1.4.5 is primary; Node 26.13.1 probes compatibility. TypeScript 7.0.2 strict. Playwright 1.66.0 with Chromium 160, Firefox 162 and WebKit 27.2. Flutter 3.50.1 with Dart 3.14.0.
- **Constraints:** private local distribution, exact pins in `bun.lock`, no new runtime dependency without a need, Core independent of frameworks, one maintainer working with agents.
- **Non-goals:** public npm release, production service level, multi-tenant operation.
- **Failure tolerance:** experimental. A wrong colour or blocked dialog is recoverable. No destructive default and no credential handling in Core.
- **Dependency policy:** prefer native facilities; one UI framework, one CSS engine, one schema validator, one KDL parser.
- **Risk level:** low to moderate.

## Discovery (SSS-02)

The SES TypeScript registry was read at revision `e131352` on 2026-12-16. Packages were discovered through the npm ecosystem, the registry's candidate entries and Flutter's SDK packages. Unknowns: no survey of alternative CSS engines or KDL parsers, and the Dart registry was not surveyed. Discovery is incomplete.

## Components

Versions are exact from `bun.lock` and `adapters/flutter/pubspec.yaml`. Gate words: pass, unknown or not-evaluated.

| Component | Registry category | Version | Correctness | Security | License | Compatibility | Maintainability |
|---|---|---|---|---|---|---|---|
| Bun runtime | async-runtime | 1.4.5 | pass: all Bun tests | pass: audit below | pass | pass | unknown |
| Node.js | async-runtime | 26.13.1 | pass: export probes | pass: audit below | pass | pass: probes and NodeNext | unknown |
| solid-js | frontend | 1.9.21 | pass: Studio and browser tests | pass: audit below | pass | pass: 3 browsers | unknown |
| vite and vite-plugin-solid | frontend tooling | 8.4.4 | pass: build | pass | pass | pass | unknown |
| @pandacss/dev and preset-base | none registered | 2.7.0 | pass: build and tokens | pass | pass | pass | unknown |
| ajv | schema-validation | 8.20.0 | pass: schema tests | pass | pass | pass | unknown |
| @bgotink/kdl | none registered | 0.4.2 | pass: parser tests | pass | pass | pass: Node and Bun | unknown |
| playwright | integration-environment | 1.66.0 | pass: 3 browsers | pass | pass | pass | unknown |
| axe-core | none registered | 4.14.1 | pass: no violations | pass | pass | pass | unknown |
| @biomejs/biome | static-analysis | 2.6.11 | pass: lint and format | pass | pass | pass | unknown |
| typescript | none registered | 7.0.2 | pass: strict noEmit | pass | pass | pass | unknown |
| Flutter SDK | Dart registry unscreened | 3.50.1 | pass: 5 tests | unknown: no Dart advisory check | pass: 3-clause BSD LICENSE | pass: analyze | unknown |
| material_ui, crypto | Dart registry unscreened | 1.11.1, 3.0.3 | pass: widget test | unknown: no Dart advisory check | pass: 3-clause BSD LICENSE | pass: analyze | unknown |

Evidence:

- Correctness: [final commands](../evidence/m78/commands.json), including 70 Bun tests, qualification, Python, Flutter analyze and test.
- Security: `bun audit` on 2026-12-16 checked 201 installed packages and found no known vulnerabilities in [audit.txt](../evidence/software-selection/audit.txt). This is a dated check, not a guarantee.
- License: [licenses.json](../evidence/licenses.json) for lock `21a45876`, plus [Core notices](../THIRD_PARTY_NOTICES.md). Some installed dev packages ship no notice file; the audit lists them.
- Compatibility: Bun and Node export probes, strict NodeNext, three Playwright engines, Flutter analyze.
- Maintainability: no release-history, support-window or upstream-risk review has been recorded.

## Comparative evaluation (SSS-04)

Not evaluated. No same-workload comparison exists against React or Vue for the frontend, zod or valibot for schema validation, or other CSS engines and KDL parsers. XPRAX measured only its own artifacts. Missing evidence is not a zero score, and a benchmark of one workload would not qualify a candidate.

## Decision (SSS-06, SSS-07)

Local status stays **unresolved for a general default**. The listed versions are retained provisionally for this profile because the installed code passes XPRAX's tests with current license and audit records. They are not qualified: maintainability is unknown and no comparative evidence exists. Upstream, `frontend` and `schema-validation` both say `decision_status: unresolved`; Panda CSS and the KDL parser have no registry entry.

Promotion to qualified, recommended or standard is an upstream owner decision. The SES governance policy says no maintainer is appointed and no license chosen, so XPRAX cannot promote a candidate. A registry change would need review and validation in the SES repository, not here.

## Remaining work

1. Record a discovery survey for each category, including excluded candidates and reasons.
2. Review upstream release history and support windows for maintainability.
3. Repeat `bun audit` and the license audit on each dependency change; keep the date.
4. Run a same-workload comparison before claiming any candidate is better.
5. If the SES registry is to change, open a reviewed change there with the maintainer approval record.
