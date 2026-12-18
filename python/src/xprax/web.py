"""Web adapter: structured HTML, CSS cascade and text-contrast facts."""

from __future__ import annotations

import os
import re
from dataclasses import dataclass

from .css import (
    Cascade,
    Declaration,
    ElementInfo,
    Rule,
    cascade,
    parse_color,
    parse_css,
    parse_inline_style,
    resolve_vars,
)
from .domain import (
    ADAPTER_CONTRACT_VERSION,
    AdapterResult,
    Gap,
    Repair,
    SourceRef,
    Target,
    TextContrastFact,
)
from .html import Element, scan_html

CANVAS = "#ffffff"


def _inside(root: str, path: str) -> bool:
    base = os.path.realpath(root)
    try:
        real = os.path.realpath(path)
    except OSError:
        return False
    return real == base or real.startswith(base + os.sep)


def _gap(
    target: Target,
    file: str,
    line: int,
    column: int,
    element: str | None,
    kind: str,
    summary: str,
) -> Gap:
    source = SourceRef(os.path.relpath(file, target.root), line, column, element)
    return Gap(
        id=f"web:{source.file}:{line}:{column}:{kind}",
        rule_id="web.text-contrast",
        target=target.id,
        source=source,
        kind=kind,  # type: ignore[arg-type]
        summary=summary,
        consequence="Contrast for this text is unverified.",
        verification="Resolve the value or provide runtime evidence.",
    )


def _font(value: str | None, inherited: float, root: float = 16) -> float | None:
    if not value:
        return None
    match = re.search(r"(\d+(?:\.\d+)?)(px|rem|em|%|pt)", value, re.IGNORECASE)
    if not match:
        return None
    size = float(match.group(1))
    unit = match.group(2).lower()
    if unit == "px":
        return size
    if unit == "pt":
        return size * 4 / 3
    if unit == "rem":
        return size * root
    if unit == "%":
        return inherited * (size / 100)
    return inherited * size


def _font_weight(value: str | None) -> int | None:
    if not value:
        return None
    text = value.strip()
    if text == "bold":
        return 700
    if text == "normal":
        return 400
    match = re.match(r"-?\d+", text)
    return int(match.group(0)) if match else None


@dataclass
class _Computed:
    element: ElementInfo
    winners: dict[str, Cascade]
    background: str | None = None
    display: str | None = None
    visibility: str | None = None
    opacity: str | None = None


def _element_info(element: Element | None) -> ElementInfo:
    if element is None:
        return ElementInfo("#document")
    return ElementInfo(
        tag=element.tag,
        id=element.attrs.get("id"),
        classes=tuple(filter(None, element.attrs.get("class", "").split())),
    )


