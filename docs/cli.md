# Local CLI

The documented local default is now the Python CLI in `python/` (`xprax` console entry point, Python 3.12+). It implements the same commands, formats, exits, `xprax.json` and MCP contracts described here, plus `context`, `baseline`, `compare`, `review`, `evidence`, `design`, `a11y`, `interaction`, `visual`, `setup`, `doctor` and `uninstall`. The TypeScript CLI in `cli/` remains the fallback and rollback target; avoid two `xprax` executables on `PATH` by calling absolute paths or installing only one. See the repository README for verified install commands and `evidence/m89-m100/compatibility.md` for the compatibility matrix.

`cli/` is a separate package, `@xprax/cli`, with the `xprax` bin. It bundles the Core code it uses, so the installed command needs no XPRAX checkout and no network access. The private Core package and its five exports are unchanged.

## Install

From this checkout:

```sh
bun cli/build.ts
(cd cli && bun pm pack --destination /tmp/xprax-cli)
bun add -g /tmp/xprax-cli/xprax-cli-0.5.0-experimental.2.tgz
```

Per project, replace `-g` with a local `bun add /tmp/xprax-cli/xprax-cli-0.5.0-experimental.2.tgz`. Bun 1.4.5 or newer is the runtime. Cleanup: `bun remove -g @xprax/cli` and delete the tarball.

## Commands

| Command | Behavior |
|---|---|
| `xprax check [path]` | Discover projects under `path` (default `.`), evaluate them and report. |
| `xprax inspect <ref> [path]` | Explain one finding: rule, location, certainty, observed and expected, cause, consequence, gaps and verification. |
| `xprax fix [path]` | Preview guarded repairs as a diff. `--apply` writes only unique, directly authored foreground literals. |
| `xprax studio [path]` | Serve the Studio (Project and Contrast views) on `127.0.0.1`. `--port` selects a port (fallback when busy), `--no-open` suppresses the browser. |
| `xprax mcp [path]` | Read-only MCP server on stdio, scoped to the root. |
| `xprax init [path]` | Write `xprax.json` (`--target web,flutter`, `--exclude dir`). Never overwrites. |
| `xprax capabilities` | Machine-readable commands, adapters and exit codes. |

Options: `--target <id>` selects one discovered project, `--format human|json|ndjson`, `--low-resource` serializes adapter work.

## Output and exits

Default output is concise text on a TTY and one JSON document when piped. `--format json` is independent of the TTY. `--format ndjson` emits one compact UTF-8 object per line with `schemaVersion`, `runId`, a monotonic `seq`, and a `type` of `started`, `finding`, `gap`, `progress` or `finished`. A normal run has exactly one `finished` record. A consumer rejects mixed runs, missing sequences, malformed records, duplicate completion and truncated streams as incomplete. Logs and diagnostics go to stderr; stdout carries only the chosen document.

Exit `0` means every applicable check passed. Exit `1` means at least one verified finding, even when other evidence is incomplete; gaps are retained. Exit `2` covers invalid invocation or input, unsupported targets, no applicable coverage or missing required evidence without a confirmed finding.

## Supported input

- HTML files with literal inline styles, local `<style>` blocks or linked local CSS, including custom properties. The parser is parse5 with source locations.
- Flutter projects with `pubspec.yaml`; see [flutter-static.md](flutter-static.md).
- `xprax.json` schema version 1 for target filters and exclusions.

Discovery is deterministic, skips hidden directories, dependency trees, `dist`, `build` and `.dart_tool`, detects symlink cycles, and never executes project scripts. Checks are read-only: source bytes and directory entries are unchanged, and a `postinstall` sentinel never runs.

## Studio

There is one Studio UI in `studio/`, a Solid app with two tabs. **Project** shows root, scope, projects, summary, findings (rule, location, ratio, message, verification), gaps, limitations and rescan state, with live SSE updates and a Rescan button. **Contrast** keeps the text/surface editor: a HEX text color, pass/fail with the unrounded ratio, suggested ink, restore, theme switch and the agent JSON export. The UI reads project data only through the API and never decides pass or fail itself; the CLI evaluation is authoritative.

Two hosts serve that one UI:

- `xprax studio [path]` from the packed CLI serves the built assets and the API on loopback. `--port` selects a port (fallback when busy) and `--no-open` suppresses the browser.
- `bun run studio [path]` is the maintainer dev harness: Panda generation plus Vite with Solid HMR, source maps, the compile-error overlay and the same API middleware. It checks the current directory unless a path is given.

Both hosts share `createStudioApi({root})` from `cli/src/studio-api.ts`; the Vite plugin runs it in-process through its own middleware, so there is no second server. The API is `/api/result`, `/api/events` (SSE), `POST /api/rescan` and `/api/capabilities` (`{schemaVersion, api, version}`), with `cache-control: no-store` on JSON responses. Both hosts bind loopback, reject traversal and keep diagnostics scoped to the project. The installed Bun host serves an exact whitelist of the three built assets; the Vite dev harness serves source modules and never exposes the checked project tree over HTTP. Neither has a shell, arbitrary file reader or source-writing endpoint. File watchers follow every input the adapter read, keep the session cache to static extraction and discard obsolete rescans.

## Repair safety

`fix` previews a diff and changes nothing. `--apply` only accepts a unique `color` literal in a supported inline HTML style. It rechecks the source digest, range, root scope and expected text immediately before an atomic replacement that preserves other bytes and the file mode. It refuses ambiguity, shared tokens, conflicting edits, symlink escapes, unsupported effects and stale plans, then re-evaluates the project.

## Resources

`bun cli/measure.ts` reports cold start, first finding, total evaluation, incremental rerun, peak RSS and CPU with raw samples, hardware, runtime, fixture size and repeats. `--low-resource` bounds adapter concurrency to one. The in-memory session cache stores static extraction only, keyed by adapter and rule version, configuration and the content hashes of every file the adapter read; changes, renames, deletions and configuration edits miss. Runtime evidence is never cached.

## Privacy and limits

Everything runs locally; the CLI uploads nothing and installs nothing. Static analysis does not evaluate browser layout, cascade layers, media queries, pseudo-classes, animations or runtime state. External stylesheets and web fonts are not fetched. Alpha colors and gradients become gaps, never guesses. Deferred: a runtime-free standalone binary, public adapter SDK, registry publication and any remote service.
