# Unified Studio design

Status: approved by the user on 2026-12-17 (option A). Working tree on `a663c97`; no commits are made in this assignment.

## Intent

Today two Studio paths exist: `xprax studio` serves a small vanilla report viewer, and `bun run studio` serves the Solid contrast editor through Vite. Users and maintainers see different things. We unify on one Solid UI served by both hosts.

## Non-goals

- No separate UI package or independent UI version. The UI ships inside the CLI at the same version; `/api/capabilities` exposes the API `schemaVersion`.
- No second Studio for headless use. `--no-open` stays a flag.
- No writes from the Studio, no shell, no arbitrary file reads, no remote service.
- No change to the frozen `artifacts/solid/XPRAX_Studio.html` benchmark; if a shared source move provably reproduces it, the checksum stays.

## Architecture

```
studio/                     one Solid UI (source of truth)
  index.html                dev entry
  src/main.tsx              App with Project and Contrast views
  src/project.tsx           reads /api/result, /api/events, POST /api/rescan
  src/contrast.tsx          existing editor functions (evaluate, suggest, theme, JSON export)
  src/api.ts                typed client and shared API types
  vite.config.ts            dev harness with API middleware

cli/src/studio.ts           Bun.serve host: serves built assets + same API
cli/build.ts                builds studio/ with Vite into cli/dist/assets
tools/studio.ts             maintainer dev entry: Vite on studio/ with API middleware
```

The API implementation is shared, not duplicated: extract a `createStudioApi({root})` from `cli/src/studio.ts` returning the current state, subscriber handling and rescan. `Bun.serve` and the Vite middleware plugin both call it. The Vite plugin runs `checkProject` in-process, so no second server is needed.

## UI

Two views in one page, selected by tabs:

- **Project**: root, scope, projects, summary, findings with rule, location, ratio, message and verification, gaps, limitations, rescan state. Live updates through SSE. A Rescan button posts to `/api/rescan`.
- **Contrast**: the existing Solid editor functions: enter a text color, evaluate against the theme surface, show pass/fail with the unrounded ratio, apply the suggested ink or restore, switch theme, export the agent JSON.

The UI reads project data only through the API. It never decides pass or fail; the CLI's evaluation result is authoritative. Contrast evaluation uses the same Core analyzer.

## Security and behavior invariants

- Loopback binding, exact asset whitelist, traversal rejection, read-only project access, watched files only.
- `--port` falls back when busy; `--no-open` suppresses the browser; a failed browser launch leaves the server usable.
- Obsolete rescans are discarded by generation. The session cache keeps static extraction only.
- Exit codes and the JSON/NDJSON CLI contract do not change.

## Build and size

`cli/build.ts` builds the UI with Vite into `cli/dist/assets` after the CLI bundle. The current CLI JS is 343,713 bytes and the Solid Studio artifact is 56,330 bytes, so expected growth is roughly 16% if the UI is similar. Record the measured before/after size in the evidence; do not claim a number before measuring.

## Acceptance

1. `xprax check` contract untouched; existing tests pass.
2. Installed `xprax studio` serves the Solid UI (`<div id="root">`) and `/api/result` returns the same projection as `check --format json`.
3. `bun run studio` serves the same UI source with HMR and a working `/api` middleware; one edit updates the page; a compile error recovers.
4. Project view shows findings, gaps, locations, limitations and rescan state; Contrast view preserves evaluate, suggest, apply, restore, theme and export.
5. Traversal, port conflict, `--no-open`, opener failure and shutdown tests pass.
6. `bun run check` and the full `bun test` suite pass.
7. README and `docs/cli.md` describe the single Studio; `examples/solid/dev.html` is removed.
