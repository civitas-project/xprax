import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:xprax_flutter/confirmation.dart';

void main() {
  final fixture = File('../../fixtures/atlas.json');
  final oracle =
      jsonDecode(File('../../fixtures/atlas-oracle.json').readAsStringSync());
  final expected = (oracle as List).map((row) => List<Object?>.from(row as List)).toList();
  final digest = sha256.convert(fixture.readAsBytesSync()).toString();
  final run = Platform.environment['ATLAS_RUN'];
  final evidence = File('../../evidence/current/atlas/flutter.json');
  final rows = <List<Object?>>[];

  setUpAll(() {
    evidence.parent.createSync(recursive: true);
    evidence.writeAsStringSync(jsonEncode({'host': 'flutter', 'run': run, 'status': 'pending'}));
  });

  testWidgets('C01-C08 native confirmation matches the shared oracle', (tester) async {
    expect(digest, File('../../fixtures/atlas.sha256').readAsStringSync().trim());
    final model = Confirmation.fromJson(jsonDecode(fixture.readAsStringSync()));
    var task = AtlasTask(model);
    final demo = GlobalKey<State<AtlasDemo>>();
    bool visible() => find.byType(AlertDialog).evaluate().isNotEmpty;
    void trace(String c, String id, String action) => rows.add(
        [c, id, action, visible(), task.state, task.attempt, task.effects, task.feedback]);

    await tester.binding.setSurfaceSize(const Size(400, 800));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpWidget(MaterialApp(
      theme: ThemeData(colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo, brightness: Brightness.light)),
      home: AtlasDemo(key: demo, model: model),
    ));
    // Re-read the task from the widget tree after a reopen replaces it.
    AtlasTask current() {
      final state = demo.currentState as dynamic;
      return state.taskForTest as AtlasTask;
    }
    Future<void> open() async {
      await tester.tap(find.byKey(const Key('open')));
      await tester.pumpAndSettle();
      task = current();
    }

    await open();
    expect(find.text('Delete Atlas?'), findsWidgets);
    expect(find.byKey(const Key('target')), findsOneWidget);
    expect(tester.widget<Text>(find.byKey(const Key('target'))).data, 'project.atlas');
    expect(tester.widget<TextButton>(find.byKey(const Key('cancel'))).focusNode!.hasFocus, isTrue);
    final cancelSemantics = tester.getSemantics(find.byKey(const Key('cancel')));
    expect(cancelSemantics.label, 'Cancel');
    expect(cancelSemantics.flagsCollection.isButton, isTrue);
    expect(tester.getSize(find.byKey(const Key('confirm'))).height, greaterThanOrEqualTo(44));
    trace('C01', 'delete.open', 'open');

    // Tab is contained by the modal route and wraps back to Cancel.
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    expect(tester.widget<TextButton>(find.byKey(const Key('confirm'))).focusNode?.hasFocus ??
        FocusManager.instance.primaryFocus?.debugLabel != 'atlas-cancel', isTrue);
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    expect(tester.widget<TextButton>(find.byKey(const Key('cancel'))).focusNode!.hasFocus, isTrue);

    await tester.tap(find.byKey(const Key('cancel')));
    await tester.pumpAndSettle();
    expect(visible(), isFalse);
    expect(FocusManager.instance.primaryFocus?.debugLabel, 'atlas-trigger');
    trace('C02', 'cancel', 'dismiss');

    await open();
    await tester.tap(find.byKey(const Key('confirm')));
    await tester.pump();
    trace('C03', 'confirm', 'submit');
    await tester.tap(find.byKey(const Key('confirm')));
    await tester.pump();
    trace('C03', 'confirm', 'repeat');
    expect(find.byType(LinearProgressIndicator), findsOneWidget);

    task.complete(1, false);
    await tester.pump();
    trace('C04', 'operation.status', 'fail');
    expect(find.text('failed'), findsWidgets);
    await tester.tap(find.byKey(const Key('confirm')));
    await tester.pump();
    trace('C04', 'confirm', 'retry');

    task.complete(1, true);
    await tester.pump();
    trace('C05', 'operation.status', 'stale');
    task.complete(2, true);
    await tester.pump();
    trace('C04', 'operation.status', 'success');

    // Untraced close, matching the oracle's setup for a reopen.
    await tester.tap(find.byKey(const Key('cancel')));
    await tester.pumpAndSettle();
    await open();
    trace('C07', 'delete.open', 'reopen');
    await tester.tap(find.byKey(const Key('confirm')));
    await tester.pump();
    await tester.tap(find.byKey(const Key('cancel')));
    await tester.pumpAndSettle();
    trace('C06', 'cancel', 'dismiss');
    task.complete(1, true);
    await tester.pump();
    trace('C06', 'operation.status', 'success');
    expect(find.byKey(const Key('page-feedback')), findsOneWidget);
    expect(tester.widget<Text>(find.byKey(const Key('page-feedback'))).data, 'succeeded');

    await open();
    (demo.currentState as dynamic).removeTriggerForTest();
    await tester.pump();
    await tester.tap(find.byKey(const Key('cancel')));
    await tester.pumpAndSettle();
    trace('C08', 'cancel', 'fallback');
    expect(FocusManager.instance.primaryFocus?.debugLabel, 'atlas-fallback');

    // Platform dismissal: the barrier closes without cancelling the attempt.
    final fresh = AtlasTask(model);
    await tester.pumpWidget(MaterialApp(home: Scaffold(body: Builder(builder: (context) => TextButton(
      onPressed: () => showDialog<void>(context: context, builder: (_) => AtlasDialog(model: model, task: fresh, onDismiss: () => Navigator.of(context).pop())),
      child: const Text('barrier'),
    )))));
    await tester.tap(find.text('barrier'));
    await tester.pumpAndSettle();
    await tester.tapAt(const Offset(5, 5));
    await tester.pumpAndSettle();
    final barrierDismissed = !visible() && fresh.state == 'ready' && fresh.effects == 0;

    expect(rows, equals(expected));
    evidence.writeAsStringSync(jsonEncode({
      'host': 'flutter',
      'run': run,
      'digest': digest,
      'rows': rows,
      'details': {
        'version': Platform.version.split(' ').first,
        'initialFocus': 'cancel',
        'fallback': true,
        'tabContained': true,
        'barrierDismissed': barrierDismissed,
        'screenReader': 'not inferred from widget tests',
        'axe': 'not available in widget tests',
      },
    }));
  });

  test('a doubled effect is detected against the oracle', () {
    final model = Confirmation.fromJson(jsonDecode(fixture.readAsStringSync()));
    final doubled = _DoubledTask(model)..submit();
    final row = ['C03', 'confirm', 'submit', true, doubled.state, doubled.attempt, doubled.effects, doubled.feedback];
    expect(row, isNot(equals(expected[2])));
    final clean = AtlasTask(model)..submit();
    expect(['C03', 'confirm', 'submit', true, clean.state, clean.attempt, clean.effects, clean.feedback], equals(expected[2]));
  });
}

/// Temporary test double: one activation reports two effects.
class _DoubledTask extends AtlasTask {
  _DoubledTask(super.model);
  @override
  bool submit() {
    final started = super.submit();
    if (started) effects += 1;
    return started;
  }
}
