"""Rule metadata and evaluation. Rules are pure functions over typed facts."""

from __future__ import annotations

from .domain import (
    AccessibleNameFact,
    Fact,
    Finding,
    InteractionFact,
    RuleMeta,
    RuleRegistry,
    TextContrastFact,
    TokenUsageFact,
    VisualBoundsFact,
)


def _rgb(hex_value: str) -> tuple[int, int, int]:
    if not isinstance(hex_value, str) or len(hex_value) != 7 or hex_value[0] != "#":
        raise ValueError("Expected opaque #RRGGBB")
    return tuple(int(hex_value[index : index + 2], 16) for index in (1, 3, 5))  # type: ignore[return-value]


def luminance(channels: tuple[int, int, int]) -> float:
    total = 0.0
    for weight, value in zip((0.2126, 0.7152, 0.0722), channels, strict=True):
        channel = value / 255
        total += weight * (
            channel / 12.92
            if channel <= 0.04045
            else ((channel + 0.055) / 1.055) ** 2.4
        )
    return total


def contrast(text: str, surface: str) -> dict[str, float | bool]:
    a = luminance(_rgb(text))
    b = luminance(_rgb(surface))
    ratio = (max(a, b) + 0.05) / (min(a, b) + 0.05)
    return {"ratio": ratio, "minimum": 4.5, "pass": ratio >= 4.5}


def suggest_ink(surface: str) -> str:
    return (
        "#000000"
        if contrast("#000000", surface)["ratio"]
        >= contrast("#ffffff", surface)["ratio"]
        else "#ffffff"
    )


def suggest_foreground(text: str, surface: str, minimum: float) -> str:
    ink = _rgb(text)
    direction = (
        -1
        if contrast("#000000", surface)["ratio"] > contrast("#ffffff", surface)["ratio"]
        else 1
    )
    for step in range(1, 256):
        candidate = "#" + "".join(
            f"{max(0, min(255, value + direction * step)):02x}" for value in ink
        )
        if contrast(candidate, surface)["ratio"] >= minimum:
            return candidate
    return suggest_ink(surface)


TEXT_CONTRAST = RuleMeta(
    id="web.text-contrast",
    version="1",
    title="Text contrast",
    applicability="Visible text on an opaque solid background",
    standard="WCAG 2.2 SC 1.4.3",
)

FLUTTER_TEXT_CONTRAST = RuleMeta(
    id="flutter.text-contrast",
    version="1",
    title="Flutter text contrast",
    applicability="Flutter Text with constant foreground and surface colors",
    standard="WCAG 2.2 SC 1.4.3",
)

TOKEN_POLICY = RuleMeta(
    id="design.token-policy",
    version="1",
    title="Declared token policy",
    applicability="A project policy declares which tokens may be used",
)

ACCESSIBLE_NAME = RuleMeta(
    id="a11y.accessible-name",
    version="1",
    title="Accessible name",
    applicability="Native button with static HTML content",
    standard="WCAG 2.2 SC 4.1.2",
)

INTERACTION_EFFECTS = RuleMeta(
    id="interaction.effects",
    version="1",
    title="Interaction effects",
    applicability="An explicit external confirmation trace",
)

VISUAL_CLIPPING = RuleMeta(
    id="visual.clipping",
    version="1",
    title="Content clipping",
    applicability="An explicit viewport and layout snapshot with measured bounds",
)


def default_rules() -> RuleRegistry:
    registry = RuleRegistry()
    for rule in (
        TEXT_CONTRAST,
        FLUTTER_TEXT_CONTRAST,
        TOKEN_POLICY,
        ACCESSIBLE_NAME,
        INTERACTION_EFFECTS,
        VISUAL_CLIPPING,
    ):
        registry.register(rule)
    return registry


def evaluate_fact(fact: Fact) -> Finding | None:
    if isinstance(fact, TextContrastFact):
        return evaluate_text_contrast(fact)
    if isinstance(fact, TokenUsageFact):
        return evaluate_token_usage(fact)
    if isinstance(fact, AccessibleNameFact):
        return evaluate_accessible_name(fact)
    if isinstance(fact, InteractionFact):
        return evaluate_interaction(fact)
    if isinstance(fact, VisualBoundsFact):
        return evaluate_visual_bounds(fact)
    return None


def evaluate_text_contrast(fact: TextContrastFact) -> Finding | None:
    ratio = contrast(fact.text, fact.surface)["ratio"]
    minimum = 3.0 if fact.text_size == "large" else 4.5
    if ratio >= minimum:
        return None
    alternative = suggest_foreground(fact.text, fact.surface, minimum)
    alternative_ratio = contrast(alternative, fact.surface)["ratio"]
    validated = alternative_ratio >= minimum
    source = fact.source
    return Finding(
        id=f"web.text-contrast:{source.file}:{source.line or 1}:{source.column or 1}",
        rule_id=TEXT_CONTRAST.id,
        rule_version=TEXT_CONTRAST.version,
        target=fact.target,
        applicability=fact.applicability,
        evidence_origin=fact.evidence_origin,
        source=source,
        expected={"minimum": minimum, "standard": TEXT_CONTRAST.standard},
        observed={"text": fact.text, "surface": fact.surface, "ratio": ratio},
        severity="error",
        certainty="verified",
        cause={
            "confidence": "inferred" if fact.cause == "literal" else "unknown",
            "summary": (
                "Literal foreground and background colors on this element"
                if fact.cause == "literal"
                else "Colors come from inherited or cascaded rules; the source "
                "rule is the cause"
            ),
        },
        message=(
            f"Text {fact.text} on {fact.surface} has contrast {ratio:.2f}:1, "
            f"below {minimum:g}:1."
        ),
        consequence="Low-vision users may be unable to read this text.",
        verification=(
            f"Use {alternative} ({alternative_ratio:.2f}:1) for this text and "
            "re-run xprax check."
            if validated
            else "Verify the rendered pair with runtime contrast evidence."
        ),
        repair=fact.repair,
    )


