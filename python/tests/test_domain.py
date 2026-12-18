"""Portable domain: coordinates, thresholds, aliases and rule extension."""

from __future__ import annotations

import pytest

from xprax.css import resolve_vars
from xprax.domain import (
    RuleMeta,
    RuleRegistry,
    SourceRef,
    TextContrastFact,
    TextCoordinates,
)
from xprax.rules import (
    contrast,
    default_rules,
    evaluate_text_contrast,
    suggest_foreground,
)

SAMPLE = "aÜ✓😀z"


def test_coordinate_systems_round_trip():
    for offset in range(len(SAMPLE) + 1):
        point = TextCoordinates(SAMPLE, offset)
        assert TextCoordinates.from_utf16(SAMPLE, point.utf16()).offset == offset
        assert TextCoordinates.from_byte(SAMPLE, point.byte()).offset == offset
    # The emoji is one code point, two UTF-16 units and four UTF-8 bytes.
    assert TextCoordinates(SAMPLE, 4).utf16() == 5
    assert TextCoordinates(SAMPLE, 4).byte() == 10


def test_unrounded_thresholds_and_large_text():
    boundary = contrast("#777777", "#ffffff")
    assert boundary["ratio"] < 4.5
    assert f"{boundary['ratio']:.1f}" == "4.5"
    assert contrast("#767676", "#ffffff")["ratio"] >= 4.5
    normal = TextContrastFact(
        target="web:.",
        source=SourceRef("index.html", 1, 1),
        applicability="Normal text",
        evidence_origin="static-source",
        text="#777777",
        surface="#ffffff",
        text_size="normal",
    )
    large = TextContrastFact(
        target="web:.",
        source=SourceRef("index.html", 1, 1),
        applicability="Large text",
        evidence_origin="static-source",
        text="#777777",
        surface="#ffffff",
        text_size="large",
    )
    assert evaluate_text_contrast(normal) is not None
    assert evaluate_text_contrast(large) is None


def test_cyclic_aliases_are_explicit_not_guessed():
    value, missing = resolve_vars("var(--a)", {"--a": "var(--b)", "--b": "var(--a)"})
    assert value is None
    assert missing == "recursive custom property"
    value, missing = resolve_vars("var(--a, #123456)", {})
    assert (value, missing) == ("#123456", None)


@pytest.mark.parametrize("value", ["#12", "#gggggg", "rgb(1,2)", "hsl(0,0%,0%)", ""])
def test_malformed_colors_are_unsupported(value: str):
    from xprax.css import parse_color

    parsed = parse_color(value)
    assert parsed.unsupported or parsed.hex is None


def test_a_new_rule_needs_no_output_interface_change():
    registry = RuleRegistry()
    registry.register(
        RuleMeta("demo.rule", "1", "Demo", "A demo applicability", "Demo 1")
    )
    assert registry.get("demo.rule").title == "Demo"
    assert [rule.id for rule in registry.list()] == ["demo.rule"]
    with pytest.raises(ValueError):
        registry.register(RuleMeta("demo.rule", "2", "Again", "x"))
    assert "web.text-contrast" in [rule.id for rule in default_rules().list()]


def test_suggestion_is_validated_against_the_same_threshold():
    suggestion = suggest_foreground("#777777", "#ffffff", 4.5)
    assert suggestion == "#767676"
    assert contrast(suggestion, "#ffffff")["ratio"] >= 4.5
