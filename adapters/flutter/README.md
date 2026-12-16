# Flutter catalog v1

Add `xprax_flutter` as a path dependency pointing to `adapters/flutter`.
Pass the exported JSON string to `parseCatalog`:

```dart
import 'dart:ui';
import 'package:xprax_flutter/xprax_flutter.dart';

void example(String json) {
  final tokens = parseCatalog(json, rem: 20);
  final text = tokens['semantic.text'] as Color;
  final gap = tokens['semantic.gap'] as double; // 0.5rem = 10 logical pixels
}
```

Colors preserve normalized sRGB channels. One `px` equals one Flutter logical
pixel. One `rem` defaults to 16 logical pixels. Invalid catalogs throw
`FormatException`; nonpositive or nonfinite `rem` throws `ArgumentError`.

Regenerate the test fixture and run tests from the repository root:

```sh
bun tools/catalog.ts kdl < fixtures/platform.kdl > adapters/flutter/test/platform.json
cd adapters/flutter
flutter test
```