def evaluate_token_usage(
    fact: TokenUsageFact, policy: set[str] | None = None
) -> Finding | None:
    """A declared token is only a defect when a policy says it is forbidden."""
    allowed = policy if policy is not None else set()
    if not allowed or fact.token in allowed:
        return None
    source = fact.source
    return Finding(
        id=f"design.token-policy:{source.file}:{source.line or 1}:{fact.token}",
        rule_id=TOKEN_POLICY.id,
        rule_version=TOKEN_POLICY.version,
        target=fact.target,
        applicability=fact.applicability,
        evidence_origin=fact.evidence_origin,
        source=source,
        expected={"allowed": sorted(allowed)},
        observed={"token": fact.token, "value": fact.value},
        severity="warning",
        certainty="verified",
        cause={
            "confidence": "inferred",
            "summary": "Token is outside the declared policy",
        },
        message=f"Token {fact.token} is not allowed by the project policy.",
        consequence="Design intent and implementation drift apart.",
        verification="Replace the token or update the explicit policy.",
    )


def evaluate_accessible_name(fact: AccessibleNameFact) -> Finding | None:
    if fact.name:
        return None
    source = fact.source
    return Finding(
        id=f"a11y.accessible-name:{source.file}:{source.line or 1}:{source.column or 1}",
        rule_id=ACCESSIBLE_NAME.id,
        rule_version=ACCESSIBLE_NAME.version,
        target=fact.target,
        applicability=fact.applicability,
        evidence_origin=fact.evidence_origin,
        source=source,
        expected={"name": "non-empty accessible name"},
        observed={"element": fact.element, "name": None},
        severity="error",
        certainty="verified",
        cause={"confidence": "inferred", "summary": "No text, label or aria-label"},
        message=f"<{fact.element}> has no accessible name.",
        consequence="Screen-reader users cannot identify the control.",
        verification="Add visible text, a label or an aria-label and re-check.",
    )


def evaluate_interaction(fact: InteractionFact) -> Finding | None:
    problems: list[str] = []
    if fact.effects > 1:
        problems.append(f"{fact.effects} effects for one action")
    if (
        fact.focus_before
        and fact.focus_after
        and fact.focus_before != fact.focus_after
        and fact.action != "open"
    ):
        problems.append(
            f"focus lost: {fact.focus_before} -> {fact.focus_after or 'none'}"
        )
    if not problems:
        return None
    source = fact.source
    return Finding(
        id=f"interaction.effects:{source.file}:{source.line or 1}:{fact.action}",
        rule_id=INTERACTION_EFFECTS.id,
        rule_version=INTERACTION_EFFECTS.version,
        target=fact.target,
        applicability=fact.applicability,
        evidence_origin=fact.evidence_origin,
        source=source,
        expected={"effects": 1, "focus": "preserved or deliberately moved"},
        observed={
            "effects": fact.effects,
            "focusBefore": fact.focus_before,
            "focusAfter": fact.focus_after,
        },
        severity="warning",
        certainty="verified",
        cause={"confidence": "inferred", "summary": "; ".join(problems)},
        message=f"Action {fact.action}: " + "; ".join(problems) + ".",
        consequence="Users may trigger an action twice or lose their place.",
        verification="Re-record the trace with one effect and explicit focus.",
    )


def evaluate_visual_bounds(fact: VisualBoundsFact) -> Finding | None:
    width, height = fact.viewport
    content_width, content_height = fact.content
    clipped = (
        fact.required
        and not fact.scrollable
        and (content_width > width or content_height > height)
    )
    if not clipped:
        return None
    source = fact.source
    return Finding(
        id=f"visual.clipping:{source.file}:{source.line or 1}:{source.column or 1}",
        rule_id=VISUAL_CLIPPING.id,
        rule_version=VISUAL_CLIPPING.version,
        target=fact.target,
        applicability=fact.applicability,
        evidence_origin=fact.evidence_origin,
        source=source,
        expected={"viewport": [width, height]},
        observed={"content": [content_width, content_height], "bounds": fact.bounds},
        severity="warning",
        certainty="verified",
        cause={
            "confidence": "inferred",
            "summary": "Required content exceeds its viewport",
        },
        message=(
            f"Required content {content_width}x{content_height} exceeds viewport "
            f"{width}x{height}."
        ),
        consequence="Part of the required content cannot be seen.",
        verification="Resize the container or mark the area as scrollable.",
    )
