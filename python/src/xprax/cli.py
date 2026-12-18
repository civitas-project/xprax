"""Command line interface. One projection of the same evaluation result."""

from __future__ import annotations

import json
import os
import sys
import time
import uuid
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any

from . import __version__
from .discover import CONFIG_FILE, UsageError, XpraxConfig, read_config, write_config

HELP = f"""xprax {__version__}

Usage: xprax <command> [path] [options]

Commands:
  check [path]     Check a project and print findings
  inspect <ref>    Explain one finding (rule, location, cause, gaps, verification)
  fix [path]       Preview a guarded repair (--apply writes it)
  studio [path]    Serve the local Studio on loopback (--port, --no-open)
  mcp [path]       Read-only MCP stdio server for the project
  init [path]      Store project choices in {CONFIG_FILE}
  context [path]   Compact project context for an agent
  baseline [path]  Save a reproducible snapshot (--out <file>)
  compare [path]   Compare against a baseline (--baseline <file>)
  review [path]    Changed-only review against a baseline
  evidence [ref]   Look up retained evidence, or --save a snapshot
  design [path]    Declared token policy check (--policy <file>)
  a11y [path]      Accessible names in the static HTML subset
  interaction      Evaluate an external trace (--trace <file>)
  visual           Check measured bounds (--snapshot <file>)
  setup [path]     Preview project-local OpenCode MCP setup (--apply)
  doctor [path]    Report what the project integration actually does
  uninstall [path] Remove the owned OpenCode entry (--apply)
  capabilities     Print commands, adapters and formats
  help             Show this help

Options:
  --target <id>    Select one discovered project
  --format <name>  human, json or ndjson (default: human on a TTY, json when piped)
  --low-resource   Bound concurrency for small machines

Exit codes: 0 pass, 1 verified finding, 2 invalid input or incomplete coverage."""


@dataclass
class Io:
    stdout: Callable[[str], None]
    stderr: Callable[[str], None]
    is_tty: bool
    cwd: str
    on_server: Callable[[Any], None] | None = None


def default_io() -> Io:
    return Io(
        stdout=lambda text: print(text, flush=True),
        stderr=lambda text: print(text, file=sys.stderr, flush=True),
        is_tty=bool(getattr(sys.stdout, "isatty", lambda: False)()),
        cwd=os.getcwd(),
    )


def _flag(args: Sequence[str], name: str) -> str | None:
    if name not in args:
        return None
    index = list(args).index(name)
    return args[index + 1] if index + 1 < len(args) else None


def _plain(args: Sequence[str], valued: Sequence[str]) -> list[str]:
    out: list[str] = []
    index = 0
    while index < len(args):
        item = args[index]
        if item in valued:
            index += 2
            continue
        if item.startswith("--"):
            index += 1
            continue
        out.append(item)
        index += 1
    return out


def capabilities(registry=None) -> dict[str, Any]:
    if registry is None:
        from .check import default_registry

        registry = default_registry()
    return {
        "schemaVersion": "1",
        "name": "xprax",
        "version": __version__,
        "commands": [
            {
                "name": "check",
                "summary": "Check a project",
                "formats": ["human", "json", "ndjson"],
            },
            {"name": "studio", "summary": "Serve the local Studio on loopback"},
            {"name": "mcp", "summary": "Serve read-only MCP on stdio"},
            {"name": "inspect", "summary": "Explain one finding"},
            {"name": "fix", "summary": "Preview or apply a guarded repair"},
            {"name": "init", "summary": f"Write {CONFIG_FILE}"},
            {"name": "capabilities", "summary": "Print this document"},
        ],
        "adapters": registry.list(),
        "exits": {
            "0": "applicable checks passed",
            "1": "verified finding",
            "2": "invalid invocation, unsupported target or incomplete evidence",
        },
    }


