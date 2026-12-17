# Flutter static extraction

The `flutter` adapter in `cli/src/flutter.ts` reads Dart sources under `lib/` as data. It never executes project code and needs no Flutter SDK; the SDK is only needed for widget tests in `adapters/flutter`.

## Supported pattern

```dart
Text('Hello', style: TextStyle(color: Color(0xFF777777), backgroundColor: Color(0xFFFFFFFF)))
```

or a constant surface from the enclosing widget:

```dart
ColoredBox(color: Color(0xFFFFFFFF), child: Text('Hello', style: TextStyle(color: Color(0xFF777777))))
```

`Container(color: ...)` is accepted in place of `ColoredBox`. Requirements: a single- or double-quoted literal text without `$` interpolation, an explicit `TextStyle`, `Color(0xAARRGGBB)` constants, and alpha `FF` for both colors. `Container`/`ColoredBox` colors are only searched in the 300 characters before the `Text`.

## Parser

A line scanner matches `Text(` with a quoted literal, then extracts the balanced `TextStyle(...)` argument list and the `color` and `backgroundColor` entries with regular expressions. Source line and column come from the match offset. Its limits: no `Text.rich`, no concatenated or interpolated strings, no named constructors, no widget trees split across variables.

## Results

Resolvable pairs become ordinary contrast facts and go through the same evaluator as Web. A gap with an actionable message is produced for interpolated text, a missing explicit style, `Theme.of`, `Colors.*`, `ColorScheme`, `MediaQuery`, `DefaultTextStyle`, a missing constant color and alpha colors. Unknown values are never guessed.

Mixed workspaces report each project separately. Web checks import nothing from Flutter, so no SDK dependency leaks into them.

## Evidence labels

Static extraction is `static-source` evidence. `adapters/flutter/test/atlas_test.dart` runs on the Flutter widget test host and is labeled widget-host evidence: it does not cover a phone, a screen reader or focus behavior without explicit runtime evidence.

## Adapter boundary

`adapterContractVersion` is `"1"`. `AdapterRegistry` registers adapters explicitly, rejects an incompatible contract version and rejects duplicate IDs. There is no automatic third-party plugin discovery; a public adapter SDK is deferred.
