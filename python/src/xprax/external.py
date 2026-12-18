"""Opt-in evidence from explicit external inputs (M97).

Every capability documents how its input is obtained, accepts only real local
files and keeps unsupported or absent evidence visible as gaps:

* design      -- a declared token map and an explicit project policy
* a11y        -- the supported static HTML subset
* interaction -- an external confirmation trace (never collected silently)
* visual      -- an explicit viewport and layout snapshot with measured bounds
"""

from __future__ import annotations

import hashlib
import os
import re
from dataclasses import replace
from typing import Any

from .domain import (
    AccessibleNameFact,
    EvaluationResult,
    Gap,
    InteractionFact,
    SourceRef,
    TokenUsageFact,
    VisualBoundsFact,
)
from .html import Element, Text, scan_html
from .rules import (
    evaluate_accessible_name,
    evaluate_interaction,
    evaluate_token_usage,
    evaluate_visual_bounds,
)


def augment(
    result: EvaluationResult,
    findings: list[Any],
    gaps: list[Gap],
) -> EvaluationResult:
    return replace(
        result,
        findings=[*result.findings, *findings],
        gaps=[*result.gaps, *gaps],
    )


def _read(path: str) -> str:
    with open(path, encoding="utf-8", newline="") as handle:
        return handle.read()


# --- design ---------------------------------------------------------------
COLOR_DECLARATION = re.compile(
    r"(?:^|[;{\s\"'])(?:color|background(?:-color)?|border(?:-\w+)?-color|fill|stroke)"
    r"\s*:\s*([^;}\n\"'>]+)",
    re.IGNORECASE,
)
DYNAMIC_VALUE = re.compile(r"var\(|currentColor|inherit|theme\(", re.IGNORECASE)


def design_evidence(root: str, files: list[str], policy: dict[str, Any]):
    if (
        not isinstance(policy, dict)
        or not isinstance(policy.get("tokens"), dict)
        or not isinstance(policy.get("allowed"), list)
    ):
        raise ValueError(
            "Policy must be an object with a tokens map and an allowed array"
        )
    tokens = {str(value).lower(): str(name) for value, name in policy["tokens"].items()}
    allowed = {str(name) for name in policy["allowed"]}
    facts: list[TokenUsageFact] = []
    findings: list[Any] = []
    gaps: list[Gap] = []
    for file in files:
        if not file.endswith((".html", ".css")):
            continue
        text = _read(file)
        display = os.path.relpath(file, root)
        dynamic = 0
        for match in COLOR_DECLARATION.finditer(text):
            value = match.group(1).strip().lower()
            if DYNAMIC_VALUE.search(value):
                dynamic += 1
                continue
            token = tokens.get(value)
            if token is None:
                # A one-off color without a declared token is not a defect.
                continue
            line = text.count("\n", 0, match.start()) + 1
            fact = TokenUsageFact(
                target="design",
                source=SourceRef(display, line, 1),
                applicability="A project policy declares which tokens may be used",
                evidence_origin="static-source",
                token=token,
                value=value,
            )
            facts.append(fact)
            finding = evaluate_token_usage(fact, allowed)
            if finding:
                findings.append(finding)
        if dynamic:
            gaps.append(
                Gap(
                    id=f"design:{display}:dynamic",
                    rule_id="design.token-policy",
                    target="design",
                    source=SourceRef(display, 1, 1),
                    kind="dynamic",
                    summary=(
                        f"{dynamic} color declaration(s) are runtime-dependent; "
                        "token usage is unverified"
                    ),
                    verification="Resolve the value or provide runtime evidence.",
                )
            )
    return findings, gaps


# --- accessibility --------------------------------------------------------
def _text_of(element: Element) -> str:
    parts: list[str] = []
    for child in element.children:
        if isinstance(child, Text):
            parts.append(child.text)
        elif isinstance(child, Element):
            parts.append(_text_of(child))
    return " ".join(" ".join(parts).split())


def _ids(document: Element) -> dict[str, Element]:
    found: dict[str, Element] = {}

    def walk(element: Element) -> None:
        identifier = element.attrs.get("id")
        if identifier:
            found[identifier] = element
        for child in element.children:
            if isinstance(child, Element):
                walk(child)

    walk(document)
    return found


