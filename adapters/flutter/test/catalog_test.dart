import 'dart:io';
import 'dart:ui';
import 'package:flutter_test/flutter_test.dart';
import 'package:xprax_flutter/xprax_flutter.dart';

void main() {
  test('generated aliases retain sRGB precision and scale rem', () {
    final source = File('test/platform.json').readAsStringSync();
    final tokens = parseCatalog(source, rem: 20);
    final ink = tokens['ink'] as Color;
    expect(ink.g, 0.5);
    expect(ink.toARGB32(), 0xff0080ff);
    expect(tokens['semantic.text'], ink);
    expect(tokens['semantic.gap'], 10.0);
    expect(parseCatalog(source)['semantic.gap'], 8.0);
    expect(() => parseCatalog(source, rem: 0), throwsArgumentError);
  });

  test('px maps directly to logical pixels', () {
    final tokens = parseCatalog('''{"version":1,"tokens":{
      "gap":{"type":"dimension","unit":"px","value":2.5}}}''');
    expect(tokens['gap'], 2.5);
  });

  test('rejects unsupported versions and invalid tokens', () {
    for (final path in ['', 'a..b', r'a.$bad', '{ink}']) {
      expect(() => parseCatalog('''{"version":1,"tokens":{
            "$path":{"type":"color","value":[0,0,0]}}}'''),
          throwsFormatException);
    }
    expect(
        () => parseCatalog('{"version":2,"tokens":{}}'), throwsFormatException);
    for (final token in [
      '{"type":"color","value":[0,1,2]}',
      '{"type":"color","value":[0,1]}',
      '{"type":"dimension","unit":"em","value":1}',
      '{"type":"dimension","unit":"px","value":1e999}',
    ]) {
      expect(() => parseCatalog('{"version":1,"tokens":{"x":$token}}'),
          throwsFormatException);
    }
  });
}