def run(argv: Sequence[str], io: Io) -> int:
    try:
        command = argv[0] if argv else "help"
        rest = list(argv[1:])
        if command in ("help", "--help", "-h"):
            io.stdout(HELP)
            return 0
        if command in ("--version", "-v"):
            io.stdout(__version__)
            return 0
        if command == "capabilities":
            io.stdout(json.dumps(capabilities(), indent=2))
            return 0
        if command == "init":
            paths = _plain(rest, ["--target", "--exclude"])
            root = os.path.abspath(os.path.join(io.cwd, paths[0] if paths else "."))
            read_config(root)
            targets = [
                item for item in (_flag(rest, "--target") or "").split(",") if item
            ]
            if any(item not in ("web", "flutter") for item in targets):
                raise UsageError("--target accepts web or flutter")
            exclude = [
                item for item in (_flag(rest, "--exclude") or "").split(",") if item
            ]
            file, written = write_config(
                root,
                XpraxConfig(targets=targets or None, exclude=exclude or None),
            )
            io.stdout(
                f"wrote {file}" if written else f"{file} already exists; left unchanged"
            )
            return 0
        if command == "studio":
            import signal
            import threading

            from .studio import start_studio

            paths = _plain(rest, ["--port"])
            port_text = _flag(rest, "--port")
            try:
                port = 0 if port_text is None else int(port_text)
            except ValueError as error:
                raise UsageError("--port must be an integer from 0 to 65535") from error
            if port < 0 or port > 65535:
                raise UsageError("--port must be an integer from 0 to 65535")
            studio = start_studio(
                root=os.path.abspath(os.path.join(io.cwd, paths[0] if paths else ".")),
                port=port,
                open_browser="--no-open" not in rest,
            )
            if io.on_server:
                io.on_server(studio)
            io.stdout(studio.url)
            done = threading.Event()

            def stop(*_: object) -> None:
                studio.stop()
                done.set()

            for name in (signal.SIGINT, signal.SIGTERM):
                signal.signal(name, stop)
            done.wait()
            return 0
        if command == "mcp":
            from .mcp import start_mcp

            paths = _plain(rest, [])
            start_mcp(
                root=os.path.abspath(os.path.join(io.cwd, paths[0] if paths else "."))
            )
            return 0
        if command == "inspect":
            from .check import check_project
            from .inspect import explain, explain_text

            reference, *paths = _plain(rest, ["--format"])
            if not reference:
                raise UsageError("inspect needs a finding reference")
            path = paths[0] if paths else "."
            result = check_project(
                os.path.abspath(os.path.join(io.cwd, path)),
                target=_flag(rest, "--target"),
            )
            explanation = explain(result, reference)
            if explanation is None:
                raise UsageError(f"No finding matches {reference}")
            if "ambiguous" in explanation:
                raise UsageError(
                    f"Ambiguous reference {reference}: "
                    + ", ".join(explanation["ambiguous"])
                )
            fmt = _flag(rest, "--format") or ("human" if io.is_tty else "json")
            io.stdout(
                json.dumps(explanation, indent=2)
                if fmt == "json"
                else explain_text(explanation)
            )
            return 0
        if command == "fix":
            from .fix import fix_project, plan_diff

            paths = _plain(rest, ["--format"])
            path = paths[0] if paths else "."
            root = os.path.abspath(os.path.join(io.cwd, path))
            outcome = fix_project(root, apply="--apply" in rest)
            summary = {
                "mode": outcome.mode,
                "exit": outcome.exit,
                "plans": [
                    {
                        "finding": plan.finding,
                        "file": plan.display,
                        "line": plan.line,
                        "before": plan.before,
                        "after": plan.after,
                    }
                    for plan in outcome.plans
                ],
                "refused": [
                    {"finding": refusal.finding, "reason": refusal.reason}
                    for refusal in outcome.refused
                ],
                "applied": outcome.applied,
                "remaining": {
                    "exit": outcome.result.exit,
                    "findings": [finding.id for finding in outcome.result.findings],
                    "gaps": len(outcome.result.gaps),
                },
            }
            fmt = _flag(rest, "--format") or ("human" if io.is_tty else "json")
            if fmt == "json":
                io.stdout(json.dumps(summary, indent=2))
            else:
                lines = [plan_diff(plan) for plan in outcome.plans]
                lines.extend(
                    f"refused {item['finding']}: {item['reason']}"
                    for item in summary["refused"]
                )
                lines.extend(
                    f"{'applied' if entry['applied'] else 'not applied'} "
                    f"{entry['finding']}"
                    + (f": {entry['reason']}" if entry.get("reason") else "")
                    for entry in outcome.applied
                )
                lines.append(
                    f"{len(summary['plans'])} planned, "
                    f"{len(summary['refused'])} refused, "
                    f"{len(summary['remaining']['findings'])} finding(s) remain, "
                    f"exit {summary['exit']}"
                )
                io.stdout("\n".join(lines))
            return outcome.exit
        if command == "check":
            from .check import check_project
            from .ndjson import Writer
            from .report import human

            paths = _plain(rest, ["--target", "--format"])
            path = paths[0] if paths else "."
            fmt = _flag(rest, "--format") or ("human" if io.is_tty else "json")
            if fmt not in ("human", "json", "ndjson"):
                raise UsageError(f"Unknown format: {fmt}")
            run_id = f"run-{int(time.time() * 1000):x}-{uuid.uuid4().hex[:8]}"
            stream = Writer(run_id, io.stdout) if fmt == "ndjson" else None
            result = check_project(
                os.path.abspath(os.path.join(io.cwd, path)),
                target=_flag(rest, "--target"),
                run_id=run_id,
                low_resource="--low-resource" in rest,
                emit=(lambda event: stream.event(event)) if stream else None,
            )
            if stream:
                stream.finish(result)
            else:
                io.stdout(
                    json.dumps(result.to_dict(), indent=2)
                    if fmt == "json"
                    else human(result)
                )
            return result.exit
        if command in (
            "context",
            "baseline",
            "compare",
            "review",
            "evidence",
            "design",
            "a11y",
            "interaction",
            "visual",
            "setup",
            "doctor",
            "uninstall",
        ):
            return _workflow(command, rest, io)
        raise UsageError(f"Unknown command: {command}")
    except UsageError as error:
        io.stderr(
            json.dumps({"exit": 2, "diagnostic": str(error)}, separators=(",", ":"))
        )
        return 2
    except Exception as error:
        io.stderr(
            json.dumps(
                {"exit": 2, "diagnostic": "invalid input", "detail": str(error)},
                separators=(",", ":"),
            )
        )
        return 2


