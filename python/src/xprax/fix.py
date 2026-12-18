"""Guarded repair: preview a diff, apply only a verified unique literal."""

from __future__ import annotations

import contextlib
import hashlib
import os
import stat
import tempfile
from dataclasses import dataclass
from typing import Any

from .check import check_project
from .domain import EvaluationResult, Finding
from .rules import suggest_foreground


@dataclass
class FixPlan:
    finding: str
    root: str
    file: str
    display: str
    start: int  # bytes in the original file
    end: int
    before: str
    after: str
    digest: str
    line: int
    source: str  # decoded original text for the diff
    start_cp: int = 0
    end_cp: int = 0


@dataclass
class Refusal:
    finding: str
    reason: str


def _digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _inside(root: str, path: str) -> bool:
    base = os.path.realpath(root)
    real = os.path.realpath(path)
    return real == base or real.startswith(base + os.sep)


def _observed(finding: Finding) -> dict[str, Any]:
    return finding.observed if isinstance(finding.observed, dict) else {}


def _minimum(finding: Finding) -> float:
    expected = finding.expected
    return float(expected.get("minimum", 4.5)) if isinstance(expected, dict) else 4.5


def plan_fixes(
    result: EvaluationResult, root: str
) -> tuple[list[FixPlan], list[Refusal]]:
    plans: list[FixPlan] = []
    refused: list[Refusal] = []
    for finding in result.findings:
        repair = finding.repair
        if repair is None:
            refused.append(
                Refusal(finding.id, "not a directly authored foreground literal")
            )
            continue
        file = os.path.abspath(os.path.join(root, finding.source.file))
        try:
            if os.path.islink(file):
                raise OSError("symlinked source")
            if not _inside(root, file):
                raise OSError("path escapes the project root")
        except OSError as error:
            refused.append(Refusal(finding.id, str(error)))
            continue
        try:
            with open(file, "rb") as handle:
                raw = handle.read()
        except OSError as error:
            refused.append(Refusal(finding.id, str(error)))
            continue
        source = raw.decode("utf-8")
        before = repair.before.encode("utf-8")
        if (
            repair.start < 0
            or repair.end > len(raw)
            or raw[repair.start : repair.end] != before
        ):
            refused.append(Refusal(finding.id, "stale source range"))
            continue
        if raw.count(before) != 1:
            refused.append(
                Refusal(finding.id, "literal is shared or ambiguous in this file")
            )
            continue
        if any(
            plan.file == file and repair.start < plan.end and plan.start < repair.end
            for plan in plans
        ):
            refused.append(
                Refusal(finding.id, "conflicting edit for the same source range")
            )
            continue
        observed = _observed(finding)
        after = suggest_foreground(
            str(observed.get("text", "")),
            str(observed.get("surface", "")),
            _minimum(finding),
        )
        plans.append(
            FixPlan(
                finding=finding.id,
                root=root,
                file=file,
                display=finding.source.file,
                start=repair.start,
                end=repair.end,
                before=repair.before,
                after=after,
                digest=_digest(raw),
                line=finding.source.line or 1,
                source=source,
                start_cp=len(raw[: repair.start].decode("utf-8")),
                end_cp=len(raw[: repair.end].decode("utf-8")),
            )
        )
    return plans, refused


def plan_diff(plan: FixPlan) -> str:
    line_start = plan.source.rfind("\n", 0, plan.start_cp) + 1
    line_end = plan.source.find("\n", plan.end_cp)
    end = len(plan.source) if line_end < 0 else line_end
    old_line = plan.source[line_start:end]
    new_line = (
        plan.source[line_start : plan.start_cp]
        + plan.after
        + plan.source[plan.end_cp : end]
    )
    return (
        f"--- a/{plan.display}\n+++ b/{plan.display}\n"
        f"@@ -{plan.line},1 +{plan.line},1 @@\n-{old_line}\n+{new_line}\n"
    )


def apply_plan(plan: FixPlan) -> dict[str, Any]:
    try:
        if os.path.islink(plan.file):
            return {"applied": False, "reason": "source became a symlink"}
        if not _inside(plan.root, plan.file):
            return {"applied": False, "reason": "path escapes the project root"}
        with open(plan.file, "rb") as handle:
            raw = handle.read()
    except OSError as error:
        return {"applied": False, "reason": str(error)}
    if _digest(raw) != plan.digest:
        return {"applied": False, "reason": "source changed since the plan"}
    before = plan.before.encode("utf-8")
    if raw[plan.start : plan.end] != before:
        return {"applied": False, "reason": "range no longer holds the expected text"}
    if raw.count(before) != 1:
        return {"applied": False, "reason": "literal is no longer unique"}
    after = plan.after.encode("utf-8")
    updated = raw[: plan.start] + after + raw[plan.end :]
    if updated == raw:
        return {"applied": False, "reason": "no change"}
    mode = stat.S_IMODE(os.stat(plan.file).st_mode)
    try:
        descriptor, temporary = tempfile.mkstemp(
            prefix=os.path.basename(plan.file) + ".xprax-",
            dir=os.path.dirname(plan.file),
        )
    except OSError as error:
        return {"applied": False, "reason": str(error)}
    try:
        with os.fdopen(descriptor, "wb") as handle:
            handle.write(updated)
        os.chmod(temporary, mode)
        os.replace(temporary, plan.file)
    except OSError as error:
        with contextlib.suppress(OSError):
            os.unlink(temporary)
        return {"applied": False, "reason": str(error)}
    return {"applied": True}


@dataclass
class FixOutcome:
    mode: str
    exit: int
    plans: list[FixPlan]
    refused: list[Refusal]
    applied: list[dict[str, Any]]
    result: EvaluationResult


def fix_project(root: str, apply: bool, run_id: str | None = None) -> FixOutcome:
    before = check_project(root, run_id=run_id)
    plans, refused = plan_fixes(before, root)
    if not apply:
        return FixOutcome(
            mode="preview",
            exit=0 if plans or not before.findings else 2,
            plans=plans,
            refused=refused,
            applied=[],
            result=before,
        )
    applied = [{"finding": plan.finding, **apply_plan(plan)} for plan in plans]
    result = check_project(root)
    return FixOutcome(
        mode="apply",
        exit=result.exit,
        plans=plans,
        refused=refused,
        applied=applied,
        result=result,
    )
