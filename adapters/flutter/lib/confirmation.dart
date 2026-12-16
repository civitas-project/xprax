import 'package:material_ui/material_ui.dart';

/// Typed v1 confirmation decoded from the shared JSON fixture.
class ConfirmationAction {
  const ConfirmationAction(this.id, this.label, this.effect);
  final String id;
  final String label;
  final String effect;
}

class Confirmation {
  const Confirmation({
    required this.id,
    required this.title,
    required this.target,
    required this.initialFocus,
    required this.triggerId,
    required this.feedbackId,
    required this.actions,
    required this.transitions,
  });
  final String id;
  final String title;
  final String target;
  final String initialFocus;
  final String triggerId;
  final String feedbackId;
  final List<ConfirmationAction> actions;
  final Map<String, Map<String, String>> transitions;

  static final _id = RegExp(r'^[a-z][a-z0-9.-]*$');
  static Map<String, Object?> _map(Object? value, String field) {
    if (value is! Map<String, Object?>)
      throw FormatException('confirmation.$field: expected object');
    return value;
  }

  static String _string(Map<String, Object?> data, String field) {
    final value = data[field];
    if (value is! String || value.trim().isEmpty)
      throw FormatException('confirmation.$field: expected text');
    return value;
  }

  factory Confirmation.fromJson(Object? data) {
    final root = _map(data, 'root');
    if (root['version'] != 1 || root['kind'] != 'confirmation')
      throw const FormatException('confirmation: unsupported version or kind');
    final id = _string(root, 'id');
    if (!_id.hasMatch(id)) throw const FormatException('confirmation.id: invalid');
    if (root['intent'] != 'delete' || root['reversible'] != false)
      throw const FormatException('confirmation: unknown destructive semantics');
    final trigger = _map(root['trigger'], 'trigger');
    final feedback = _map(root['feedback'], 'feedback');
    if (trigger['opens'] != id || feedback['operation'] != id)
      throw const FormatException('confirmation: mismatched reference');
    final rawActions = root['actions'];
    if (rawActions is! List || rawActions.isEmpty)
      throw const FormatException('confirmation.actions: expected nonempty list');
    final actions = <ConfirmationAction>[];
    final ids = <String>{};
    for (final raw in rawActions) {
      final action = _map(raw, 'action');
      final actionId = _string(action, 'id');
      if (!_id.hasMatch(actionId) || !ids.add(actionId))
        throw const FormatException('confirmation.action: duplicate or invalid id');
      final effect = action['effect'];
      if (effect != 'dismiss' && effect != 'submit')
        throw const FormatException('confirmation.action: invalid effect');
      actions.add(ConfirmationAction(actionId, _string(action, 'label'), effect as String));
    }
    if (actions.where((a) => a.effect == 'submit').length != 1)
      throw const FormatException('confirmation: multiple submission paths');
    final initialFocus = _string(root, 'initialFocus');
    if (!actions.any((a) => a.id == initialFocus && a.effect == 'dismiss'))
      throw const FormatException('confirmation.initialFocus: unreachable');
    final transitions = <String, Map<String, String>>{};
    for (final entry in _map(root['transitions'], 'transitions').entries) {
      transitions[entry.key] = _map(entry.value, 'transitions.${entry.key}')
          .map((key, value) => MapEntry(key, value as String));
    }
    return Confirmation(
      id: id,
      title: _string(root, 'title'),
      target: _string(root, 'target'),
      initialFocus: initialFocus,
      triggerId: _string(trigger, 'id'),
      feedbackId: _string(feedback, 'id'),
      actions: List.unmodifiable(actions),
      transitions: Map.unmodifiable(transitions),
    );
  }
}

typedef Settle = void Function(bool success);

/// Drives one confirmation attempt sequence. Guards live here, not in widgets.
class AtlasTask extends ChangeNotifier {
  AtlasTask(this.model);
  final Confirmation model;
  String state = 'ready';
  int attempt = 0;
  int effects = 0;
  String feedback = 'none';
  final Map<int, Settle> _settles = {};

  Settle? settleFor(int number) => _settles[number];

