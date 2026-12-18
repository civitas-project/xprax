"""CSS parsing with source spans, a documented selector subset and cascade.

tinycss2 supplies standards-compliant tokenization (comments, strings, escapes)
and source positions. The selector grammar stays deliberately small: compound
sequences of tag, id and class separated by descendant whitespace. Anything
else is recorded as a limitation so the caller can report a gap instead of
guessing.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

import tinycss2

from .domain import SourceRef


@dataclass(frozen=True)
class Compound:
    tag: str | None = None
    id: str | None = None
    classes: tuple[str, ...] = ()


@dataclass(frozen=True)
class Selector:
    compounds: tuple[Compound, ...]


@dataclass(frozen=True)
class Declaration:
    property: str
    value: str
    line: int
    column: int
    important: bool = False


@dataclass
class Rule:
    selectors: list[Selector]
    declarations: list[Declaration]
    line: int
    selector_text: str = ""


@dataclass
class ElementInfo:
    tag: str
    id: str | None = None
    classes: tuple[str, ...] = ()


@dataclass
class ParsedCss:
    rules: list[Rule] = field(default_factory=list)
    limitations: list[str] = field(default_factory=list)
    declarations: list[Declaration] = field(default_factory=list)


_SIMPLE = re.compile(r"^([a-z][\w-]*|\*)?((?:[.#][\w-]+)*)$", re.IGNORECASE)


def parse_selector(text: str) -> Selector | None:
    compounds: list[Compound] = []
    for part in text.strip().split():
        if not part or any(char in part for char in ">+~"):
            return None
        if ":" in part and part != ":root":
            return None
        token = _SIMPLE.match("html" if part == ":root" else part)
        if not token:
            return None
        tag = (
            token.group(1).lower() if token.group(1) and token.group(1) != "*" else None
        )
        identifier = None
        classes: list[str] = []
        for piece in re.findall(r"[.#][\w-]+", token.group(2)):
            if piece.startswith("#"):
                identifier = piece[1:]
            else:
                classes.append(piece[1:])
        compounds.append(Compound(tag, identifier, tuple(classes)))
    return Selector(tuple(compounds)) if compounds else None


def specificity(selector: Selector) -> tuple[int, int, int]:
    ids = classes = tags = 0
    for compound in selector.compounds:
        if compound.id:
            ids += 1
        classes += len(compound.classes)
        if compound.tag:
            tags += 1
    return ids, classes, tags


def _matches_compound(compound: Compound, element: ElementInfo) -> bool:
    return (
        (not compound.tag or compound.tag == element.tag)
        and (not compound.id or compound.id == element.id)
        and all(name in element.classes for name in compound.classes)
    )


def matches(
    selector: Selector, element: ElementInfo, ancestors: list[ElementInfo]
) -> bool:
    compounds = list(selector.compounds)
    last = compounds.pop()
    if not last or not _matches_compound(last, element):
        return False
    index = len(ancestors) - 1
    for compound in reversed(compounds):
        found = False
        while index >= 0:
            if _matches_compound(compound, ancestors[index]):
                found = True
                index -= 1
                break
            index -= 1
        if not found:
            return False
    return True


def _declarations(tokens: list) -> list[Declaration]:
    out: list[Declaration] = []
    for declaration in tinycss2.parse_declaration_list(
        tokens, skip_comments=True, skip_whitespace=True
    ):
        if declaration.type != "declaration":
            continue
        value = tinycss2.serialize(declaration.value).strip()
        out.append(
            Declaration(
                property=declaration.lower_name,
                value=value,
                line=declaration.source_line or 1,
                column=declaration.source_column or 1,
                important=declaration.important,
            )
        )
    return out


def parse_css(css: str, start_line: int = 1) -> ParsedCss:
    parsed = ParsedCss()
    nodes = tinycss2.parse_stylesheet(css, skip_comments=True, skip_whitespace=True)
    for node in nodes:
        if node.type == "at-rule":
            parsed.limitations.append(
                f"At-rule not evaluated: @{node.lower_at_keyword}"
            )
            continue
        if node.type == "error":
            parsed.limitations.append(f"Malformed CSS: {node.message}")
            continue
        if node.type != "qualified-rule":
            continue
        selector_text = tinycss2.serialize(node.prelude).strip()
        selectors = [
            selector
            for item in selector_text.split(",")
            if (selector := parse_selector(item)) is not None
        ]
        if not selectors:
            parsed.limitations.append(f"Unsupported selector: {selector_text}")
            continue
        declarations = _declarations(node.content)
        parsed.rules.append(
            Rule(
                selectors=selectors,
                declarations=declarations,
                line=(node.source_line or 1) + start_line - 1,
                selector_text=selector_text,
            )
        )
    return parsed


def parse_inline_style(style: str, line: int, column: int) -> list[Declaration]:
    declarations = _declarations(tinycss2.parse_component_value_list(style))
    return [
        Declaration(item.property, item.value, line, column, item.important)
        for item in declarations
    ]


@dataclass
class Cascade:
    value: str
    rule: Rule | None
    declaration: Declaration
    order: int
    inline: bool
    weight: tuple[int, ...]


def cascade(
    rules: list[Rule],
    element: ElementInfo,
    ancestors: list[ElementInfo],
    inline: list[Declaration] | None = None,
) -> dict[str, Cascade]:
    winners: dict[str, Cascade] = {}
    inline = inline or []

    def consider(
        order: int,
        declaration: Declaration,
        rule: Rule | None,
        inline_value: bool,
        weight: tuple[int, ...],
    ) -> None:
        current = winners.get(declaration.property)
        if current is not None:
            if current.declaration.important != declaration.important:
                if not declaration.important:
                    return
            else:
                comparison = _compare(weight, current.weight)
                if comparison < 0:
                    return
                if comparison == 0 and order < current.order:
                    return
        winners[declaration.property] = Cascade(
            declaration.value, rule, declaration, order, inline_value, weight
        )

    for order, rule in enumerate(rules):
        for selector in rule.selectors:
            if matches(selector, element, ancestors):
                for declaration in rule.declarations:
                    consider(order, declaration, rule, False, specificity(selector))
                break
    for declaration in inline:
        consider(
            2**53,
            declaration,
            None,
            True,
            (1, 0, 0, 0),
        )
    return winners


def _compare(left: tuple[int, ...], right: tuple[int, ...]) -> int:
    for index in range(max(len(left), len(right))):
        a = left[index] if index < len(left) else 0
        b = right[index] if index < len(right) else 0
        if a != b:
            return a - b
    return 0


_NAMED = {
    "black": "#000000",
    "white": "#ffffff",
    "red": "#ff0000",
    "transparent": "#000000",
}


@dataclass(frozen=True)
class Color:
    hex: str | None = None
    alpha: float = 1.0
    unsupported: str | None = None


def parse_color(value: str) -> Color:
    text = value.strip().lower()
    if text == "transparent":
        return Color("#000000", 0.0)
    if text in _NAMED:
        return Color(_NAMED[text], 1.0)
    match = re.fullmatch(r"#([\da-f]{3,8})", text)
    if match:
        digits = match.group(1)
        if len(digits) in (3, 4):
            expanded = "".join(digit * 2 for digit in digits[:3])
            alpha = int(digits[3] * 2, 16) / 255 if len(digits) == 4 else 1.0
            return Color(f"#{expanded}", alpha)
        if len(digits) == 6:
            return Color(f"#{digits}", 1.0)
        if len(digits) == 8:
            return Color(f"#{digits[:6]}", int(digits[6:], 16) / 255)
    rgb = re.fullmatch(r"rgba?\(([^)]+)\)", text)
    if rgb:
        parts = [part for part in re.split(r"[\s,/]+", rgb.group(1)) if part]
        if len(parts) in (3, 4):
            channels: list[int] = []
            for part in parts[:3]:
                channels.append(
                    round(float(part[:-1]) / 100 * 255)
                    if part.endswith("%")
                    else int(part)
                )
            alpha = float(parts[3]) if len(parts) == 4 else 1.0
            if all(0 <= channel <= 255 for channel in channels) and 0 <= alpha <= 1:
                return Color(
                    "#" + "".join(f"{channel:02x}" for channel in channels), alpha
                )
        return Color(None, 1.0, f"Unsupported color: {value}")
    return Color(None, 1.0, f"Unsupported color: {value}")


def resolve_vars(
    value: str, properties: dict[str, str], depth: int = 0
) -> tuple[str | None, str | None]:
    """Returns (value, missing). Mirrors iterative custom-property resolution."""
    if depth > 12:
        return None, "recursive custom property"
    match = re.search(r"var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)", value)
    if not match:
        return value, None
    replacement, missing = resolve_vars(
        properties.get(match.group(1), match.group(2) or ""), properties, depth + 1
    )
    if missing:
        return None, missing
    return resolve_vars(
        value[: match.start()] + (replacement or "") + value[match.end() :],
        properties,
        depth + 1,
    )


def source_ref(
    file: str, line: int, column: int, element: str | None = None
) -> SourceRef:
    return SourceRef(file, line, column, element)
