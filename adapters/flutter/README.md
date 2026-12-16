# Flutter catalog and confirmation v1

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

## Atlas confirmation v1

Import `package:xprax_flutter/confirmation.dart`. `Confirmation.fromJson` decodes
`fixtures/atlas.json` strictly. `AtlasDemo` renders the native trigger, dialog
and persistent feedback; `AtlasTask` owns the pending guard, attempt number,
effect count and stale-result rejection. The widget uses the SDK `material_ui`
library, not a web view or JavaScript evaluator.

`flutter test test/atlas_test.dart` checks the shared fixture digest, drives
C01–C08 through the actual controls, compares observations with the oracle and
shows that a doubled effect is detected. It writes
`../../evidence/current/atlas/flutter.json` for the widget test host. Widget
tests do not establish behaviour on a physical phone, and live-region
semantics do not establish screen-reader output.