def _hidden(element: Element) -> bool:
    if "hidden" in element.attrs:
        return True
    style = element.attrs.get("style", "").lower()
    return bool(re.search(r"display\s*:\s*none|visibility\s*:\s*hidden", style))


def a11y_evidence(root: str, files: list[str]):
    findings: list[Any] = []
    gaps: list[Gap] = []
    for file in files:
        if not file.endswith(".html"):
            continue
        text = _read(file)
        scan = scan_html(text)
        display = os.path.relpath(file, root)
        identifiers = _ids(scan.document)
        for element in scan.elements:
            if element.tag != "button" or _hidden(element):
                continue
            name: str | None = None
            name_source: str | None = None
            aria = element.attrs.get("aria-label", "").strip()
            labelled = element.attrs.get("aria-labelledby", "").strip()
            visible = _text_of(element)
            if aria:
                name, name_source = aria, "aria-label"
            elif labelled:
                references = [item for item in labelled.split() if item]
                missing = [item for item in references if item not in identifiers]
                if missing:
                    gaps.append(
                        Gap(
                            id=f"a11y:{display}:{element.line}:labelledby",
                            rule_id="a11y.accessible-name",
                            target="a11y",
                            source=SourceRef(display, element.line, element.column),
                            kind="missing-evidence",
                            summary=(
                                "aria-labelledby references missing id(s): "
                                + ", ".join(missing)
                            ),
                            verification="Provide the referenced element or a static label.",
                        )
                    )
                    continue
                resolved = " ".join(
                    _text_of(identifiers[item]) for item in references
                ).strip()
                if not resolved or re.search(r"[{$]|#\{", resolved):
                    gaps.append(
                        Gap(
                            id=f"a11y:{display}:{element.line}:dynamic",
                            rule_id="a11y.accessible-name",
                            target="a11y",
                            source=SourceRef(display, element.line, element.column),
                            kind="dynamic",
                            summary="Accessible name is unresolved dynamic content",
                            verification="Render the label or supply static text.",
                        )
                    )
                    continue
                name, name_source = resolved, "aria-labelledby"
            elif visible:
                name, name_source = visible, "text"
            fact = AccessibleNameFact(
                target="a11y",
                source=SourceRef(display, element.line, element.column),
                applicability="Native button with static HTML content",
                evidence_origin="static-source",
                element="button",
                name=name,
                name_source=name_source,
            )
            finding = evaluate_accessible_name(fact)
            if finding:
                findings.append(finding)
    return findings, gaps


# --- interaction ----------------------------------------------------------
TRACE_HOST = "xprax-interaction/1"


def project_digest(root: str) -> str:
    from .discover import discover

    digest = hashlib.sha256()
    for target in discover(root).targets:
        for file in sorted(target.files):
            digest.update(os.path.relpath(file, root).encode())
            digest.update(b"\0")
            with open(file, "rb") as handle:
                digest.update(handle.read())
            digest.update(b"\0")
    return digest.hexdigest()