@dataclass
class WebAdapter:
    id: str = "web"
    version: str = "1"
    contract_version: str = ADAPTER_CONTRACT_VERSION

    def supports(self, target: Target) -> bool:
        return target.kind == "web"

    def extract(self, target: Target) -> AdapterResult:
        facts: list[TextContrastFact] = []
        gaps: list[Gap] = []
        inputs: set[str] = set()
        checked = 0
        for file in target.files:
            inputs.add(file)
            try:
                with open(file, encoding="utf-8", newline="") as handle:
                    source = handle.read()
            except OSError:
                gaps.append(
                    _gap(target, file, 1, 1, None, "unreadable", "Cannot read file")
                )
                continue
            scan = scan_html(source)
            rules: list[Rule] = []
            limitations: list[str] = []
            for css, line in scan.styles:
                parsed = parse_css(css, line)
                rules.extend(parsed.rules)
                limitations.extend(parsed.limitations)
            for href, line in scan.links:
                if (
                    not href
                    or re.match(r"^(?:[a-z]+:)?//", href, re.IGNORECASE)
                    or href.startswith("data:")
                ):
                    gaps.append(
                        _gap(
                            target,
                            file,
                            line,
                            1,
                            "link",
                            "unsupported",
                            f"External stylesheet not fetched: {href}",
                        )
                    )
                    continue
                path = os.path.join(os.path.dirname(file), re.split(r"[?#]", href)[0])
                if not _inside(target.root, path) or not os.path.exists(path):
                    gaps.append(
                        _gap(
                            target,
                            file,
                            line,
                            1,
                            "link",
                            "unreadable",
                            f"Linked stylesheet is outside the project or missing: {href}",
                        )
                    )
                    continue
                with open(path, encoding="utf-8", newline="") as handle:
                    parsed = parse_css(handle.read())
                rules.extend(parsed.rules)
                limitations.extend(parsed.limitations)
                inputs.add(path)
            if limitations:
                unique = sorted(set(limitations))
                gaps.append(
                    _gap(
                        target,
                        file,
                        1,
                        1,
                        None,
                        "unsupported",
                        "CSS not evaluated: " + "; ".join(unique),
                    )
                )
            for item in scan.texts:
                parent = item.parent
                chain = [*parent.ancestors(), parent]
                if any(
                    element.tag in {"script", "style", "template", "title", "head"}
                    for element in chain
                ):
                    continue
                computed: list[_Computed] = []
                properties: dict[str, str] = {}
                color = "#000000"
                size: float = 16
                weight = 400
                hidden = False
                uncertain: str | None = None
                for element in chain:
                    info = _element_info(element)
                    ancestors = [_element_info(item) for item in element.ancestors()]
                    inline: list[Declaration] = []
                    style_span = element.attr_spans.get("style")
                    if style_span:
                        inline = parse_inline_style(
                            style_span.value,
                            style_span.line,
                            style_span.column,
                        )
                    for declaration in inline:
                        if declaration.important:
                            uncertain = f"!important ignored at {declaration.property}"
                    winners = cascade(rules, info, ancestors, inline)
                    entry = _Computed(
                        element=info,
                        winners=winners,
                        display=winners["display"].value
                        if "display" in winners
                        else None,
                        visibility=winners["visibility"].value
                        if "visibility" in winners
                        else None,
                        opacity=winners["opacity"].value
                        if "opacity" in winners
                        else None,
                        background=(
                            winners["background-color"].value
                            if "background-color" in winners
                            else winners["background"].value
                            if "background" in winners
                            else None
                        ),
                    )
                    computed.append(entry)
                    if "hidden" in element.attrs:
                        hidden = True
                    if entry.display == "none" or entry.visibility == "hidden":
                        hidden = True
                    if entry.opacity and float(entry.opacity) < 1:
                        uncertain = f"opacity {entry.opacity} not composited"
                    for prop, winner in winners.items():
                        if prop.startswith("--"):
                            resolved, _ = resolve_vars(winner.value, properties)
                            if resolved:
                                properties[prop] = resolved
                    ink = winners.get("color")
                    if ink:
                        resolved, missing = resolve_vars(ink.value, properties)
                        if missing:
                            uncertain = f"Custom property {missing} is not resolvable"
                        else:
                            parsed = parse_color(resolved or "")
                            if parsed.unsupported:
                                uncertain = parsed.unsupported
                            elif parsed.alpha < 1:
                                uncertain = (
                                    f"Alpha text color {resolved} not composited"
                                )
                            elif parsed.hex:
                                color = parsed.hex
                    shorthand = winners["font"].value if "font" in winners else None
                    resolved_size = _font(
                        winners["font-size"].value if "font-size" in winners else None,
                        size,
                    )
                    if resolved_size is None:
                        resolved_size = _font(shorthand, size)
                    if resolved_size is not None:
                        size = resolved_size
                    resolved_weight = _font_weight(
                        winners["font-weight"].value
                        if "font-weight" in winners
                        else None
                    )
                    if resolved_weight is None:
                        match = re.match(r"^\s*(\d{3}|bold|normal)", shorthand or "")
                        resolved_weight = _font_weight(
                            match.group(1) if match else None
                        )
                    if resolved_weight is not None:
                        weight = resolved_weight
                    important = next(
                        (
                            winner
                            for winner in winners.values()
                            if winner.declaration.important
                        ),
                        None,
                    )
                    if important:
                        uncertain = f"!important at {important.declaration.property}"
                if hidden:
                    continue
                checked += 1
                line, column = item.line, item.column
                element_path = parent.path
                if uncertain:
                    gaps.append(
                        _gap(
                            target,
                            file,
                            line,
                            column,
                            element_path,
                            "dynamic",
                            uncertain,
                        )
                    )
                    continue
                surface: str | None = None
                dynamic = False
                for entry in reversed(computed):
                    background = entry.background
                    if not background:
                        continue
                    if re.search(r"gradient|url\(", background, re.IGNORECASE):
                        dynamic = True
                        break
                    token = re.search(
                        r"#[0-9a-f]{3,8}|rgba?\([^)]*\)|\b(?:black|white|transparent)\b",
                        background,
                        re.IGNORECASE,
                    )
                    parsed = parse_color(token.group(0) if token else background)
                    if parsed.unsupported:
                        dynamic = True
                        break
                    if parsed.alpha == 0:
                        continue
                    if parsed.alpha < 1:
                        dynamic = True
                        break
                    if parsed.hex:
                        surface = parsed.hex
                    break
                if dynamic or (
                    not surface
                    and any(
                        entry.background
                        and re.search(
                            r"gradient|url\(", entry.background, re.IGNORECASE
                        )
                        for entry in computed
                    )
                ):
                    gaps.append(
                        _gap(
                            target,
                            file,
                            line,
                            column,
                            element_path,
                            "dynamic",
                            "Background is not a provable opaque solid color",
                        )
                    )
                    continue
                surface = surface or CANVAS
                large = size >= 24 or (size >= 18.66 and weight >= 700)
                literal = (
                    len(computed) == 1
                    and "color" in computed[0].winners
                    and computed[0].winners["color"].inline
                    and "background-color" in computed[0].winners
                    and computed[0].winners["background-color"].inline
                )
                repair = _repair_for(
                    source,
                    parent,
                    computed[-1].winners.get("color"),
                )
                facts.append(
                    TextContrastFact(
                        target=target.id,
                        source=SourceRef(
                            os.path.relpath(file, target.root),
                            line,
                            column,
                            element_path,
                        ),
                        applicability=(
                            f"{'Large' if large else 'Normal'} text on an opaque "
                            "solid background"
                        ),
                        evidence_origin="static-source",
                        text=color,
                        surface=surface,
                        text_size="large" if large else "normal",
                        cause="literal" if literal else "cascaded",
                        repair=repair,
                    )
                )
        return AdapterResult(
            facts=list(facts),
            gaps=gaps,
            checked=checked,
            inputs=sorted(inputs),
        )


def _repair_for(source: str, parent: Element, winner: Cascade | None) -> Repair | None:
    if winner is None or not winner.inline:
        return None
    if not re.fullmatch(r"#[0-9a-f]{6}", winner.value, re.IGNORECASE):
        return None
    style_span = parent.attr_spans.get("style")
    if style_span is None:
        return None
    value_start = style_span.start
    style = parent.attrs.get("style", "")
    pattern = re.compile(r"(?:^|;)\s*color\s*:\s*([^;]+)", re.IGNORECASE)
    for match in pattern.finditer(style):
        value = match.group(1).strip()
        if value != winner.value:
            continue
        offset = match.start(1) + match.group(1).index(value)
        start = value_start + offset
        if source[start : start + len(value)] == value:
            # Repair ranges are bytes in the original file; the source text
            # may contain multi-byte characters before this literal.
            return Repair(
                len(source[:start].encode("utf-8")),
                len(source[: start + len(value)].encode("utf-8")),
                value,
            )
        break
    return None
