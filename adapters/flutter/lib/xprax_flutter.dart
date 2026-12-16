import 'dart:convert';
import 'dart:ui';

/// Converts catalog v1 JSON to opaque sRGB colors and logical pixel doubles.
Map<String, Object> parseCatalog(String source, {double rem = 16}) {
  if (!rem.isFinite || rem <= 0) {
    throw ArgumentError.value(rem, 'rem', 'Expected a positive finite size');
  }
  if (jsonDecode(source)
      case {'version': 1, 'tokens': Map<String, dynamic> tokens}) {
    return tokens
        .map((name, token) => MapEntry(name, _parse(name, token, rem)));
  }
  throw const FormatException('Expected catalog v1 with a tokens object');
}

Object _parse(String name, Object? token, double rem) {
  if (name.split('.').any((part) =>
      part.isEmpty ||
      part.startsWith(r'$') ||
      part.contains('{') ||
      part.contains('}'))) {
    throw FormatException('Invalid token path: $name');
  }
  switch (token) {
    case {'type': 'color', 'value': [num r, num g, num b]}:
      if ([r, g, b].every((c) => c >= 0 && c <= 1)) {
        return Color.from(
            alpha: 1,
            red: r.toDouble(),
            green: g.toDouble(),
            blue: b.toDouble());
      }
    case {'type': 'dimension', 'value': num value, 'unit': 'px' || 'rem'}:
      final pixels = value * (token['unit'] == 'rem' ? rem : 1.0);
      if (pixels.isFinite) return pixels;
  }
  throw FormatException('Invalid token: $name');
}
