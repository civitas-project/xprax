# @xprax/cli

Local `xprax` command. Bun 1.4.5 or newer is the runtime.

## Install

From this checkout, build and pack, then install the tarball globally:

```sh
bun cli/build.ts
cd cli && bun pm pack --destination /tmp/xprax-cli
bun add -g /tmp/xprax-cli/xprax-cli-0.5.0-experimental.2.tgz
```

Or install it into one project: `bun add /tmp/xprax-cli/xprax-cli-0.5.0-experimental.2.tgz`.

The CLI bundles the Core code it uses. It needs no XPRAX checkout, configuration, browser download or network access for a static Web check.

## First commands

```sh
xprax --version
xprax check path/to/project
xprax check path/to/project --format json
```

Exit codes: `0` pass, `1` verified finding, `2` invalid input, unsupported target or incomplete evidence.

## Studio

`xprax studio [path]` serves the bundled Studio UI on `127.0.0.1`: a **Project** view of the CLI result (findings, gaps, limitations and live rescans) and a **Contrast** view for checking text against the active theme. `--port` picks a port, `--no-open` skips the browser. The JSON API is `/api/result`, `/api/events` (SSE), `POST /api/rescan` and `/api/capabilities`.

## Supported input

- HTML files with literal inline styles or local `<style>`/linked CSS rules, including custom properties.
- Flutter projects with a `pubspec.yaml` (static extraction covers constant text and surface colors; other cases are gaps).
- `xprax.json` from `xprax init` for target filters and exclusions.

Static analysis does not run project scripts, install dependencies or execute project code. It does not evaluate media queries, pseudo-classes, browser layout or runtime state. Colors with alpha, gradients and unresolved custom properties are reported as gaps, never guessed.

## Commands

| Command         | Purpose                                                       |
| --------------- | ------------------------------------------------------------- |
| `check [path]`  | Discover projects, evaluate them and report findings and gaps |
| `init [path]`   | Write a versioned `xprax.json` without overwriting            |
| `studio [path]` | Serve the local Studio (Project and Contrast) on loopback     |
| `mcp [path]`    | Read-only MCP stdio server for the project                    |
| `fix [path]`    | Preview a repair; `--apply` writes a unique literal fix       |
| `capabilities`  | Machine-readable command, adapter and exit summary            |
