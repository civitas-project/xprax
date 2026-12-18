"""Human-readable projection of one evaluation result."""

from __future__ import annotations

from .domain import EvaluationResult


def label(exit_code: int) -> str:
    return "PASS" if exit_code == 0 else "FAIL" if exit_code == 1 else "INCOMPLETE"


def human(result: EvaluationResult) -> str:
    lines = [f"xprax check · {result.profile} · {result.root}"]
    for project in result.projects:
        lines.extend(
            [
                "",
                f"{project.kind} {project.id} · {label(project.exit)} · "
                f"{project.checked} checked",
            ]
        )
        for finding in project.findings:
            observed = finding.observed
            expected = finding.expected
            ratio = observed.get("ratio") if isinstance(observed, dict) else None
            ratio_text = f"{ratio:.2f}" if isinstance(ratio, (int, float)) else "?"
            minimum = expected.get("minimum") if isinstance(expected, dict) else None
            text = observed.get("text") if isinstance(observed, dict) else None
            surface = observed.get("surface") if isinstance(observed, dict) else None
            lines.extend(
                [
                    f"  FAIL {finding.rule_id} {finding.source.file}:"
                    f"{finding.source.line or 1}:{finding.source.column or 1}",
                    f"       {text} on {surface} = {ratio_text}:1 < {minimum}:1",
                    f"       {finding.message}",
                    f"       {finding.verification}",
                ]
            )
        for gap in project.gaps:
            where = f" ({gap.source.file}:{gap.source.line or 1})" if gap.source else ""
            lines.append(f"  GAP  {gap.summary}{where}")
    lines.extend(
        [
            "",
            f"{result.summary['findings']} finding(s), {result.summary['gaps']} "
            f"gap(s), exit {result.exit}",
        ]
    )
    return "\n".join(lines)
