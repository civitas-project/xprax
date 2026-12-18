#!/usr/bin/env python3
"""Repeatable semantic baseline for an installed xprax executable.

Every case is created in a fresh directory, run through the executable given by
--xprax (an absolute path), normalized, and compared with expected.json. The
runner never updates expectations implicitly: --update is explicit and should
only be used when a reviewed semantic change is intended.

    python3 runner.py --xprax /abs/consumer/node_modules/.bin/xprax
    python3 runner.py --xprax ... --self-test
    python3 runner.py --xprax ... --update --only stream

Exit: 0 every case matches, 1 a mismatch, 2 invalid invocation.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
EXPECTED = HERE / "expected.json"


def write(root: Path, entries: dict[str, str | bytes]) -> None:
    for name, content in entries.items():
        path = root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(content, bytes):
            path.write_bytes(content)
        else:
            path.write_text(content, encoding="utf-8", newline="")


def project(name: str, entries: dict[str, str | bytes]) -> Path:
    root = Path(tempfile.mkdtemp(prefix=f"xprax-m89-{name}-"))
    write(root, entries)
    return root


FAILING = '<p style="color:#777777;background:#ffffff">Delete account</p>'
PASSING = '<p style="color:#767676;background:#ffffff">Delete account</p>'


def fixtures() -> dict[str, tuple[dict[str, str | bytes], list[str]]]:
    """Case name -> (project files, argv after the executable path)."""
    mixed = {
        "site/index.html": FAILING,
        "app/pubspec.yaml": "name: app\n",
        "app/lib/main.dart": (
            "Widget build(BuildContext context) => Text('Hi', "
            "style: TextStyle(color: Theme.of(context).colorScheme.onSurface, "
            "backgroundColor: Color(0xFFFFFFFF)));\n"
        ),
    }
    return {
        "pass": (
            {"index.html": PASSING},
            ["check", ".", "--format", "json"],
        ),
        "fail": (
            {"index.html": FAILING},
            ["check", ".", "--format", "json"],
        ),
        "incomplete": (
            {"index.html": '<p style="color:#777777;background:var(--unknown)">runtime</p>'},
            ["check", ".", "--format", "json"],
        ),
        "mixed": (mixed, ["check", ".", "--format", "json"]),
        "malformed": (
            {"xprax.json": "{oops", "index.html": PASSING},
            ["check", ".", "--format", "json"],
        ),
        "repair": (
            {"index.html": FAILING},
            ["fix", ".", "--format", "json"],
        ),
        "stream": (
            {"index.html": FAILING},
            ["check", ".", "--format", "ndjson"],
        ),
        "unicode": (
            {
                "index.html": (
                    "<p>Ünïcode ✓ sebelum temuan</p>\n"
                    + FAILING
                    + "\n"
                )
            },
            ["check", ".", "--format", "json"],
        ),
        "crlf": (
            {"index.html": ("<p>ok</p>\r\n" + FAILING + "\r\n").encode()},
            ["check", ".", "--format", "json"],
        ),
        "nested": (
            {
                "a/index.html": FAILING,
                "b/index.html": PASSING,
            },
            ["check", ".", "--format", "json"],
        ),
        "duplicate": (
            {
                "one/index.html": FAILING,
                "two/index.html": FAILING,
            },
            ["check", ".", "--format", "json"],
        ),
        "missing": ({}, ["check", "does-not-exist", "--format", "json"]),
        "unrelated": (
            {"package.json": json.dumps({"name": "plain"}), "src/app.ts": "export {};\n"},
            ["check", ".", "--format", "json"],
        ),
        "mcp": (
            {"index.html": FAILING},
            ["mcp", "."],
        ),
    }


MCP_INPUT = "\n".join(
    json.dumps(request)
    for request in [
        {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}},
        {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
        {
            "jsonrpc": "2.0",
            "id": 3,
            "method": "tools/call",
            "params": {"name": "project_check", "arguments": {}},
        },
        {
            "jsonrpc": "2.0",
            "id": 4,
            "method": "tools/call",
            "params": {"name": "project_check", "arguments": {"path": "../"}},
        },
    ]
) + "\n"


def normalize(value: object, root: Path) -> object:
    """Remove run identity, temporary paths and the selected root."""
    text = json.dumps(value, sort_keys=True)
    text = re.sub(r'"run-[0-9a-z]+-[0-9a-f]{8}"', '"<RUN>"', text)
    text = text.replace(str(root), "<ROOT>")
    text = text.replace(str(root.resolve()), "<ROOT>")
    text = re.sub(r'"root":"/[^"]*"', '"root":"<ROOT>"', text)
    return json.loads(text)


def run_case(xprax: str, name: str) -> dict[str, object]:
    entries, argv = fixtures()[name]
    root = project(name, entries)
    try:
        env = dict(os.environ)
        env.pop("NO_COLOR", None)
        completed = subprocess.run(
            [xprax, *argv],
            cwd=root,
            input=(MCP_INPUT if name == "mcp" else None),
            capture_output=True,
            text=True,
            timeout=120,
            env=env,
        )
        result: dict[str, object] = {
            "args": argv,
            "exit": completed.returncode,
            "stdout": completed.stdout,
            "stderr": completed.stderr,
        }
        if name == "mcp":
            replies = [
                json.loads(line)
                for line in completed.stdout.splitlines()
                if line.strip()
            ]
            for reply in replies:
                content = reply.get("result", {}).get("content")
                if content:
                    for item in content:
                        if item.get("type") == "text":
                            try:
                                item["text"] = json.loads(item["text"])
                            except json.JSONDecodeError:
                                pass
            result["stdout"] = replies
        elif name == "stream":
            events = [
                json.loads(line)
                for line in completed.stdout.splitlines()
                if line.strip()
            ]
            result["stdout"] = events
            # Validate framing with the documented consumer contract.
            seq = [event.get("seq") for event in events]
            result["framing"] = {
                "types": [event.get("type") for event in events],
                "seq": seq,
                "monotonic": seq == list(range(len(seq))),
                "single_finished": sum(
                    event.get("type") == "finished" for event in events
                )
                == 1,
                "single_run": len({event.get("runId") for event in events}) == 1,
            }
        else:
            try:
                parsed = json.loads(completed.stdout)
            except json.JSONDecodeError:
                parsed = None
            if parsed is not None:
                compact(parsed)
                result["stdout"] = parsed
        result["stdout"] = normalize(result["stdout"], root)
        # The selected root is the only absolute path expected in output.
        result["stderr"] = normalize(
            [line for line in completed.stderr.splitlines() if line.strip()], root
        )
        return result
    finally:
        shutil.rmtree(root, ignore_errors=True)


def compact(value: object) -> None:
    """Drop volatile or environment-specific fields in place."""
    if isinstance(value, dict):
        for key in list(value):
            if key in {"run", "root", "limitations", "projects", "source", "profile"}:
                value.pop(key, None)
                continue
            compact(value[key])
    elif isinstance(value, list):
        for item in value:
            compact(item)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--xprax", required=True, help="absolute executable path")
    parser.add_argument("--only", action="append", default=[])
    parser.add_argument("--update", action="store_true")
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--json", action="store_true")
    options = parser.parse_args()
    xprax = str(Path(options.xprax).resolve())
    if not os.access(xprax, os.X_OK):
        print(f"not executable: {xprax}", file=sys.stderr)
        return 2

    expected: dict[str, object] = {}
    if EXPECTED.exists() and not options.update:
        expected = json.loads(EXPECTED.read_text(encoding="utf-8"))

    names = options.only or list(fixtures())
    actual: dict[str, object] = {}
    mismatches: list[str] = []
    for name in names:
        actual[name] = run_case(xprax, name)
        if name in expected and expected[name] != actual[name]:
            mismatches.append(name)
        if name not in expected and not options.update:
            mismatches.append(name)

    if options.self_test and expected:
        # Deliberately change one expected verdict in a temporary copy; the
        # comparison must notice. Nothing on disk is touched.
        victim = next(iter(expected))
        mutated = json.loads(json.dumps(expected))
        mutated[victim]["exit"] = 99
        detected = any(
            mutated[name] != run_case(xprax, name)
            for name in [victim]
        )
        if not detected:
            print(f"self-test FAILED: mutated {victim} was not detected", file=sys.stderr)
            return 1
        print(f"self-test OK: mutated {victim} detected", file=sys.stderr)

    if options.update:
        merged = {**expected, **actual}
        EXPECTED.write_text(
            json.dumps(merged, indent=2, sort_keys=True) + "\n", encoding="utf-8"
        )

    if options.json:
        print(json.dumps({"mismatches": mismatches, "cases": len(names)}))
    else:
        for name in names:
            status = (
                "MISMATCH"
                if name in mismatches
                else "PASS"
                if name in expected or options.update
                else "NO EXPECTATION"
            )
            print(f"{status:14} {name} (exit {actual[name]['exit']})")  # type: ignore[index]
    return 0 if not mismatches or options.update else 1


if __name__ == "__main__":
    sys.exit(main())