def interaction_evidence(root: str, trace: dict[str, Any], label: str = "trace"):
    findings: list[Any] = []
    gaps: list[Gap] = []

    def gap(kind: str, summary: str) -> None:
        gaps.append(
            Gap(
                id=f"interaction:{label}:{kind}",
                rule_id="interaction.effects",
                target="interaction",
                source=SourceRef(label, 1, 1),
                kind=kind,  # type: ignore[arg-type]
                summary=summary,
                verification="Record a complete trace on the supported host.",
            )
        )

    if not isinstance(trace, dict) or trace.get("schemaVersion") != 1:
        gap("unsupported", "Unsupported confirmation trace schema")
        return findings, gaps
    if trace.get("host") != TRACE_HOST:
        gap("unsupported", f"Trace host is not {TRACE_HOST}")
        return findings, gaps
    if trace.get("complete") is not True:
        gap("missing-evidence", "Trace is marked incomplete")
        return findings, gaps
    recorded = trace.get("sourceDigest")
    if recorded != project_digest(root):
        gap("dynamic", "Trace is stale for the current project sources")
        return findings, gaps
    actions = trace.get("actions")
    if not isinstance(actions, list) or not actions:
        gap("missing-evidence", "Trace has no actions")
        return findings, gaps
    for index, action in enumerate(actions):
        if (
            not isinstance(action, dict)
            or action.get("complete") is not True
            or not isinstance(action.get("action"), str)
            or not isinstance(action.get("effects"), int)
        ):
            gap("missing-evidence", f"Action {index} is incomplete")
            continue
        fact = InteractionFact(
            target="interaction",
            source=SourceRef(
                action.get("source", {}).get("file", label),
                action.get("source", {}).get("line", 1),
                action.get("source", {}).get("column", 1),
            ),
            applicability="An explicit external confirmation trace",
            evidence_origin="runtime-host",
            action=action["action"],
            effects=action["effects"],
            focus_before=action.get("focusBefore"),
            focus_after=action.get("focusAfter"),
            host=TRACE_HOST,
        )
        finding = evaluate_interaction(fact)
        if finding:
            findings.append(finding)
    return findings, gaps


# --- visual ---------------------------------------------------------------
def visual_evidence(snapshot: dict[str, Any], label: str = "snapshot"):
    findings: list[Any] = []
    gaps: list[Gap] = []
    if (
        not isinstance(snapshot, dict)
        or snapshot.get("schemaVersion") != 1
        or not isinstance(snapshot.get("viewport"), list)
        or len(snapshot["viewport"]) != 2
    ):
        raise ValueError("Snapshot needs schemaVersion 1 and a two-value viewport")
    viewport = (float(snapshot["viewport"][0]), float(snapshot["viewport"][1]))
    for index, element in enumerate(snapshot.get("elements", [])):
        source = (element or {}).get("source") or {}
        reference = SourceRef(
            source.get("file", label),
            source.get("line", 1),
            source.get("column", 1),
        )
        if element.get("visibility") != "measured":
            gaps.append(
                Gap(
                    id=f"visual:{reference.file}:{index}:visibility",
                    rule_id="visual.clipping",
                    target="visual",
                    source=reference,
                    kind="missing-evidence",
                    summary="No measured visibility or bounds evidence",
                    verification="Capture measured bounds from an explicit viewport.",
                )
            )
            continue
        content = element.get("content") or [
            element.get("bounds", {}).get("width", 0),
            element.get("bounds", {}).get("height", 0),
        ]
        fact = VisualBoundsFact(
            target="visual",
            source=reference,
            applicability=(
                "An explicit viewport and layout snapshot with measured bounds"
            ),
            evidence_origin="runtime-host",
            required=bool(element.get("required", False)),
            scrollable=bool(element.get("scrollable", False)),
            viewport=viewport,
            content=(float(content[0]), float(content[1])),
            bounds={
                str(key): float(value)
                for key, value in (element.get("bounds") or {}).items()
                if isinstance(value, (int, float))
            },
        )
        finding = evaluate_visual_bounds(fact)
        if finding:
            findings.append(finding)
    return findings, gaps


# --- application wrappers -------------------------------------------------
def _run(root: str):
    from .check import check_project

    return check_project(root)


def run_design(root: str, policy: dict[str, Any]) -> EvaluationResult:
    result = _run(root)
    files = sorted(
        {
            *result.files,
            *(item for project in result.projects for item in project.inputs),
        }
    )
    findings, gaps = design_evidence(root, files, policy)
    return augment(result, findings, gaps)


def run_a11y(root: str) -> EvaluationResult:
    result = _run(root)
    findings, gaps = a11y_evidence(root, result.files)
    return augment(result, findings, gaps)


def run_interaction(
    root: str, trace: dict[str, Any], label: str = "trace"
) -> EvaluationResult:
    result = _run(root)
    findings, gaps = interaction_evidence(root, trace, label)
    return augment(result, findings, gaps)


def run_visual(
    root: str, snapshot: dict[str, Any], label: str = "snapshot"
) -> EvaluationResult:
    result = _run(root)
    findings, gaps = visual_evidence(snapshot, label)
    return augment(result, findings, gaps)
