"""Read-only MCP stdio server. JSON-RPC line protocol, no shell or writes."""

from __future__ import annotations

import json
import os
import sys
from collections.abc import Iterable
from typing import Any, TextIO

from . import __version__
from .check import check_project
from .rules import _rgb, contrast, luminance

PROTOCOL_VERSION = "2025-06-18"
COLOR = {"type": "string", "pattern": "^#[0-9a-fA-F]{6}$"}
DOCUMENT_TEXT = {"type": "string"}


def _tool(
    name: str,
    description: str,
    properties: dict[str, Any],
    annotated: bool = True,
) -> dict[str, Any]:
    value: dict[str, Any] = {
        "name": name,
        "description": description,
        "inputSchema": {
            "type": "object",
            "properties": properties,
            "required": list(properties),
            "additionalProperties": False,
        },
    }
    if annotated:
        value["annotations"] = {"readOnlyHint": True}
    return value


LEGACY_TOOLS = [
    {
        "name": "dialog_context",
        "description": "Read current dialog evidence, rules and gaps.",
        "inputSchema": {
            "type": "object",
            "properties": {},
            "additionalProperties": False,
        },
        "annotations": {"readOnlyHint": True},
    },
    _tool(
        "contrast",
        "Check opaque text and surface colors against 4.5:1.",
        {"text": COLOR, "surface": COLOR},
    ),
    _tool(
        "text_contrast_v1",
        "Review normal text contrast with input identity and unrounded verdict.",
        {"text": COLOR, "surface": COLOR},
    ),
    _tool(
        "alpha_contrast",
        "Composite #RRGGBBAA text over opaque sRGB.",
        {
            "text": {"type": "string", "pattern": "^#[0-9a-fA-F]{8}$"},
            "surface": COLOR,
        },
    ),
    _tool(
        "gradient_contrast",
        "Bound contrast over continuous encoded sRGB segments.",
        {"text": COLOR, "stops": {"type": "array", "items": COLOR, "minItems": 2}},
    ),
    _tool(
        "identity_palette",
        "Test exact membership in supplied palette.",
        {"color": COLOR, "palette": {"type": "array", "items": COLOR, "minItems": 1}},
    ),
    _tool(
        "propose_tokens",
        "Preview token conversion from document strings, never paths.",
        {
            "authority": {"type": "string", "enum": ["kdl", "dtcg"]},
            "source": DOCUMENT_TEXT,
            "destination": DOCUMENT_TEXT,
            "baseDtcg": DOCUMENT_TEXT,
        },
    ),
    _tool(
        "confirmation_context",
        "Review local Atlas confirmation observations.",
        {},
    ),
]


