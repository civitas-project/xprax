# Solid + Panda implementation plan
Goal: preserve both offline demos with independent Solid entry points, shared Core and generated Panda CSS. Execute with subagent-driven-development. No Git in workspace.

- [ ] M15: assert standalone outputs in tests/solid.test.ts; run red. Add Vite build in tools/solid.ts, generate CSS, inline JS/CSS, preserve dist.
- [ ] M16: test theme values on both pages. Map XPRAX variables in panda.config.ts. Generate styled-system and compare computed values.
- [ ] M17: run tests/example.test.ts against missing solid/index.html; add examples/solid/dialog.tsx. Verify focus, retry, teardown and remount.
- [ ] M18: run tests/studio.test.ts against missing solid/XPRAX_Studio.html; add examples/solid/studio.tsx. Verify stale exports and explicit color roundtrip.
- [ ] M19: bun install --frozen-lockfile, bun run build, bun run check, bun test; record offline requests, axe, reflow and screenshots for both themes and all browsers. Verify hosts, CLI and checksums.
- [ ] M20: compare versions, license, audit, sizes, evidence and unknowns against pinned registry. Update PROGRESS and README according to gates.

Review focus: network dependency, theme drift, stale async operation, stale download and duplicate listeners on remount.