def main(argv: Sequence[str] | None = None) -> int:
    return run(
        list(sys.argv[1:] if argv is None else argv),
        default_io(),
    )


def _load_json(path: str) -> Any:
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except OSError as error:
        raise UsageError(f"Cannot read {path}: {error}") from error
    except json.JSONDecodeError as error:
        raise UsageError(f"{path} is not valid JSON") from error


def _result_text(command: str, result) -> str:
    lines = [f"xprax {command} · {result.root}"]
    for finding in result.findings:
        location = finding.source
        lines.append(
            f"FAIL {finding.rule_id} {location.file}:{location.line or 1} "
            f"{finding.message}"
        )
    for gap in result.gaps:
        where = f" ({gap.source.file}:{gap.source.line or 1})" if gap.source else ""
        lines.append(f"GAP  {gap.summary}{where}")
    lines.append(
        f"{result.summary['findings']} finding(s), {result.summary['gaps']} "
        f"gap(s), exit {result.exit}"
    )
    return "\n".join(lines)


def _emit(io: Io, value: Any, format: str | None, text: str | None = None) -> None:
    if format == "json" or not io.is_tty or text is None:
        io.stdout(json.dumps(value, indent=2))
    else:
        io.stdout(text)


def _workflow(command: str, rest: list[str], io: Io) -> int:
    from . import evidence as evidence_store
    from . import setup as agent_setup
    from .check import check_project
    from .compare import compare, load_baseline, snapshot
    from .external import run_a11y, run_design, run_interaction, run_visual

    paths = _plain(
        rest,
        [
            "--format",
            "--out",
            "--baseline",
            "--policy",
            "--trace",
            "--snapshot",
            "--host",
            "--command",
        ],
    )
    path = paths[0] if paths else "."
    root = os.path.abspath(os.path.join(io.cwd, path))
    fmt = _flag(rest, "--format") or ("human" if io.is_tty else "json")
    if command == "context":
        result = check_project(root)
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
        _emit(io, compact, fmt, _result_text(command, result))
        return result.exit
    if command == "baseline":
        out = _flag(rest, "--out")
        if not out:
            raise UsageError("baseline needs --out <file>")
        result = check_project(root)
        document = snapshot(result)
        destination = os.path.abspath(os.path.join(io.cwd, out))
        with open(destination, "w", encoding="utf-8") as handle:
            handle.write(json.dumps(document, indent=2, sort_keys=True) + "\n")
        io.stdout(destination)
        return 0
    if command in ("compare", "review"):
        baseline_path = _flag(rest, "--baseline")
        if not baseline_path:
            raise UsageError(f"{command} needs --baseline <file>")
        try:
            baseline = load_baseline(
                os.path.abspath(os.path.join(io.cwd, baseline_path))
            )
        except (OSError, ValueError) as error:
            raise UsageError(str(error)) from error
        result = check_project(root)
        report = compare(baseline, result)
        if command == "review":
            report = {
                "baseline": report["baseline"],
                "current": report["current"],
                "changed": [
                    *(
                        {"status": "introduced", **item}
                        for item in report["introduced"]
                    ),
                    *(
                        {"status": "persistent", **item}
                        for item in report["persistent"]
                    ),
                    *({"status": "resolved", **item} for item in report["resolved"]),
                    *(
                        {"status": "unverified", **item}
                        for item in report["unverified"]
                    ),
                ],
                "exit": report["exit"],
            }
        text = (
            f"introduced {len(report.get('introduced', []))} · "
            f"persistent {len(report.get('persistent', []))} · "
            f"resolved {len(report.get('resolved', []))} · "
            f"unverified {len(report.get('unverified', []))} · "
            f"exit {report['exit']}"
        )
        _emit(io, report, fmt, text)
        return report["exit"]
    if command == "evidence":
        if "--save" in rest:
            saved = evidence_store.save(check_project(root), root)
            _emit(
                io,
                saved,
                fmt,
                f"saved {saved['saved']} with {len(saved['references'])} reference(s)",
            )
            return 0
        reference = paths[0] if paths else None
        if not reference:
            raise UsageError("evidence needs a finding reference or --save")
        found = evidence_store.lookup(root, reference)
        _emit(
            io,
            found,
            fmt,
            f"{found['status']}: {found.get('message') or found.get('reference')}",
        )
        return 0 if found["status"] == "current" else 2
    if command in ("design", "a11y", "interaction", "visual"):
        if command == "design":
            policy_path = _flag(rest, "--policy")
            if not policy_path:
                raise UsageError("design needs --policy <file>")
            result = run_design(
                root, _load_json(os.path.abspath(os.path.join(io.cwd, policy_path)))
            )
        elif command == "a11y":
            result = run_a11y(root)
        elif command == "interaction":
            trace = _flag(rest, "--trace")
            if not trace:
                raise UsageError("interaction needs --trace <file>")
            result = run_interaction(
                root,
                _load_json(os.path.abspath(os.path.join(io.cwd, trace))),
                os.path.basename(trace),
            )
        else:
            snapshot_path = _flag(rest, "--snapshot")
            if not snapshot_path:
                raise UsageError("visual needs --snapshot <file>")
            result = run_visual(
                root,
                _load_json(os.path.abspath(os.path.join(io.cwd, snapshot_path))),
                os.path.basename(snapshot_path),
            )
        _emit(io, result.to_dict(), fmt, _result_text(command, result))
        return result.exit
    if command == "setup":
        host = _flag(rest, "--host") or "opencode"
        if host != "opencode":
            raise UsageError("Only the opencode host is supported")
        outcome = agent_setup.setup(
            root, apply="--apply" in rest, command=_flag(rest, "--command")
        )
        text = (
            outcome.get("preview")
            or f"{outcome['status']}: {outcome.get('reason', '')}"
        )
        _emit(io, outcome, fmt, text.strip() or outcome["status"])
        return 2 if outcome["status"] == "conflict" else 0
    if command == "doctor":
        report = agent_setup.doctor(root)
        ok = all(item["ok"] for item in report["checks"])
        _emit(
            io,
            report,
            fmt,
            "\n".join(
                f"{'ok  ' if item['ok'] else 'FAIL'} {item['check']}: {item['detail']}"
                for item in report["checks"]
            ),
        )
        return 0 if ok else 2
    if command == "uninstall":
        outcome = agent_setup.uninstall(root, apply="--apply" in rest)
        text = (
            outcome.get("preview")
            or f"{outcome['status']}: {outcome.get('reason', '')}"
        )
        _emit(io, outcome, fmt, text.strip() or outcome["status"])
        return 2 if outcome["status"] == "conflict" else 0
    raise UsageError(f"Unknown command: {command}")
