"""Reproducible comparison against an explicit baseline or prior snapshot.

Identity is semantic: rule, target-relative file, element path and observed
pair, never line numbers. A finding that disappeared only because its target
or file is no longer covered is reported as unverified, never resolved.
"""

from __future__ import annotations

import hashlib
import json
import os
from typing import Any

from .domain import EvaluationResult, Finding, Gap

SNAPSHOT_SCHEMA = 1


def identity(finding: Finding) -> str:
    observed = finding.observed if isinstance(finding.observed, dict) else {}
    parts = [
        finding.rule_id,
        finding.target,
        finding.source.file,
        finding.source.element or "",
        str(observed.get("text", "")),
        str(observed.get("surface", "")),
        str(observed.get("token", "")),
        str(observed.get("element", "")),
        str(observed.get("action", "")),
    ]
    return hashlib.sha256("\0".join(parts).encode()).hexdigest()[:16]


def gap_identity(gap: Gap) -> str:
    source = gap.source
    return hashlib.sha256(
        "\0".join(
            [
                gap.rule_id or "",
                gap.target,
                source.file if source else "",
                source.element if source and source.element else "",
            ]
        ).encode()
    ).hexdigest()[:16]


def _compact(finding: Finding) -> dict[str, Any]:
    return {
        "identity": identity(finding),
        "id": finding.id,
        "ruleId": finding.rule_id,
        "target": finding.target,
        "file": finding.source.file,
        "element": finding.source.element,
        "line": finding.source.line,
        "observed": finding.observed,
        "message": finding.message,
        "verification": finding.verification,
        "certainty": finding.certainty,
    }


def snapshot(result: EvaluationResult) -> dict[str, Any]:
    """Portable snapshot: no root, run id, timestamp or absolute path."""
    findings = [_compact(finding) for finding in result.findings]
    return {
        "schemaVersion": SNAPSHOT_SCHEMA,
        "target": result.target,
        "profile": result.profile,
        "exit": result.exit,
        "summary": result.summary,
        "findings": findings,
        "gaps": [
            {
                "identity": gap_identity(gap),
                "id": gap.id,
                "kind": gap.kind,
                "target": gap.target,
                "file": gap.source.file if gap.source else None,
                "element": gap.source.element if gap.source else None,
                "summary": gap.summary,
            }
            for gap in result.gaps
        ],
        "coverage": sorted(
            {project.id for project in result.projects}
            | {
                f"{project.id}:{os.path.relpath(file, result.root)}"
                for project in result.projects
                for file in project.files
            }
        ),
    }


def digest(snapshot_value: dict[str, Any]) -> str:
    return hashlib.sha256(
        json.dumps(snapshot_value, sort_keys=True).encode()
    ).hexdigest()


def load_baseline(path: str) -> dict[str, Any]:
    with open(path, encoding="utf-8") as handle:
        value = json.load(handle)
    if (
        not isinstance(value, dict)
        or value.get("schemaVersion") != SNAPSHOT_SCHEMA
        or not isinstance(value.get("findings"), list)
        or not isinstance(value.get("coverage"), list)
    ):
        raise ValueError("Unsupported baseline snapshot")
    return value


def compare(baseline: dict[str, Any], current: EvaluationResult) -> dict[str, Any]:
    now = snapshot(current)
    baseline_items: dict[str, list[dict[str, Any]]] = {}
    for item in baseline["findings"]:
        baseline_items.setdefault(item["identity"], []).append(item)
    current_items: dict[str, list[dict[str, Any]]] = {}
    for item in now["findings"]:
        current_items.setdefault(item["identity"], []).append(item)
    current_gap_files = {
        (gap["target"], gap["file"]) for gap in now["gaps"] if gap["file"]
    }
    current_gap_elements = {
        (gap["target"], gap["file"], gap["element"])
        for gap in now["gaps"]
        if gap["file"]
    }
    coverage = set(now["coverage"])
    introduced: list[dict[str, Any]] = []
    persistent: list[dict[str, Any]] = []
    resolved: list[dict[str, Any]] = []
    unverified: list[dict[str, Any]] = []
    for key, items in current_items.items():
        if len(items) > 1:
            unverified.append(
                {
                    "identity": key,
                    "items": items,
                    "reason": "ambiguous identity in the current result",
                }
            )
        elif key in baseline_items and len(baseline_items[key]) == 1:
            persistent.append({**items[0], "previous": baseline_items[key][0]})
        elif key in baseline_items:
            unverified.append(
                {
                    "identity": key,
                    "items": items,
                    "reason": "ambiguous identity in the baseline",
                }
            )
        else:
            introduced.append(items[0])
    for key, items in baseline_items.items():
        if key in current_items:
            continue
        item = items[0] if len(items) == 1 else None
        if len(items) > 1:
            unverified.append(
                {
                    "identity": key,
                    "items": items,
                    "reason": "ambiguous identity in the baseline",
                }
            )
            continue
        assert item is not None
        target = item["target"]
        file = item["file"]
        if f"{target}:{file}" not in coverage and target not in coverage:
            unverified.append(
                {
                    "identity": key,
                    "items": [item],
                    "reason": "target or file is no longer covered",
                }
            )
        elif (target, file) in current_gap_files or (
            target,
            file,
            item.get("element"),
        ) in current_gap_elements:
            unverified.append(
                {
                    "identity": key,
                    "items": [item],
                    "reason": "coverage became a gap; a repair cannot be proven",
                }
            )
        else:
            resolved.append(item)
    exit_code = 1 if introduced else 2 if unverified else 0
    return {
        "schemaVersion": 1,
        "baseline": {
            "digest": digest(baseline),
            "exit": baseline.get("exit"),
            "summary": baseline.get("summary"),
        },
        "current": {
            "runId": current.run_id,
            "exit": current.exit,
            "summary": current.summary,
        },
        "introduced": introduced,
        "persistent": persistent,
        "resolved": resolved,
        "unverified": unverified,
        "exit": exit_code,
    }
