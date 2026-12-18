"""Flutter adapter: static Dart extraction, no Flutter SDK required."""

from __future__ import annotations

import os
from dataclasses import dataclass

from .dart import line_at, scan_dart
from .domain import (
    ADAPTER_CONTRACT_VERSION,
    AdapterResult,
    Gap,
    SourceRef,
    Target,
    TextContrastFact,
)


def dart_files(root: str) -> list[str]:
    lib = os.path.join(root, "lib")
    if not os.path.isdir(lib):
        return []
    files: list[str] = []
    for directory, names, filenames in os.walk(lib):
        names[:] = sorted(name for name in names if not name.startswith("."))
        for name in sorted(filenames):
            if name.endswith(".dart") and not name.startswith("."):
                files.append(os.path.join(directory, name))
    return sorted(files)


@dataclass
class FlutterAdapter:
    id: str = "flutter"
    version: str = "2"
    contract_version: str = ADAPTER_CONTRACT_VERSION

    def supports(self, target: Target) -> bool:
        return target.kind == "flutter"

    def extract(self, target: Target) -> AdapterResult:
        facts: list[TextContrastFact] = []
        gaps: list[Gap] = []
        checked = 0
        files = dart_files(target.root)
        if not files:
            gaps.append(
                Gap(
                    id=f"flutter:{target.id}:lib",
                    target=target.id,
                    kind="unreadable",
                    summary="No Dart sources under lib/",
                    verification=(
                        "Add lib/*.dart or run flutter test in adapters/flutter."
                    ),
                )
            )
        for file in files:
            with open(file, encoding="utf-8", newline="") as handle:
                source = handle.read()
            scan = scan_dart(source)
            display = os.path.relpath(file, target.root)

            def add(
                offset: int,
                kind: str,
                summary: str,
                source: str = source,
                display: str = display,
            ) -> None:
                line, column = line_at(source, offset)
                gaps.append(
                    Gap(
                        id=f"flutter:{display}:{line}:{column}:{kind}",
                        rule_id="flutter.text-contrast",
                        target=target.id,
                        source=SourceRef(display, line, column),
                        kind=kind,  # type: ignore[arg-type]
                        summary=summary,
                        consequence="Contrast for this widget is unverified.",
                        verification=(
                            "Use a constant TextStyle or provide widget-host evidence."
                        ),
                    )
                )

            for offset, kind, summary in scan.gaps:
                add(offset, kind, summary)
            for item in scan.texts:
                line, column = line_at(source, item.offset)
                facts.append(
                    TextContrastFact(
                        target=target.id,
                        source=SourceRef(display, line, column),
                        applicability="Flutter Text on an opaque solid surface",
                        evidence_origin="static-source",
                        text=item.ink,
                        surface=item.surface,
                        text_size="normal",
                        cause="literal",
                    )
                )
            checked += scan.checked
        return AdapterResult(
            facts=list(facts), gaps=gaps, checked=checked, inputs=files
        )
