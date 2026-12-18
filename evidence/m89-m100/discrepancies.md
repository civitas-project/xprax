# M90 discrepancy ledger

Known defects reproduced before the migration. A known false positive is never
encoded as required parity.

## D1 · Flutter sibling color used as the text surface

- Reproducer (minimal Dart, in `cli/tests/flutter-structure.test.ts` and
  `python/tests/test_flutter.py`):

  ```dart
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Color(0xFF000000),
    body: Column(children: [
      ColoredBox(color: Color(0xFFFFFFFF), child: SizedBox()),
      Text('Hello', style: TextStyle(color: Color(0xFF777777))),
    ]),
  );
  ```

- Observed before: the white `ColoredBox` of a **sibling** was taken as the
  surface because the adapter searched the preceding 300 characters.
- Expected: white belongs to a sibling. Only a provable enclosing surface may
  be used; otherwise emit a gap.
- Source of truth: widget nesting, not character proximity. `docs/flutter-static.md`
  describes the supported pattern; the brief states the sibling case.
- Corrected behavior: TypeScript and Python build balanced constructor spans
  with real ancestry, mask comments and strings, and walk only enclosing
  widgets. The Scaffold background (black) is provable; without one the result
  is `No constant surface color`. The lookback window was not enlarged.
- Regression covers: positive enclosing `ColoredBox`, adjacent `Text` widgets
  with different styles, comments, strings, nested constructors, dynamic
  `Theme.of`, alpha colors.

## D2 · NDJSON encoded only after the complete result

- Reproducer: two isolated targets with a controlled barrier holding the
  second (`cli/tests/streaming-barrier.test.ts` and
  `python/tests/test_streaming.py`).
- Observed before: `cli/src/main.ts` awaited the complete result before
  `cli/src/ndjson.ts` encoded it; nothing reached a consumer until the process
  was about to exit. Reading after process exit could not prove streaming.
- Expected: a consumer receives and parses a real finding from the first
  target before the second is released.
- Corrected behavior: `checkProject` emits `started`, `finding`, `gap` and
  `progress` records through an ordered callback; the CLI writes and flushes
  each record immediately. Both engines stream, so no exception is needed.
- Limitation kept visible: adapters do synchronous file I/O, so a blocked
  target can still block the event loop; the barrier test exercises an async
  adapter boundary, which is where the application can emit.
