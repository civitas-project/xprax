"""Read a JSON array of v1 projections on stdin; write results in order."""
import json
import math
import sys


def luminance(rgb):
    def linear(channel):
        c = math.floor(channel * 255 + 0.5) / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return sum(w * linear(c) for w, c in zip((0.2126, 0.7152, 0.0722), rgb))


def evaluate(item):
    text = item.get('text') if isinstance(item, dict) else None
    name = text.get('id') if isinstance(text, dict) else None

    def result(error, status='invalid', ratio=None):
        return dict(id=name if isinstance(name, str) else '', status=status,
                    diagnostic=error, ratio=ratio)

    if not isinstance(name, str) or not name or text.get('kind') != 'text':
        return result('malformed')
    tokens = item.get('tokens')
    if (item.get('version') != 1 or item['version'] is True or not isinstance(tokens, dict)
            or 'role' not in text or not isinstance(text['role'], (str, type(None)))):
        return result('malformed')
    resolved = {}
    faults = set()
    for path in [text.get('foreground'), text.get('background'), *tokens]:
        chain = set()
        while isinstance(path, str) and path and path in tokens:
            if path in resolved:
                rgb = resolved[path]
                break
            if path in chain:
                faults.add('alias-cycle')
                rgb = None
                break
            chain.add(path)
            token = tokens[path]
            if isinstance(token, dict) and token.get('type') == 'gradient':
                faults.add('gradient')
                rgb = None
                break
            if not isinstance(token, dict) or token.get('type') != 'color':
                return result('malformed')
            rgb = token.get('value')
            if isinstance(rgb, str):
                path = rgb
                continue
            if not (isinstance(rgb, list) and len(rgb) == 3 and
                    all(type(c) in (int, float) and 0 <= c <= 1 for c in rgb)):
                return result('malformed')
            break
        else:
            faults.add('missing-reference')
            rgb = None
        resolved.update(dict.fromkeys(chain, rgb))
    for fault in ('missing-reference', 'alias-cycle', 'gradient'):
        if fault in faults:
            return result(fault, 'unsupported' if fault == 'gradient' else 'invalid')
    if text['role'] != 'normal':
        return result('unknown-role', 'incomplete')
    dark, light = sorted(luminance(resolved[text[k]]) for k in ('foreground', 'background'))
    ratio = (light + 0.05) / (dark + 0.05)
    return result(None, 'pass' if ratio >= 4.5 else 'fail', ratio)


if __name__ == '__main__':
    json.dump([evaluate(item) for item in json.load(sys.stdin)], sys.stdout)
