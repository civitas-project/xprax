# Read-only MCP tools

- `alpha_contrast` → `alphaContrast(text, surface)`: composite `#RRGGBBAA` text over opaque `#RRGGBB` in encoded sRGB before scoring. No intermediate byte rounding.
- `gradient_contrast` → `gradientContrast(text, stops)`: opaque text over two or more opaque stops with continuous encoded sRGB interpolation. `lower` and `upper` bound the worst ratio. Channel extrema bound luminance; stops and luminance crossings witness low contrast. `unknown` means the bounds straddle 4.5. Other interpolation spaces and hard stops are outside this model.
- `identity_palette` → `identityPalette(color, palette)`: exact opaque hex membership ignoring case. Supply a nonempty trusted palette. Membership alone says nothing about readability.
- `propose_tokens`: supply `authority` (`kdl` or `dtcg`), `source`, `destination` and `baseDtcg` as document strings. Review the returned `output` and direction against trusted local files. The source must already contain the desired edits.

Only after human approval, run locally in Bun with trusted paths and an independently retained DTCG base:

```ts
import { approveLocal } from './tools/proposal';
await approveLocal(reviewedProposal, sourcePath, destinationPath, baseDtcg, 'approve');
```

This rechecks document fingerprints and recomputes output before [atomic replacement](interchange.md). Regenerate and review after any change. MCP cannot invoke approval.
