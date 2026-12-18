"""Explain one finding by exact id, id prefix or rule id."""

from __future__ import annotations

from typing import Any

from .domain import EvaluationResult


def explain(result: EvaluationResult, reference: str) -> dict[str, Any] | None:
    matches = [
        finding
        for finding in result.findings
        if finding.id == reference
        or finding.id.startswith(reference)
        or finding.rule_id == reference
    ]
    if len(matches) > 1:
        return {"ambiguous": [match.id for match in matches]}
    if not matches:
        return None
    finding = matches[0]
    expected = finding.expected if isinstance(finding.expected, dict) else {}
    return {
        "reference": finding.id,
        "rule": {
            "id": finding.rule_id,
            "version": finding.rule_version,
            "standard": expected.get("standard"),
        },
        "location": finding.source.to_dict(),
        "certainty": finding.certainty,
        "observed": finding.observed,
        "expected": finding.expected,
        "cause": finding.cause,
        "consequence": finding.consequence,
        "verification": finding.verification,
        "gaps": [
            {
                "id": gap.id,
                "summary": gap.summary,
                "verification": gap.verification,
            }
            for gap in result.gaps
            if not gap.target or gap.target == finding.target
        ],
    }


def explain_text(explanation: dict[str, Any]) -> str:
    observed = explanation.get("observed") or {}
    rule = explanation["rule"]
    location = explanation["location"]
    standard = f" ({rule['standard']})" if rule.get("standard") else ""
    lines = [
        explanation["reference"],
        f"  rule        {rule['id']} v{rule['version']}{standard}",
        f"  location    {location['file']}:{location.get('line', 1)}:"
        f"{location.get('column', 1)}"
        + (f" · {location['element']}" if location.get("element") else ""),
        f"  certainty   {explanation['certainty']}",
        "  observed    "
        + " ".join(f"{key}={value}" for key, value in observed.items()),
        f"  cause       {explanation['cause']['confidence']}: "
        f"{explanation['cause']['summary']}",
        f"  consequence {explanation['consequence']}",
        f"  verify      {explanation['verification']}",
    ]
    for gap in explanation["gaps"]:
        suffix = f" · {gap['verification']}" if gap.get("verification") else ""
        lines.append(f"  gap         {gap['summary']}{suffix}")
    return "\n".join(lines)
