"""Structure-aware static extraction for the documented Dart subset.

Comments and string contents are masked first, then balanced constructor spans
are built so a widget's ancestry is real nesting, never a character window.
Anything outside the documented subset is reported as a gap.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

DYNAMIC = re.compile(r"Theme\.of|Colors\.|ColorScheme|MediaQuery|DefaultTextStyle")
COLOR = re.compile(r"^(?:const\s+)?Color\(0x([0-9a-fA-F]{8})\)$")
BACKGROUND_ARGS = {
    "ColoredBox": "color",
    "Container": "color",
    "DecoratedBox": "color",
    "Material": "color",
    "Card": "color",
    "Scaffold": "backgroundColor",
}


def code_mask(source: str) -> list[bool]:
    mask = [True] * len(source)
    index = 0

    def blank(start: int, end: int) -> None:
        for at in range(start, min(end, len(source))):
            mask[at] = False

    while index < len(source):
        char = source[index]
        following = source[index + 1] if index + 1 < len(source) else ""
        if char == "/" and following == "/":
            end = source.find("\n", index)
            stop = len(source) if end < 0 else end
            blank(index, stop)
            index = stop
            continue
        if char == "/" and following == "*":
            end = source.find("*/", index + 2)
            stop = len(source) if end < 0 else end + 2
            blank(index, stop)
            index = stop
            continue
        if char in "'\"":
            triple = source[index : index + 3] == char * 3
            quote = char * 3 if triple else char
            at = index + len(quote)
            while at < len(source):
                if source[at] == "\\":
                    at += 2
                    continue
                if source.startswith(quote, at):
                    at += len(quote)
                    break
                if not triple and source[at] == "\n":
                    break
                at += 1
            blank(index, at)
            index = at
            continue
        index += 1
    return mask


@dataclass
class Span:
    open: int
    close: int
    callee: str
    parent: Span | None = None
    children: list[Span] = field(default_factory=list)


def _callee_before(source: str, mask: list[bool], open_index: int) -> str:
    start = open_index
    while start > 0 and re.match(r"[\w.$]", source[start - 1]) and mask[start - 1]:
        start -= 1
    return source[start:open_index]


def spans(source: str, mask: list[bool]) -> list[Span]:
    result: list[Span] = []
    stack: list[tuple[str, Span]] = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for index, char in enumerate(source):
        if not mask[index]:
            continue
        if char in "([{":
            span = Span(
                open=index,
                close=len(source),
                callee=_callee_before(source, mask, index) if char == "(" else "",
                parent=stack[-1][1] if stack else None,
            )
            if span.parent:
                span.parent.children.append(span)
            stack.append((char, span))
            result.append(span)
        elif char in pairs:
            for position in range(len(stack) - 1, -1, -1):
                if stack[position][0] == pairs[char]:
                    stack[position][1].close = index
                    del stack[position:]
                    break
    return result


def named_args(source: str, mask: list[bool], span: Span) -> dict[str, str]:
    args: dict[str, str] = {}
    index = span.open + 1
    while index < span.close:
        if not mask[index]:
            index += 1
            continue
        char = source[index]
        if char in "([{":
            depth = 0
            while index < span.close:
                if mask[index]:
                    if source[index] in "([{":
                        depth += 1
                    elif source[index] in ")]}":
                        depth -= 1
                        if depth == 0:
                            index += 1
                            break
                index += 1
            continue
        name = re.match(r"[A-Za-z_]\w*", source[index : index + 80])
        if name:
            at = index + len(name.group(0))
            while at < span.close and source[at].isspace():
                at += 1
            if at < len(source) and source[at] == ":":
                end = at + 1
                depth = 0
                while end < span.close:
                    if mask[end]:
                        value = source[end]
                        if value in "([{":
                            depth += 1
                        elif value in ")]}":
                            depth -= 1
                        elif value == "," and depth == 0:
                            break
                    end += 1
                args[name.group(0)] = source[at + 1 : end].strip()
                index = end + 1
                continue
            index = at
            continue
        index += 1
    return args


def enclosing(spans_list: list[Span], offset: int) -> list[Span]:
    return sorted(
        (span for span in spans_list if span.open < offset < span.close),
        key=lambda span: span.open,
        reverse=True,
    )


def line_at(source: str, offset: int) -> tuple[int, int]:
    before = source[:offset]
    lines = before.split("\n")
    return len(lines), len(lines[-1]) + 1


def channel(value: str) -> tuple[int, str]:
    return int(value[:2], 16), "#" + value[2:].lower()


def parse_surface(value: str | None) -> tuple[str, str | None]:
    """Returns (kind, payload): color hex, dynamic summary or missing."""
    if not value:
        return "missing", None
    if DYNAMIC.search(value):
        return "dynamic", "Surface uses a dynamic theme value"
    match = COLOR.match(value.strip())
    if not match:
        return "dynamic", f"Unsupported surface color: {value}"
    return "color", match.group(1)


@dataclass
class DartText:
    offset: int
    literal: str
    ink: str
    surface: str
    style_span: Span | None = None


@dataclass
class DartScan:
    texts: list[DartText] = field(default_factory=list)
    gaps: list[tuple[int, str, str]] = field(
        default_factory=list
    )  # offset, kind, summary
    checked: int = 0


def scan_dart(source: str) -> DartScan:
    scan = DartScan()
    mask = code_mask(source)
    tree = spans(source, mask)
    for match in re.finditer(r"Text\(\s*(['\"])([^'\"]*)\1", source):
        offset = match.start()
        if not mask[offset]:
            continue
        literal = match.group(2)
        if "$" in literal:
            scan.gaps.append((offset, "dynamic", "Text is not a constant literal"))
            continue
        open_index = offset + match.group(0).index("(")
        text_span = next((span for span in tree if span.open == open_index), None)
        if text_span is None:
            scan.gaps.append(
                (offset, "missing-evidence", "Unbalanced Text constructor")
            )
            continue
        args = named_args(source, mask, text_span)
        style_span = next(
            (
                span
                for span in tree
                if span.callee == "TextStyle"
                and span.open > text_span.open
                and span.close < text_span.close
            ),
            None,
        )
        if "style" not in args and style_span is None:
            scan.gaps.append((offset, "missing-evidence", "No explicit TextStyle"))
            continue
        style = named_args(source, mask, style_span) if style_span else {}
        ink_value = style.get("color")
        if not ink_value:
            scan.gaps.append((offset, "missing-evidence", "No constant text color"))
            continue
        if DYNAMIC.search(ink_value):
            scan.gaps.append(
                (offset, "dynamic", "Text style uses a dynamic theme value")
            )
            continue
        ink = COLOR.match(ink_value.strip())
        if not ink:
            scan.gaps.append((offset, "missing-evidence", "No constant text color"))
            continue
        kind, payload = parse_surface(style.get("backgroundColor"))
        if kind == "missing":
            for ancestor in enclosing(tree, offset):
                argument = BACKGROUND_ARGS.get(ancestor.callee)
                if not argument:
                    continue
                value = named_args(source, mask, ancestor).get(argument)
                if not value:
                    continue
                kind, payload = parse_surface(value)
                if kind != "missing":
                    break
        if kind == "dynamic":
            scan.gaps.append((offset, "dynamic", payload or "Dynamic surface"))
            continue
        if kind == "missing" or payload is None:
            scan.gaps.append((offset, "missing-evidence", "No constant surface color"))
            continue
        scan.checked += 1
        ink_alpha, ink_hex = channel(ink.group(1))
        surface_alpha, surface_hex = channel(payload)
        if ink_alpha != 255 or surface_alpha != 255:
            scan.gaps.append((offset, "dynamic", "Alpha colors are not composited"))
            continue
        scan.texts.append(DartText(offset, literal, ink_hex, surface_hex, style_span))
    return scan
