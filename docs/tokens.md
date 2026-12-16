# Dialog theme contract

Call `resolve(theme)` with one complete parsed `themes/light.json` or `themes/dark.json`. Replace the previous theme stylesheet with the returned `:root` rule after successful validation. To customize, copy a theme and replace primitive tokens or redirect aliases before resolving. No implicit merging or fallback occurs. Invalid input throws with a token path.

This fixed DTCG 2025.10 subset uses primitive `canvas`, `ink`, `blue`, `red`, `contrast` and `base` tokens with explicit `$type` and `$value`. Colors use opaque `srgb` with three components in [0,1], rounded to 8-bit hex. Dimensions use positive finite `px` or `rem` values. Semantic roles reference primitives via whole-value aliases such as `{primitive.ink}`. Component roles reference semantic roles such as `{semantic.text}` and inherit their types. Both role sets require `surface`, `text`, `focus`, `danger`, `on-danger` (colors) and `space` (dimension). CSS names prefix component roles with `--`.

Extra fields, groups, metadata, inherited group types, alpha, other color spaces, composite types, extensions and JSON Pointer references are unsupported. Theme selection affects styling only. M4 must verify contrast, focus, readability, reflow and reduced motion in both themes.
