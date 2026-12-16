# Read-only dialog tools in OpenCode

From the repository root, enable the local MCP server for one process:

```sh
OPENCODE_CONFIG_CONTENT='{"mcp":{"xprax":{"type":"local","command":["bun","tools/mcp.ts"],"enabled":true}}}' opencode --standalone
```

Check `xprax` in `/mcp` before calling either tool. Standalone mode avoids reusing a background service with different settings. To check the inline configuration separately, append `debug config` to the command. Try:

> Use xprax_dialog_context to report exit, artifact and gaps. Then call xprax_contrast with text #777777 and surface #FFFFFF. Report ratio and pass. Do not edit files.

`dialog_context` accepts no arguments. Each call runs `bun tools/cli.ts context dialog` and returns its JSON as text. Treat exit 1 (failures) and 2 (incomplete evidence) as review results. Missing or invalid CLI output is a tool error. See [evidence review](context.md). `contrast` uses the analyzer's 4.5:1 threshold for opaque `#RRGGBB` colors. Neither tool collects evidence or changes files. The agent may send tool results to its model provider.

Run `bun test tests/mcp.test.ts` for a local stdio round trip without a model.

`text_contrast_v1` takes the same two colour strings as `contrast`. It returns Studio's `evaluation` including rule version, normalised pair identity, observed ratio, threshold, verdict, diagnostic and gaps. A failing design returns `isError:false`. The legacy `contrast` response remains limited to `ratio`, `minimum`, `pass`. Neither accepts paths. CLI equivalent: `bun tools/cli.ts check text-contrast fixtures/pair.json`. Use a local JSON object with only `text` and `surface`. Missing fixture returns 2. Studio previews a passing alternative; only **Gunakan** applies it. Identity fit remains unknown.
