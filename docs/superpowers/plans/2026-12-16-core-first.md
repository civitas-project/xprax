# Core-first path to 1.0

Use existing validated token IR before building consumers. Studio-first would duplicate validation; simultaneous platform-specific models risk incompatible exports. Keep Core independent of Solid and platform SDKs. For each slice reproduce failure with Bun tests, implement, rerun targeted tests and review boundaries. Qualify integrated artifacts before release.

- [x] M39–42: validate raw DTCG and KDL, resolve aliases, export deterministic token values and provide CLI access. Reject ambiguous input.
- [x] M43–46: reusable labelled fields, validation, keyboard and theme checks.
- [x] M47–50: alpha compositing, gradient contrast bounds and explicit identity palette checks in analyzer.
- [x] M51–54: offline Studio projects, editing, persistence and validated backup/restore.
- [x] M55–58: MCP proposal, local approval, stale edit rejection and stdio integration.
- [ ] M59–62: token adapters, Flutter test, Figma plugin and host checks.
- [x] M63–66: input limits, integrity, consumer probes and benchmark comparison.
- [ ] M67–70: usage, migration, three-browser qualification and package verification. Require host evidence before stable release.
