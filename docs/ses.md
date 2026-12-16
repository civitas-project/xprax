# Engineering decisions for 0.5.0-experimental.2

XPRAX adopts selected rules from [SES e131352](https://github.com/dzul-x64/software-engineering-standard/tree/e131352e05229ac6fe1449ef3596ed0d35650d9a). This is a local profile, not certification.

## Boundaries and ownership

One modular monolith uses `package.json` for version identity, including the MCP handshake. Core exports remain independent of Solid, Flutter and Figma. Adapters consume the resolved catalogue. Release them with the same source revision. The private tarball distributes only Core. The SES frontend and schema-validation decisions remain unresolved. Solid and Ajv are retained provisionally under [the local selection record](software-selection.md), based on local browser and schema tests, not on an upstream approval. Panda CSS remains a local choice. No new runtime dependency.

`context` returns detached rules and evidence. Sort keys are computed once per row. The CLI distinguishes failure (1) from incomplete or invalid input (2). MCP starts a fresh CLI for each dialog review to avoid stale rule definitions. Agents may propose changes; only local approval may replace a file. Keep project data and credentials out of diagnostics.

The qualifier and token writer own their directory locks and temporary files. Release on every exit path. Reject invalid UTF-8 and recheck file targets before replacement. Only cooperating local writers are supported. See [evidence](evidence.md) and [token interchange](interchange.md).

## Verification and delivery

[CI](../.github/workflows/verify.yml) uses read-only repository permissions, pinned actions and frozen Bun resolution. Run the same checks before release. Compare artefact checksums, restore the previous revision and rebuild if qualification fails. Keep historical runs. Test Figma Desktop separately before a stable tag.

[Tests](../evidence/ses/suite.xml) cover rule mutation, evidence ordering, MCP identity, stale dialog events, backup errors, lock ownership, failed writes and Figma creation failures. [Qualification](../evidence/ses/run.json) covers browser observations. Flutter tests also reject malformed token paths.

`bun tools/measure.mjs` compares [8b1dd21](../evidence/ses/ses-before.json) and [the updated build](../evidence/ses/after.json). Syntax and whitespace minification reduced Core JS and declaration bytes from 266,948 to 195,894. Five-sample cold medians were 511.60 and 269.39 ms; warm medians were 0.256 and 0.174 ms. Peak RSS rose from 99,780 to 100,256 KiB. Earlier cold measurements were around 264 ms. Machine load varied, so these figures do not establish a general speed-up. Rendering, MCP latency and long-term memory retention were not profiled separately.