def tool_definitions(extra: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
    return [*LEGACY_TOOLS, *(extra or [])]


def content(text: str, is_error: bool = False) -> dict[str, Any]:
    return {
        "result": {"content": [{"type": "text", "text": text}], "isError": is_error}
    }


def error(code: int, message: str) -> dict[str, Any]:
    return {"error": {"code": code, "message": message}}


def _triple(values) -> tuple[int, int, int]:
    first, second, third = values
    return int(first), int(second), int(third)


def _score(a: float, b: float) -> dict[str, Any]:
    ratio = (max(a, b) + 0.05) / (min(a, b) + 0.05)
    return {"ratio": ratio, "minimum": 4.5, "pass": ratio >= 4.5}


def evaluate_pair(value: dict[str, Any]) -> dict[str, Any]:
    if (
        set(value) != {"text", "surface"}
        or not isinstance(value["text"], str)
        or not isinstance(value["surface"], str)
    ):
        raise ValueError("Expected text and surface")
    text, surface = value["text"], value["surface"]
    result = contrast(text, surface)
    passed = bool(result["pass"])
    return {
        "target": "text-contrast",
        "input": f"normal:{text.lower()}:{surface.lower()}",
        "rule": "contrast",
        "version": "1",
        "observed": result["ratio"],
        "threshold": result["minimum"],
        "verdict": "pass" if passed else "fail",
        "diagnostic": None if passed else "below-threshold",
        "gaps": [],
    }


def alpha_contrast(text: str, surface: str) -> dict[str, Any]:
    if len(text) != 9 or text[0] != "#":
        raise ValueError("Expected #RRGGBBAA")
    alpha = int(text[7:], 16)
    background = _rgb(surface)
    foreground = _rgb(text[:7])
    blended = tuple(
        (value * alpha + back * (255 - alpha)) / 255
        for value, back in zip(foreground, background, strict=True)
    )
    blended_channels = (
        int(blended[0]),
        int(blended[1]),
        int(blended[2]),
    )
    return _score(luminance(blended_channels), luminance(background))


def gradient_contrast(text: str, stops: list[str]) -> dict[str, Any]:
    if not isinstance(stops, list) or len(stops) < 2:
        raise ValueError("Expected at least two stops")
    ink = luminance(_rgb(text))
    lower = upper = float("inf")
    previous = _rgb(stops[0])
    for stop in stops:
        following = _rgb(stop)
        low = luminance(
            _triple(
                min(value, before)
                for value, before in zip(following, previous, strict=True)
            )
        )
        high = luminance(
            _triple(
                max(value, before)
                for value, before in zip(following, previous, strict=True)
            )
        )
        lower = min(lower, _score(ink, max(low, min(high, ink)))["ratio"])
        a, b = luminance(previous), luminance(following)
        crosses = min(a, b) <= ink <= max(a, b)
        upper = min(upper, 1.0 if crosses else _score(ink, b)["ratio"])
        previous = following
    minimum = 4.5
    return {
        "lower": lower,
        "upper": upper,
        "minimum": minimum,
        "verdict": (
            "pass" if lower >= minimum else "fail" if upper < minimum else "unknown"
        ),
    }


def identity_palette(color: str, palette: list[str]) -> dict[str, Any]:
    if not isinstance(palette, list) or not palette:
        raise ValueError("Expected explicit palette")
    _rgb(color)
    for item in palette:
        _rgb(item)
    return {"pass": any(item.lower() == color.lower() for item in palette)}


def _opaque(text: str, surface: str) -> dict[str, Any]:
    return contrast(text, surface)


class Server:
    def __init__(
        self, root: str, extra_tools: list[dict[str, Any]] | None = None
    ) -> None:
        self.root = os.path.abspath(root)
        self.extra_tools = extra_tools or []

    def call(self, request: dict[str, Any]) -> dict[str, Any]:
        name = request.get("name")
        args = request.get("arguments", {})
        if not isinstance(args, dict):
            return error(-32602, "Expected object arguments")
        handlers = {
            "project_check": self._project_check,
            "project_context": self._project_context,
            "evidence_lookup": self._evidence_lookup,
            "changed_only_review": self._changed_only_review,
            "design_check": self._design_check,
            "a11y_check": self._a11y_check,
            "interaction_check": self._interaction_check,
            "visual_check": self._visual_check,
        }
        if name in handlers:
            return handlers[name](args)
        count = len(args)
        try:
            if name == "propose_tokens" and count == 4:
                return content(
                    "Token proposal requires the TypeScript interchange in this "
                    "candidate; use the legacy CLI for propose_tokens.",
                    True,
                )
            if count == 2:
                if (
                    name == "gradient_contrast"
                    and isinstance(args.get("text"), str)
                    and isinstance(args.get("stops"), list)
                ):
                    return content(
                        json.dumps(gradient_contrast(args["text"], args["stops"]))
                    )
                if (
                    name == "identity_palette"
                    and isinstance(args.get("color"), str)
                    and isinstance(args.get("palette"), list)
                ):
                    return content(
                        json.dumps(identity_palette(args["color"], args["palette"]))
                    )
                if (
                    name == "alpha_contrast"
                    and isinstance(args.get("text"), str)
                    and isinstance(args.get("surface"), str)
                ):
                    return content(
                        json.dumps(alpha_contrast(args["text"], args["surface"]))
                    )
        except (ValueError, TypeError):
            return error(-32602, "Invalid tool input")
        if (
            name in ("contrast", "text_contrast_v1")
            and count == 2
            and isinstance(args.get("text"), str)
            and isinstance(args.get("surface"), str)
        ):
            try:
                value = (
                    _opaque(args["text"], args["surface"])
                    if name == "contrast"
                    else evaluate_pair(args)
                )
                return content(json.dumps(value))
            except (ValueError, TypeError):
                return error(-32602, "Expected opaque #RRGGBB colors")
        if name == "dialog_context" and count == 0:
            return content(
                "Dialog context is not available from the installed CLI; use "
                "project_check.",
                True,
            )
        if name == "confirmation_context" and count == 0:
            return content(
                "Confirmation context needs the XPRAX checkout; use project_check.",
                True,
            )
        return error(-32602, "Unknown tool or invalid arguments")

    def _scoped(self, args: dict[str, Any]) -> str | dict[str, Any]:
        if set(args) - {"path"} or (
            args.get("path") is not None and not isinstance(args["path"], str)
        ):
            return error(-32602, "Invalid path")
        path = os.path.abspath(os.path.join(self.root, args.get("path") or "."))
        if path != self.root and not path.startswith(self.root + os.sep):
            return error(-32602, "Path escapes the served root")
        real_root = os.path.realpath(self.root)
        real = os.path.realpath(path)
        if real != real_root and not real.startswith(real_root + os.sep):
            return error(-32602, "Path escapes the served root")
        return path

    def _project_check(self, args: dict[str, Any]) -> dict[str, Any]:
        path = self._scoped(args)
        if isinstance(path, dict):
            return path
        try:
            result = check_project(path)
            return content(json.dumps(result.to_dict(), separators=(",", ":")))
        except Exception as failure:
            return content(str(failure), True)

    def _evidence_lookup(self, args: dict[str, Any]) -> dict[str, Any]:
        if set(args) - {"path", "reference"} or not isinstance(
            args.get("reference"), str
        ):
            return error(-32602, "Invalid reference")
        path = self._scoped({"path": args.get("path")})
        if isinstance(path, dict):
            return path
        from .evidence import lookup

        value = lookup(path, args["reference"])
        return content(
            json.dumps(value, separators=(",", ":")),
            value["status"] not in ("current",),
        )

    def _changed_only_review(self, args: dict[str, Any]) -> dict[str, Any]:
        if set(args) - {"path", "baseline"} or not isinstance(
            args.get("baseline"), str
        ):
            return error(-32602, "Invalid baseline")
        path = self._scoped({"path": args.get("path")})
        if isinstance(path, dict):
            return path
        from .check import check_project
        from .compare import compare, load_baseline

        baseline = os.path.abspath(os.path.join(path, args["baseline"]))
        if baseline != path and not baseline.startswith(path + os.sep):
            return error(-32602, "Path escapes the served root")
        try:
            report = compare(load_baseline(baseline), check_project(path))
        except (OSError, ValueError) as failure:
            return content(str(failure), True)
        return content(json.dumps(report, separators=(",", ":")))

    def _extra(self, args: dict[str, Any], keys: set[str], run) -> dict[str, Any]:
        if set(args) - keys:
            return error(-32602, "Unknown argument")
        path = self._scoped({"path": args.get("path")})
        if isinstance(path, dict):
            return path
        try:
            result = run(path)
        except (OSError, ValueError, KeyError) as failure:
            return content(str(failure), True)
        return content(json.dumps(result.to_dict(), separators=(",", ":")))

    def _design_check(self, args: dict[str, Any]) -> dict[str, Any]:
        from .external import run_design

        policy = args.get("policy")
        if not isinstance(policy, dict):
            return error(-32602, "Invalid policy")
        return self._extra(
            args, {"path", "policy"}, lambda path: run_design(path, policy)
        )

    def _a11y_check(self, args: dict[str, Any]) -> dict[str, Any]:
        from .external import run_a11y

        return self._extra(args, {"path"}, run_a11y)

    def _interaction_check(self, args: dict[str, Any]) -> dict[str, Any]:
        from .external import run_interaction

        trace = args.get("trace")
        if not isinstance(trace, dict):
            return error(-32602, "Invalid trace")
        return self._extra(
            args,
            {"path", "trace"},
            lambda path: run_interaction(path, trace, "trace"),
        )

    def _visual_check(self, args: dict[str, Any]) -> dict[str, Any]:
        from .external import run_visual

        snapshot = args.get("snapshot")
        if not isinstance(snapshot, dict):
            return error(-32602, "Invalid snapshot")
        return self._extra(
            args,
            {"path", "snapshot"},
            lambda path: run_visual(path, snapshot, "snapshot"),
        )

    def _project_context(self, args: dict[str, Any]) -> dict[str, Any]:
        path = self._scoped(args)
        if isinstance(path, dict):
            return path
        try:
            result = check_project(path)
            compact = {
                "root": result.root,
                "exit": result.exit,
                "summary": result.summary,
                "findings": [
                    {
                        "id": finding.id,
                        "ruleId": finding.rule_id,
                        "file": finding.source.file,
                        "line": finding.source.line,
                        "message": finding.message,
                    }
                    for finding in result.findings
                ],
                "gaps": [
                    {"id": gap.id, "kind": gap.kind, "summary": gap.summary}
                    for gap in result.gaps
                ],
            }
            return content(json.dumps(compact, separators=(",", ":")))
        except Exception as failure:
            return content(str(failure), True)

    def dispatch(self, method: str, params: Any) -> dict[str, Any]:
        if not isinstance(params, dict):
            return error(-32602, "Invalid params")
        if method == "initialize":
            return {
                "result": {
                    "protocolVersion": PROTOCOL_VERSION,
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": "xprax", "version": __version__},
                }
            }
        if method == "ping":
            return {"result": {}}
        if method == "tools/list":
            return {"result": {"tools": tool_definitions(self.extra_tools)}}
        if method == "tools/call":
            return self.call(params)
        return error(-32601, "Method not found")


def serve(
    server: Server,
    lines: Iterable[str],
    write,
) -> None:
    for line in lines:
        try:
            request = json.loads(line)
        except json.JSONDecodeError:
            write(
                json.dumps(
                    {"jsonrpc": "2.0", "id": None, **error(-32700, "Parse error")},
                    separators=(",", ":"),
                )
            )
            continue
        if (
            not isinstance(request, dict)
            or request.get("jsonrpc") != "2.0"
            or not isinstance(request.get("method"), str)
            or (
                "id" in request
                and not isinstance(request["id"], str)
                and not (
                    isinstance(request["id"], int)
                    and not isinstance(request["id"], bool)
                )
            )
        ):
            write(
                json.dumps(
                    {"jsonrpc": "2.0", "id": None, **error(-32600, "Invalid request")},
                    separators=(",", ":"),
                )
            )
            continue
        if "id" in request:
            response = server.dispatch(request["method"], request.get("params", {}))
            write(
                json.dumps(
                    {
                        "jsonrpc": "2.0",
                        "id": request["id"],
                        **response,
                    },
                    separators=(",", ":"),
                )
            )


def start_mcp(
    root: str, stdin: TextIO | None = None, stdout: TextIO | None = None
) -> None:
    source = stdin or sys.stdin
    sink = stdout or sys.stdout
    server = Server(
        root,
        extra_tools=[
            _tool(
                "project_check",
                "Read-only XPRAX check of a project inside the served root.",
                {"path": {"type": "string"}},
                annotated=False,
            ),
            _tool(
                "project_context",
                "Compact project context: summary, findings and gaps.",
                {"path": {"type": "string"}},
                annotated=False,
            ),
            _tool(
                "evidence_lookup",
                "Exact supporting evidence by reference, tied to a content digest.",
                {
                    "path": {"type": "string"},
                    "reference": {"type": "string"},
                },
                annotated=False,
            ),
            _tool(
                "changed_only_review",
                "Introduced, persistent, resolved and unverified items since a baseline.",
                {
                    "path": {"type": "string"},
                    "baseline": {"type": "string"},
                },
                annotated=False,
            ),
            _tool(
                "design_check",
                "Declared token usage against an explicit project policy.",
                {
                    "path": {"type": "string"},
                    "policy": {"type": "object"},
                },
                annotated=False,
            ),
            _tool(
                "a11y_check",
                "Accessible names in the supported static HTML subset.",
                {"path": {"type": "string"}},
                annotated=False,
            ),
            _tool(
                "interaction_check",
                "Evaluate an explicit confirmation trace.",
                {
                    "path": {"type": "string"},
                    "trace": {"type": "object"},
                },
                annotated=False,
            ),
            _tool(
                "visual_check",
                "Detect clipping from an explicit viewport and measured bounds.",
                {
                    "path": {"type": "string"},
                    "snapshot": {"type": "object"},
                },
                annotated=False,
            ),
        ],
    )
    serve(server, source, lambda line: (sink.write(line + "\n"), sink.flush()))
