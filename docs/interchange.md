# Text and token interchange v1

Use `project(textKdl, tokensKdl)` from `interchange/index.ts` with these two KDL 2 documents, respectively:

```kdl
version 1
text "example.title" {
    role "normal"
    foreground "semantic.text"
    background "semantic.surface"
}
```

```kdl
group primitive description="Opaque sRGB" {
    color ink 0 0 0
    color paper 1 1 1
}
group semantic {
    alias text "primitive.ink"
    alias surface "primitive.paper"
}
```

`version 1` is optional and must come first. One text record requires a nonempty string ID and both references. Omitted role means unknown (`null`); an unrecognized role remains a string. Neither authorizes a normal-text threshold. `readText` separates `origins` from `text`: explicit values have parser spans (one-based line and column), absent role is unknown, absent version inferred. `readTokens` indexes KDL value origins by dotted path (first argument of a group, first value of a leaf). Diagnostics for missing references use the referring location.

`project` emits `{version:1,text:{id,kind:"text",role,foreground,background},tokens}`. The lookup table holds `{type:"color",value}` with original RGB triples or bare dotted targets. This evaluation view excludes descriptions and rejects dimensions, invalid graphs and missing targets. It is not the round-trip format. `await hash(project(...))` computes SHA-256 over UTF-8 compact `JSON.stringify` in that field order. Token keys are inserted in UTF-16 sort order (JS enumerates array-index keys numerically first). Fields and group members are unordered maps. RGB order and alias edges matter. Comments, formatting and origins do not.

## Token subset

`readTokens(kdl).ir` and `fromDtcg(parsedJson)` produce nested typed tables. `toDtcg(ir)` returns a JSON object; `toKdl(ir)` generates canonical KDL. Use validated IR. Supply JSON objects with unique keys; duplicate keys cannot be recovered after JSON parsing.

- `group NAME { ... }` nests groups or leaves. Names are nonempty strings without `.`, `{`, `}` or leading `$`. Each node accepts a final `description=STRING` (`$description`). No other properties, tags, root metadata, inherited types or extensions.
- `color NAME R G B` maps to `$type: color`, `$value: {colorSpace:"srgb",components:[R,G,B]}`. Components are finite binary64 numbers in [0,1]. No alpha. Preserve numeric values, not decimal spelling. `hex(rgb)` rounds only at rendering with `Math.round(n*255)` (ties up), returning `loss:true` if any byte divided by 255 differs.
- `dimension NAME NUMBER UNIT` maps to a positive finite dimension in `px` or `rem`. Both existing themes retain CSS through `resolve`.
- `alias NAME TARGET [TYPE]` maps to whole-value `{TARGET}`. Optional explicit type must match the ultimate color or dimension. Validation walks the graph but keeps references, including intermediate aliases. Errors abort conversion on the first unsupported field, bad value, duplicate KDL identity, missing target or cycle.

## Preview and approval

`await preview("kdl" | "dtcg", source, destination, baseDtcg)` takes document strings and a common last-synced DTCG JSON snapshot. The first argument selects the only authority. Divergent destination changes block the entire revision, even disjoint edits. Preview reparses its separate output and compares typed semantics before returning a frozen plan. `await approve(plan, freshSource, freshDestination)` rechecks both raw SHA-256 fingerprints and returns output only if current. Neither function writes files. The caller must hold a lock through reread, approval and replacement, then update the common snapshot.

For trusted local files, import `prepare` from `tools/token-write.ts`. Call `const plan = await prepare("kdl", sourcePath, destinationPath, baseDtcg)` with an existing destination. Review `plan.output`, then `await plan.commit()` and update the base snapshot. The adapter locks both directories with Linux `flock`, validates fingerprints and replaces the destination by same-directory rename. Other writers must cooperate. This is atomic replacement of one file, not a power-loss guarantee.

## Interaction profile

`interchange/interaction.ts` compiles the Atlas confirmation from KDL into typed data with an origin map. See [confirmation](confirmation.md) for validation, cross-host evidence and relationship rules. It shares the parser but not the text or token projection.

## Parser qualification and licence

Before pinning, isolated `@bgotink/kdl` 0.4.2 ESM probes passed on Node v26.13.1 and Bun 1.4.5: bare strings, `#true`, child blocks and stored locations; rejected `a true`, unclosed block and unterminated string. The package exports TypeScript declarations from `index.d.ts`. Regression command: `bun test tests/interchange.test.ts tests/tokens.test.ts`. This tests the subset, not full KDL or DTCG conformance.

[@bgotink/kdl](https://github.com/bgotink/kdl) — MIT License (`LICENSE.md`):

Copyright (c) 2022- Bram Gotink

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
