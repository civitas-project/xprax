"""Application layer: discovery, scheduling, evaluation and result assembly."""

from __future__ import annotations

import os
import time
import uuid
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from .discover import Discovery, XpraxConfig, discover, read_config
from .domain import (
    SCHEMA_VERSION,
    AdapterRegistry,
    EvaluationResult,
    Gap,
    RegisteredAdapter,
    Target,
    TargetResult,
)
from .rules import default_rules, evaluate_fact
from .session import Session

Event = dict[str, Any]
Emit = Callable[[Event], None]

LIMITATIONS = [
    "Static source only: no browser layout, cascade layers, media queries, "
    "pseudo-classes or runtime state.",
    "External stylesheets and web fonts are not fetched.",
    "Colors with alpha or gradients are reported as gaps, never guessed.",
]


def default_registry() -> AdapterRegistry:
    from .flutter import FlutterAdapter
    from .web import WebAdapter

    return (
        AdapterRegistry()
        .register(RegisteredAdapter("1", WebAdapter()))
        .register(RegisteredAdapter("1", FlutterAdapter()))
    )


def _unsupported(target: Target) -> TargetResult:
    return TargetResult(
        id=target.id,
        kind="unsupported",
        root=target.root,
        files=target.files,
        gaps=[
            Gap(
                id=f"unsupported:{target.id}",
                target=target.id,
                kind="unsupported",
                summary=target.reason or "Unsupported project",
                verification="Add a static entry point or a framework adapter.",
            )
        ],
    )


def _evaluate_target(
    target: Target,
    registry: AdapterRegistry,
    scope: str,
    profile: str,
    session: Session | None,
) -> TargetResult:
    if target.kind == "unsupported":
        return _unsupported(target)
    adapter = registry.select(target)
    if adapter is None:
        return TargetResult(
            id=target.id,
            kind=target.kind,
            root=target.root,
            files=target.files,
            gaps=[
                Gap(
                    id=f"adapter:{target.id}",
                    target=target.id,
                    kind="unsupported",
                    summary=(
                        f"No adapter for {target.kind} at contract {SCHEMA_VERSION}"
                    ),
                )
            ],
        )
    try:
        adapter_scope = f"{adapter.id}@{adapter.version}|{scope}"
        extracted = session.lookup(target, adapter_scope) if session else None
        if extracted is None:
            extracted = adapter.extract(target)
            if session:
                session.store(target, adapter_scope, extracted)
        findings = [
            finding
            for fact in extracted.facts
            if (finding := evaluate_fact(fact)) is not None
        ]
        return TargetResult(
            id=target.id,
            kind=target.kind,
            root=target.root,
            files=target.files,
            profile=profile,
            findings=findings,
            gaps=list(extracted.gaps),
            checked=extracted.checked,
            inputs=extracted.inputs,
        )
    except Exception as error:
        return TargetResult(
            id=target.id,
            kind=target.kind,
            root=target.root,
            files=target.files,
            gaps=[
                Gap(
                    id=f"adapter:{target.id}",
                    target=target.id,
                    kind="unsupported",
                    summary=f"Adapter {adapter.id} failed: {error}",
                )
            ],
        )


def check_project(
    root: str,
    target: str | None = None,
    *,
    run_id: str | None = None,
    registry: AdapterRegistry | None = None,
    profile: str = "static",
    session: Session | None = None,
    low_resource: bool = False,
    emit: Emit | None = None,
    config: XpraxConfig | None = None,
    discovery: Discovery | None = None,
) -> EvaluationResult:
    root = os.path.abspath(root)
    run_id = run_id or f"run-{int(time.time() * 1000):x}-{uuid.uuid4().hex[:8]}"
    config = config if config is not None else read_config(root)
    found = discovery or discover(root, target=target, config=config)
    registry = registry or default_registry()
    rules = default_rules()
    scope = f"{config}|rule:{','.join(rule.id + '@' + rule.version for rule in rules.list())}"
    limit = 1 if low_resource else min(4, os.cpu_count() or 1)
    if emit:
        emit({"type": "started", "target": target or "all", "root": root})
        for gap in found.gaps:
            emit({"type": "gap", "gap": gap.to_dict()})

    projects: list[TargetResult | None] = [None] * len(found.targets)
    with ThreadPoolExecutor(
        max_workers=max(1, min(limit, len(found.targets) or 1))
    ) as pool:
        futures = {
            pool.submit(
                _evaluate_target, item, registry, scope, profile, session
            ): index
            for index, item in enumerate(found.targets)
        }
        # Emit in target order even when extraction completes out of order.
        queued: dict[int, list[Event]] = {}
        next_index = 0

        def flush() -> None:
            nonlocal next_index
            while next_index in queued:
                if emit:
                    for event in queued.pop(next_index):
                        emit(event)
                next_index += 1

        for future in futures:
            index = futures[future]
            result = future.result()
            projects[index] = result
            queued[index] = [
                *(
                    {"type": "finding", "finding": finding.to_dict()}
                    for finding in result.findings
                ),
                *({"type": "gap", "gap": gap.to_dict()} for gap in result.gaps),
            ]
            flush()
    finished = [project for project in projects if project is not None]
    gaps: list[Gap] = [*found.gaps]
    for project in finished:
        gaps.extend(project.gaps)
    if not finished:
        gaps.append(
            Gap(
                id="discovery:none",
                target="discovery",
                kind="unsupported",
                summary=(
                    f"No supported project found under {root}. Add an HTML file or "
                    "pubspec.yaml, or pass --target."
                ),
                verification="Create a supported project or select one with --target.",
            )
        )
    findings = [finding for project in finished for finding in project.findings]
    checked = sum(project.checked for project in finished)
    if finished and checked == 0 and not findings and not gaps:
        gaps.append(
            Gap(
                id="coverage:none",
                target="all",
                kind="missing-evidence",
                summary="No applicable text was found; nothing could be checked.",
                verification="Add visible text with a resolvable background.",
            )
        )
    if emit:
        for gap in gaps[len(found.gaps) :]:
            emit({"type": "gap", "gap": gap.to_dict()})
        emit({"type": "progress", "phase": "evaluated", "checked": checked})
    return EvaluationResult(
        run_id=run_id,
        target=target or "all",
        root=root,
        files=[file for project in finished for file in project.files],
        findings=findings,
        gaps=gaps,
        projects=finished,
        checked=checked,
        limitations=LIMITATIONS,
        profile=profile,
    )


__all__ = ["Emit", "Event", "check_project", "default_registry"]