  /// Returns false when the current state has no submission transition.
  bool submit() {
    final next = model.transitions[state]?['submit'];
    if (next == null) return false;
    state = next;
    attempt += 1;
    effects += 1;
    feedback = 'pending';
    final id = attempt;
    _settles[id] = (ok) {
      if (id != attempt || state != 'pending') return;
      state = ok ? 'succeeded' : 'failed';
      feedback = state;
      notifyListeners();
    };
    notifyListeners();
    return true;
  }

  /// Delivers a result for a numbered attempt; stale numbers are ignored.
  void complete(int number, bool ok) {
    if (number == attempt) _settles[number]?.call(ok);
  }
}

class AtlasDialog extends StatefulWidget {
  const AtlasDialog({super.key, required this.model, required this.task, required this.onDismiss});
  final Confirmation model;
  final AtlasTask task;
  final VoidCallback onDismiss;
  @override
  State<AtlasDialog> createState() => _AtlasDialogState();
}

class _AtlasDialogState extends State<AtlasDialog> {
  final cancelFocus = FocusNode(debugLabel: 'atlas-cancel');
  @override
  void dispose() {
    cancelFocus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final task = widget.task;
    final cancel = widget.model.actions.firstWhere((a) => a.effect == 'dismiss');
    final submit = widget.model.actions.firstWhere((a) => a.effect == 'submit');
    return AnimatedBuilder(
      animation: task,
      builder: (context, _) => AlertDialog(
        title: Text(widget.model.title),
        content: Column(mainAxisSize: MainAxisSize.min, children: [
          Text(widget.model.target, key: const Key('target')),
          Text(task.feedback, key: const Key('dialog-feedback')),
          if (task.state == 'pending') const LinearProgressIndicator(),
        ]),
        actions: [
          TextButton(
            key: const Key('cancel'),
            focusNode: cancelFocus,
            autofocus: widget.model.initialFocus == cancel.id,
            style: TextButton.styleFrom(minimumSize: const Size(64, 44)),
            onPressed: widget.onDismiss,
            child: Text(cancel.label),
          ),
          TextButton(
            key: const Key('confirm'),
            style: TextButton.styleFrom(minimumSize: const Size(64, 44)),
            onPressed: task.state == 'succeeded' ? null : () => task.submit(),
            child: Text(submit.label),
          ),
        ],
      ),
    );
  }
}

/// Minimal native page: trigger, persistent feedback and a fallback focus target.
class AtlasDemo extends StatefulWidget {
  const AtlasDemo({super.key, required this.model});
  final Confirmation model;
  @override
  State<AtlasDemo> createState() => _AtlasDemoState();
}

class _AtlasDemoState extends State<AtlasDemo> {
  late AtlasTask task = AtlasTask(widget.model);
  final trigger = FocusNode(debugLabel: 'atlas-trigger');
  final fallback = FocusNode(debugLabel: 'atlas-fallback');
  bool showTrigger = true;

  /// Test-only accessors; widget state is not a public API.
  AtlasTask get taskForTest => task;
  void removeTriggerForTest() => setState(() => showTrigger = false);

  @override
  void dispose() {
    task.dispose();
    trigger.dispose();
    fallback.dispose();
    super.dispose();
  }

  Future<void> open() async {
    if (task.state == 'succeeded') setState(() { task = AtlasTask(widget.model); });
    await showDialog<void>(
      context: context,
      builder: (context) => AtlasDialog(
        model: widget.model,
        task: task,
        onDismiss: () => Navigator.of(context).pop(),
      ),
    );
    if (!mounted) return;
    if (showTrigger && trigger.context != null) trigger.requestFocus();
    else fallback.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (showTrigger)
            TextButton(key: const Key('open'), focusNode: trigger, onPressed: open, child: Text(widget.model.title)),
          ListenableBuilder(
            listenable: task,
            builder: (context, _) => Text(task.feedback, key: const Key('page-feedback')),
          ),
          Focus(focusNode: fallback, child: const Text('Projects')),
        ]),
      ),
    );
  }
}
