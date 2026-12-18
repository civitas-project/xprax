"""Portable XPRAX domain: source identity, typed facts, rules and results.

Pure functions with explicit inputs; adapters never decide pass or fail.
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass, field
from typing import Any, Literal, Protocol, TypeVar

SCHEMA_VERSION = "1"
ADAPTER_CONTRACT_VERSION = "1"

Severity = Literal["error", "warning", "info"]
Certainty = Literal["verified", "predicted"]
EvidenceOrigin = Literal[
    "static-source", "runtime-host", "widget-host", "config", "manifest"
]
GapKind = Literal["missing-evidence", "unsupported", "unreadable", "dynamic"]
TargetKind = Literal["web", "flutter", "unsupported"]
Exit = Literal[0, 1, 2]


# --- Coordinates -----------------------------------------------------------
@dataclass(frozen=True)
class TextCoordinates:
    """One position expressed three ways, with explicit conversions.

    Python strings index code points, JavaScript indexes UTF-16 code units and
    edited files are addressed in bytes. Converting before using an edit span
    keeps a non-ASCII prefix from moving the range.
    """

    text: str
    offset: int  # code point index

    def utf16(self) -> int:
        return len(self.text[: self.offset].encode("utf-16-le")) // 2

    def byte(self) -> int:
        return len(self.text[: self.offset].encode("utf-8"))

    @staticmethod
    def from_utf16(text: str, index: int) -> TextCoordinates:
        units = 0
        for offset, char in enumerate(text):
            if units >= index:
                return TextCoordinates(text, offset)
            units += 2 if ord(char) > 0xFFFF else 1
        return TextCoordinates(text, len(text))

    @staticmethod
    def from_byte(text: str, index: int) -> TextCoordinates:
        encoded = text.encode("utf-8")[:index]
        return TextCoordinates(text, len(encoded.decode("utf-8", "ignore")))


def line_column(text: str, offset: int) -> tuple[int, int]:
    """1-based line and column (code points), matching the TypeScript CLI."""
    before = text[:offset]
    lines = before.split("\n")
    return len(lines), len(lines[-1]) + 1


# --- Source references ------------------------------------------------------
@dataclass(frozen=True)
class SourceRef:
    file: str
    line: int | None = None
    column: int | None = None
    element: str | None = None

    def to_dict(self) -> dict[str, Any]:
        value: dict[str, Any] = {"file": self.file}
        if self.line is not None:
            value["line"] = self.line
        if self.column is not None:
            value["column"] = self.column
        if self.element is not None:
            value["element"] = self.element
        return value


@dataclass(frozen=True)
class Repair:
    """Exact source range in the original file, addressed in bytes."""

    start: int
    end: int
    before: str

    def to_dict(self) -> dict[str, Any]:
        return {"start": self.start, "end": self.end, "before": self.before}


# --- Rules ------------------------------------------------------------------
@dataclass(frozen=True)
class RuleMeta:
    id: str
    version: str
    title: str
    applicability: str
    standard: str | None = None

    def to_dict(self) -> dict[str, Any]:
        value: dict[str, Any] = {"id": self.id, "version": self.version}
        if self.standard is not None:
            value["standard"] = self.standard
        return value


class RuleRegistry:
    """Explicit registration only; adding a rule needs no output change."""

    def __init__(self) -> None:
        self._rules: dict[str, RuleMeta] = {}

    def register(self, rule: RuleMeta) -> RuleMeta:
        if rule.id in self._rules:
            raise ValueError(f"Rule already registered: {rule.id}")
        self._rules[rule.id] = rule
        return rule

    def get(self, rule_id: str) -> RuleMeta:
        return self._rules[rule_id]

    def list(self) -> list[RuleMeta]:
        return sorted(self._rules.values(), key=lambda rule: rule.id)


# --- Facts ------------------------------------------------------------------
@dataclass(frozen=True, kw_only=True)
class Fact:
    kind: str
    target: str
    source: SourceRef
    applicability: str
    evidence_origin: EvidenceOrigin


@dataclass(frozen=True, kw_only=True)
class TextContrastFact(Fact):
    kind: Literal["text-contrast"] = "text-contrast"
    text: str = "#000000"
    surface: str = "#ffffff"
    text_size: Literal["normal", "large"] = "normal"
    cause: Literal["literal", "cascaded"] = "cascaded"
    repair: Repair | None = None


@dataclass(frozen=True, kw_only=True)
class TokenUsageFact(Fact):
    """A declared token is used in a source location."""

    kind: Literal["token-usage"] = "token-usage"
    token: str = ""
    value: str = ""
    property: str = "color"


@dataclass(frozen=True, kw_only=True)
class AccessibleNameFact(Fact):
    kind: Literal["accessible-name"] = "accessible-name"
    element: str = "button"
    name: str | None = None
    name_source: str | None = None


@dataclass(frozen=True, kw_only=True)
class InteractionFact(Fact):
    kind: Literal["interaction"] = "interaction"
    action: str = ""
    effects: int = 0
    focus_before: str | None = None
    focus_after: str | None = None
    host: str = ""


@dataclass(frozen=True, kw_only=True)
class VisualBoundsFact(Fact):
    kind: Literal["visual-bounds"] = "visual-bounds"
    required: bool = True
    scrollable: bool = False
    viewport: tuple[float, float] = (0.0, 0.0)
    content: tuple[float, float] = (0.0, 0.0)
    bounds: dict[str, float] = field(default_factory=dict)


FactT = TypeVar("FactT", bound=Fact)


# --- Findings and gaps ------------------------------------------------------
@dataclass(frozen=True)
class Finding:
    id: str
    rule_id: str
    rule_version: str
    target: str
    applicability: str
    evidence_origin: str
    source: SourceRef
    expected: Any
    observed: Any
    severity: Severity
    certainty: Certainty
    cause: dict[str, Any]
    message: str
    consequence: str
    verification: str
    repair: Repair | None = None

    def to_dict(self) -> dict[str, Any]:
        value: dict[str, Any] = {
            "id": self.id,
            "ruleId": self.rule_id,
            "ruleVersion": self.rule_version,
            "target": self.target,
            "applicability": self.applicability,
            "evidenceOrigin": self.evidence_origin,
            "source": self.source.to_dict(),
            "expected": self.expected,
            "observed": self.observed,
            "severity": self.severity,
            "certainty": self.certainty,
            "cause": self.cause,
            "message": self.message,
            "consequence": self.consequence,
            "verification": self.verification,
        }
        if self.repair is not None:
            value["repair"] = self.repair.to_dict()
        return value


@dataclass(frozen=True)
class Gap:
    id: str
    target: str
    kind: GapKind
    summary: str
    rule_id: str | None = None
    source: SourceRef | None = None
    consequence: str | None = None
    verification: str | None = None

    def to_dict(self) -> dict[str, Any]:
        value: dict[str, Any] = {"id": self.id, "target": self.target}
        if self.rule_id is not None:
            value["ruleId"] = self.rule_id
        if self.source is not None:
            value["source"] = self.source.to_dict()
        value["kind"] = self.kind
        value["summary"] = self.summary
        if self.consequence is not None:
            value["consequence"] = self.consequence
        if self.verification is not None:
            value["verification"] = self.verification
        return value


@dataclass
class TargetResult:
    id: str
    kind: TargetKind
    root: str
    files: list[str]
    profile: str = "static"
    findings: list[Finding] = field(default_factory=list)
    gaps: list[Gap] = field(default_factory=list)
    checked: int = 0
    inputs: list[str] = field(default_factory=list)

    @property
    def exit(self) -> Exit:
        return 1 if self.findings else 2 if self.gaps else 0

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "kind": self.kind,
            "root": self.root,
            "files": self.files,
            "inputs": self.inputs,
            "profile": self.profile,
            "findings": [finding.to_dict() for finding in self.findings],
            "gaps": [gap.to_dict() for gap in self.gaps],
            "summary": {
                "checked": self.checked,
                "findings": len(self.findings),
                "gaps": len(self.gaps),
            },
            "exit": self.exit,
        }


@dataclass
class EvaluationResult:
    run_id: str
    target: str
    root: str
    files: list[str]
    findings: list[Finding]
    gaps: list[Gap]
    projects: list[TargetResult]
    checked: int
    limitations: list[str]
    profile: str = "static"

    @property
    def exit(self) -> Exit:
        if self.findings:
            return 1
        if self.gaps:
            return 2
        return 0

    @property
    def summary(self) -> dict[str, int]:
        return {
            "projects": len(self.projects),
            "checked": self.checked,
            "findings": len(self.findings),
            "gaps": len(self.gaps),
        }

    def to_dict(self) -> dict[str, Any]:
        return {
            "schemaVersion": SCHEMA_VERSION,
            "run": {
                "id": self.run_id,
                **({"target": self.target} if self.target != "all" else {}),
            },
            "target": self.target,
            "source": {"root": self.root, "files": self.files},
            "profile": self.profile,
            "findings": [finding.to_dict() for finding in self.findings],
            "gaps": [gap.to_dict() for gap in self.gaps],
            "projects": [project.to_dict() for project in self.projects],
            "limitations": self.limitations,
            "summary": self.summary,
            "exit": self.exit,
        }


# --- Adapter boundary -------------------------------------------------------
@dataclass(frozen=True)
class Target:
    id: str
    kind: TargetKind
    root: str
    files: list[str]
    manifest: str | None = None
    reason: str | None = None


@dataclass
class AdapterResult:
    facts: list[Fact]
    gaps: list[Gap]
    checked: int
    inputs: list[str] = field(default_factory=list)
    limitations: list[str] = field(default_factory=list)


class Adapter(Protocol):
    id: str
    version: str
    contract_version: str

    def supports(self, target: Target) -> bool: ...

    def extract(self, target: Target) -> AdapterResult: ...


@dataclass
class RegisteredAdapter:
    contract_version: str
    adapter: Adapter


class AdapterRegistry:
    def __init__(self) -> None:
        self._adapters: list[Adapter] = []

    def register(self, entry: RegisteredAdapter) -> AdapterRegistry:
        if entry.contract_version != ADAPTER_CONTRACT_VERSION:
            raise ValueError(
                f"Incompatible adapter contract {entry.contract_version}; "
                f"expected {ADAPTER_CONTRACT_VERSION}"
            )
        if any(item.id == entry.adapter.id for item in self._adapters):
            raise ValueError(f"Adapter already registered: {entry.adapter.id}")
        self._adapters.append(entry.adapter)
        return self

    def select(self, target: Target) -> Adapter | None:
        return next(
            (adapter for adapter in self._adapters if adapter.supports(target)), None
        )

    def list(self) -> list[dict[str, str]]:
        return [
            {
                "id": adapter.id,
                "version": adapter.version,
                "contractVersion": adapter.contract_version,
            }
            for adapter in self._adapters
        ]


def content_digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def stable_id(*parts: str) -> str:
    return ":".join(parts)
